// Locate the surface seen at street level. Test the submitted triangles
// against a small grid of screen rays without changing shader or lighting.
// Empty cells can be terrain, foliage or any non-Batch primitive.
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

export async function audit(page, o = {}) {
  const folder = 'qa/works/tmp/' + o.out + '/'
  assert(/^[\w-]+$/.test(o.out))
  mkdirSync(folder, { recursive: true })
  const results = []
  for (const shot of o.views) {
    const { image, info } = await page.evaluate(
      ({ shot, scale }) => {
        const { settings: s, stand, p, renderer: r, scene, U, frame, camera } = check
        const { at, yaw, pitch, hour, weather, time, fov, slug, pose } = shot
        stand({ at, yaw, pitch, hour, weather, time, fov, slug })
        if (pose) Object.assign(p, pose)
        Object.assign(s, { scale, fov, hour, weather, cycle: 0, lamp: false, front: !!shot.front })
        const raw = r.renderBufferDirect
        const geometry = []
        r.renderBufferDirect = function (c, root, g, m, ob) {
          if (
            root === scene &&
            !U.casting.value &&
            !U.mirroring.value &&
            ((m.vertexShader?.includes('readProfile()') && g.attributes.tint) ||
              (g.attributes.stone && g.attributes.court))
          ) {
            geometry.push([g, ob.matrixWorld.elements.slice(), ob.id, m.id])
          }
          return raw.apply(r, arguments)
        }
        try {
          frame(performance.now(), undefined, time)
        } finally {
          r.renderBufferDirect = raw
        }
        const gl = r.getContext()
        if (gl.isContextLost() || gl.getError()) throw Error('lost WebGL')
        const image = r.domElement.toDataURL('image/jpeg', 0.96).split(',')[1]
        const eye = U.eye.value
        const points = []
        const cw = camera.matrixWorld.elements,
          proj = camera.projectionMatrix.elements
        const nx = 18,
          ny = 8
        for (let j = 0; j < ny; j++)
          for (let i = 0; i < nx; i++) {
            const x = ((2 * (i + 0.5)) / nx - 1) / proj[0],
              y = (1 - 2 * (((j + 0.5) / ny) * 0.52 + 0.48)) / proj[5]
            const a = cw[0] * x + cw[4] * y - cw[8],
              b = cw[1] * x + cw[5] * y - cw[9],
              c = cw[2] * x + cw[6] * y - cw[10]
            points.push({ a, b, c, closest: 84, hit: null })
          }
        const map = []
        for (const [g, m, ob, mat] of geometry) {
          const pos = g.attributes.position,
            t = g.attributes.stone ?? g.attributes.tint,
            idx = g.index?.array
          const count = idx?.length || pos.count
          const xyz = new Float32Array(pos.count * 3)
          const slot = new Uint8Array(pos.count)
          const world = (i) => {
            if (slot[i]) return
            const x = pos.getX(i),
              y = pos.getY(i),
              z = pos.getZ(i)
            const u = m[0] * x + m[4] * y + m[8] * z + m[12] - eye.x
            const v = m[1] * x + m[5] * y + m[9] * z + m[13] - eye.y
            const w = m[2] * x + m[6] * y + m[10] * z + m[14] - eye.z
            const h = 3 * i
            xyz[h] = (u * (15000 - eye.y - v)) / 15000
            xyz[h + 1] = v + (u * u) / 30000
            xyz[h + 2] = w
            slot[i] = Math.abs(u) > 98 || Math.abs(w) > 98 ? 1 : 2
          }
          let accepted = 0
          for (
            let j = g.drawRange.start;
            j < Math.min(count, g.drawRange.start + g.drawRange.count);
            j += 3
          ) {
            const I = idx ? idx[j] : j,
              J = idx ? idx[j + 1] : j + 1,
              K = idx ? idx[j + 2] : j + 2
            world(I)
            world(J)
            world(K)
            if (slot[I] + slot[J] + slot[K] <= 3) continue
            const i = I * 3,
              l = J * 3,
              k = K * 3,
              x = xyz[i],
              y = xyz[i + 1],
              z = xyz[i + 2]
            const a = xyz[l] - x,
              b = xyz[l + 1] - y,
              c = xyz[l + 2] - z
            const d = xyz[k] - x,
              e = xyz[k + 1] - y,
              f = xyz[k + 2] - z
            const r = b * f - c * e,
              s = c * d - a * f,
              w = a * e - b * d,
              h = r * x + s * y + w * z
            accepted++
            for (let off = 0; off < points.length; off++) {
              const ray = points[off]
              const q = r * ray.a + s * ray.b + w * ray.c
              const dist = h / q
              if (!(dist > 0.05 && dist < ray.closest)) continue
              const xx = ray.a * dist - x,
                yy = ray.b * dist - y,
                zz = ray.c * dist - z
              const u = (yy * f - zz * e) * r + (zz * d - xx * f) * s + (xx * e - yy * d) * w
              if (u < 0) continue
              const v = (b * zz - c * yy) * r + (c * xx - a * zz) * s + (a * yy - b * xx) * w
              if (v < 0 || u + v > r * r + s * s + w * w) continue
              ray.closest = dist
              ray.hit = {
                ob,
                mat,
                ink: Math.round(t.getW(I)) + (g.attributes.stone ? 970 : 0),
                far: +dist.toFixed(3),
                face: j / 3,
              }
            }
          }
          map.push([ob, mat, accepted])
        }
        const lines = []
        for (let j = 0; j < ny; j++)
          lines.push(
            points
              .slice(j * nx, (j + 1) * nx)
              .map((p) => p.hit?.ink ?? '.')
              .join(' '),
          )
        const info = {
          slug,
          eye: eye.toArray(),
          calls: r.info.render.calls,
          triangles: r.info.render.triangles,
          lines,
          pieces: map,
          hits: points.map((v) => v.hit),
          shopfronts: U.litGlazing?.value.slice(0, 2 * U.litCount.value).map((q) => q.toArray()),
          illumination: U.streetLights.value.toArray(),
          sun: U.day.value,
          rain: U.rainLevel.value,
          storm: U.storm.value,
        }
        return { image, info }
      },
      { shot, scale: o.scale ?? 0.87 },
    )
    assert(/^[\w-]+$/.test(shot.slug))
    writeFileSync(folder + shot.slug + '.jpg', Buffer.from(image, 'base64'))
    writeFileSync(folder + shot.slug + '.json', JSON.stringify(info, null, 2))
    console.log(info.slug, info.lines[6], info.pieces.length, info.rain)
    results.push(info)
  }
  return { summary: { out: o.out, count: results.length }, results }
}
