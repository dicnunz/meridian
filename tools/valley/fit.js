// Refit a running QA instance. Reuse its THREE geometry IDs and replace
// the attribute buffers so a GPU frame sees exactly the latest source mesh.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import { archive } from '../encode.js'
import assert from 'node:assert/strict'
function pack(attr) {
  const v = attr.array
  return {
    type: v.constructor.name,
    n: attr.itemSize,
    normal: attr.normalized,
    bytes: Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64'),
  }
}
function shape(g) {
  if (!g) return
  for (const { array } of Object.values(g.attributes))
    assert(array.every(Number.isFinite), 'invalid vehicle attribute')
  assert(
    g.index.array.every((i) => i >= 0 && i < g.attributes.position.count),
    'invalid surface index',
  )
  if (!g.boundingSphere) g.computeBoundingSphere()
  return {
    bound: [...g.boundingSphere.center.toArray(), g.boundingSphere.radius],
    metadata: g.userData,
    index: pack(g.index),
    data: Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, pack(a)])),
  }
}
export async function audit(page, o) {
  const { outputFiles } = await build({
    entryPoints: ['src/vehicles.js'],
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    external: [],
  })
  const { makeAuto } = await import(
    'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  )
  const summary = {}
  if (o.stamps) {
    const { transfers } = await import('../../src/motors/lettering.js?stamp=' + Date.now())
    const canvas = await page.evaluateHandle(transfers)
    await page.evaluate(
      async ([c, url]) => {
        const tex = new Image()
        tex.src = url
        await tex.decode()
        c.getContext('2d').drawImage(tex, 0, 768)
      },
      [canvas, 'data:image/png;base64,' + readFileSync('assets/radiators.png').toString('base64')],
    )
    await page.evaluate((tex) => {
      const m = check.U.registry.value
      m.dispose()
      m.image = tex
      m.needsUpdate = true
    }, canvas)
    await canvas.dispose()
  }
  if (o.compact) {
    const { rawPacket } = await import('../encode.js?car-light=' + Date.now())
    globalThis.coachLight = rawPacket(o.compact === true ? 'coach.bin' : o.compact)
  }
  globalThis.headData ??= archive('heads')
  for (const car of o.models || [5]) {
    for (const parked of o.parked || [true]) {
      for (const level of o.levels || [2]) {
        const model = makeAuto(car, level, parked, o.compact)
        const { body, windows } = model
        const at = o.to ?? car
        const id = at + '-' + level + '-' + (parked ? 'p' : 'd')
        const result = await page.evaluate(
          (o) => {
            const { roadModel } = check
            const current = roadModel(o.at, o.level, o.parked)
            function decode(a) {
              const bytes = Uint8Array.fromBase64
                ? Uint8Array.fromBase64(a.bytes)
                : Uint8Array.from(atob(a.bytes), (c) => c.charCodeAt(0))
              return new window[a.type](bytes.buffer)
            }
            const tris = []
            if (o.paint != null) {
              const colour = o.paint
              check.scene.traverse((node) => {
                if (!node.isMesh || node.userData.kind !== 'motor' || !node.userData.colour) return
                const fn = (node.userData.normalColour ??= node.userData.colour)
                node.userData.colour = colour < 0 ? fn : (v) => fn(v === o.source ? colour : v)
              })
            }
            for (const key of ['body', 'windows']) {
              const spec = o[key]
              if (!spec) {
                current[key]?.dispose()
                current[key] = null
                continue
              }
              const dst = (current[key] ??= current.body.clone())
              dst.dispose()
              function assign(base, a) {
                const out = base.clone()
                const data = decode(a)
                out.array = data
                out.itemSize = a.n
                out.count = data.length / a.n
                out.normalized = a.normal
                out.needsUpdate = true
                return out
              }
              dst.setIndex(assign(dst.index, spec.index))
              const attributes = {}
              for (const [name, item] of Object.entries(spec.data))
                attributes[name] = assign(dst.getAttribute(name) || dst.getAttribute('position'), item)
              dst.attributes = attributes
              dst.setDrawRange(0, Infinity)
              dst.computeBoundingSphere()
              dst.boundingSphere.center.fromArray(spec.bound)
              dst.boundingSphere.radius = spec.bound[3]
              dst.userData = spec.metadata
              dst.boundingBox = null
              tris.push(dst.index.count / 3)
            }
            if (o.radius) current.radius = o.radius
            if (o.tyre) current.tyre = o.tyre
            return tris
          },
          {
            at,
            paint: o.paint === 'varied' ? car * 16 + [12, 5, 10, 6, 7, 13, 8, 2][car] : o.paint,
            source: o.colour ?? (at === 1 ? 21 : 93),
            level: o.targetTier ?? level,
            parked: o.stationary ?? parked,
            body: shape(body),
            windows: shape(windows),
            tyre: model.tyre,
            radius: model.radius,
          },
        )
        assert.equal(result[0], body.index.count / 3)
        summary[id] = result
      }
    }
  }
  return { summary }
}
