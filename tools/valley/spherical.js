import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { bell } from '../../src/bell/survey.js'
import { shoreline } from '../../src/works/bounds.js'

// Build the fallbacks from the actual linear buffer. Exclude actors,
// nearby traffic, lens/exposure, motion history and vignette. For each
// time of day all six rays use one eye, projection and shutter time.
export const sites = [
  [2.877, -25184.103, 1.27],
  [bell.x + 43.82, bell.z - 62.35, 1.35],
  [-17646.04, -39062.5, 1.29],
  [-35390, 9383.3, 1.37],
  [shoreline.x - 3.856, shoreline.z + 30.115, 1.27],
  [20230.58, -45309.9, 1.39],
  [92.39, -25837.48, 1.35],
  [-10669.35, -12504.52, 1.33],
]
export async function audit(page, o = {}) {
  const name = o.out || 'glossTrial'
  assert(/^[a-zA-Z0-9_-]+$/.test(name))
  const folder = 'qa/works/tmp/' + name + '/'
  mkdirSync(folder, { recursive: true })
  const previous = page.viewportSize()
  const N = o.face || 388,
    tile = o.tile || 832
  const edge = Math.round(N / 0.74)
  await page.setViewportSize({ width: edge, height: edge })
  const group = []
  try {
    for (const key of o.list || Array.from({ length: 16 }, (_, i) => i)) {
      const point = o.point || sites[key % 8]
      const hour = o.hour ?? (key < 8 ? 13.17 : 21.74)
      const { png, log } = await page.evaluate(
        ({ point, hour, size, width, N, key }) => {
          const { landAt, p, keys, scene, U, renderer: r, lens, settings, frame, camera } = check
          const gl = r.getContext()

          const color = new Uint8ClampedArray(65536)
          const half = lens.floatColour
          const count = half ? 65536 : 256
          for (let i = 0; i < count; i++) {
            const e = i >> 10
            const value = half
              ? e === 0
                ? i / 16777216
                : e < 31
                  ? (1 + (i & 1023) / 1024) * Math.pow(2, e - 15)
                  : 0
              : i / 255
            color[i] = 255 * Math.sqrt(value / 2.56)
          }
          const log = { key, point, hour, day: 0, half, faces: [] }
          keys.clear()
          landAt(point[0], point[1], 0, 0, point[2])
          p.zoom = 1
          Object.assign(settings, {
            scale: N / size,
            fov: 90,
            hour,
            weather: 0,
            cycle: 0,
            lamp: false,
            front: false,
          })
          const faces = []
          const turn = Math.PI / 2
          let eye
          for (const [yaw, pitch] of [
            [0, 0],
            [turn, 0],
            [2 * turn, 0],
            [-turn, 0],
            [0, turn],
            [0, -turn],
          ]) {
            p.yaw = yaw
            p.pitch = pitch
            let captured = false
            const call = r.render
            r.render = function (root, cam) {
              const target = r.getRenderTarget()
              if (
                root !== scene ||
                !target ||
                target.isWebGLCubeRenderTarget ||
                U.casting.value ||
                U.mirroring.value ||
                !cam.layers.isEnabled(0) ||
                target.width !== N ||
                target.height !== N
              )
                return call.apply(this, arguments)
              const hidden = []
              for (const ob of scene.children) {
                if (!ob.visible) continue
                const u = ob.userData
                if (
                  u.kind === 'motor' ||
                  u.wheels ||
                  u.cabin ||
                  u.piece ||
                  u.crowdContour ||
                  u.person ||
                  u.vehicle ||
                  u.kind === 'resident' ||
                  u.kind === 'weather' ||
                  u.kind === 'traffic'
                ) {
                  ob.visible = false
                  hidden.push(ob)
                }
              }
              try {
                call.apply(this, arguments)
                if (captured) throw Error('multiple target candidates')
                const b = half ? new Uint16Array(N * N * 4) : new Uint8Array(N * N * 4)
                r.readRenderTargetPixels(target, 0, 0, N, N, b)
                const error = gl.getError()
                if (error || gl.isContextLost())
                  throw Error('webgl ' + error + ' target ' + target.texture.type)
                const data = new Uint8Array(N * N * 4)
                let sum = 0
                for (let i = 0; i < b.length; i++) {
                  data[i] = color[b[i]]
                  if (i % 4 === 1) sum += data[i]
                }
                const green = sum / (N * N)
                if (!(green > 0.1)) throw Error('blank target')
                if (eye && eye.distanceTo(U.eye.value) > 0.002) throw Error('eye moved')
                if (!eye) eye = U.eye.value.clone()
                const m = cam.matrixWorld.elements
                const a = cam.projectionMatrix.elements
                if (Math.abs(a[0] - 1) > 0.0001 || Math.abs(a[5] - 1) > 0.0001)
                  throw Error('not square ' + a[0] + ',' + a[5])
                const fw = [-m[8], -m[9], -m[10]]
                const rt = [m[0], m[1], m[2]]
                const up = [m[4], m[5], m[6]]
                faces.push({ data, rt, up, fw })
                log.faces.push({ yaw, pitch, green, hidden: hidden.length, fw })
                captured = true
              } finally {
                for (const ob of hidden) ob.visible = true
              }
            }
            try {
              frame(performance.now(), true, 32.394)
            } finally {
              r.render = call
            }
            if (!captured) throw Error('scene skipped ' + [N, innerWidth, r.domElement.width])
          }
          log.eye = eye.toArray()
          log.day = U.day.value
          const canvas = document.createElement('canvas')
          const h = width / 2,
            pad = width / 52,
            W = width - 2 * pad,
            H = W / 2
          canvas.width = width
          canvas.height = h
          const ctx = canvas.getContext('2d', { alpha: false })
          const image = ctx.createImageData(width, h)
          const rgb = image.data
          let misses = 0
          for (let j = 0; j < h; j++) {
            const lat = Math.PI * (0.5 - Math.min(1, Math.max(0, (j + 0.5 - 0.5 * pad) / H)))
            const y = Math.sin(lat),
              ring = Math.cos(lat)
            for (let i = 0; i < width; i++) {
              const theta = 2 * Math.PI * ((i + 0.5 - pad) / W - 0.5)
              const x = ring * Math.sin(theta),
                z = -ring * Math.cos(theta)
              const dot = (b) => b[0] * x + b[1] * y + b[2] * z
              let f,
                d = -1
              for (const face of faces) {
                const score = dot(face.fw)
                if (score > d) {
                  d = score
                  f = face
                }
              }
              const u = N * (0.5 + (0.5 * dot(f.rt)) / d) - 0.5
              const v = N * (0.5 + (0.5 * dot(f.up)) / d) - 0.5
              if (Math.min(u, v) < -0.501 || Math.max(u, v) > N - 0.499) misses++
              const L = Math.min(N - 1.00001, Math.max(0, u)),
                B = Math.min(N - 1.00001, Math.max(0, v))
              const col = Math.floor(L),
                row = Math.floor(B)
              const l = L - col,
                b = B - row,
                src = f.data
              const a = 4 * (row * N + col),
                c = a + N * 4,
                t = 4 * (j * width + i)
              for (let k = 0; k < 3; k++) {
                rgb[t + k] =
                  (1 - b) * ((1 - l) * src[a + k] + l * src[a + k + 4]) +
                  b * ((1 - l) * src[c + k] + l * src[c + k + 4])
              }
              rgb[t + 3] = 255
            }
          }
          if (misses) throw Error('uncovered rays ' + misses)
          ctx.putImageData(image, 0, 0)
          return { png: canvas.toDataURL('image/png').split(',')[1], log }
        },
        { point, hour, size: edge, width: tile, N, key },
      )
      writeFileSync(folder + 'sky' + key + '.png', Buffer.from(png, 'base64'))
      writeFileSync(folder + 'sky' + key + '.json', JSON.stringify(log))
      group.push(log)
      console.log(
        'survey',
        key,
        log.eye.map((x) => +x.toFixed(2)),
        log.faces.map((f) => Math.round(f.green)),
      )
    }
  } finally {
    await page.setViewportSize(previous)
  }
  return { summary: { out: name, count: group.length }, group }
}
