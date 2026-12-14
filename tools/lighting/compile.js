import fs from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { fixtures } from './rooms.js'
import { gutter } from '../../src/transportUV.js'

// Area emitters. Location, radius, colour times intensity, downward directivity
// and for long fluorescents the half-length vector of their luminous surface.
function lamp(x, y, z, r, e, colour = [1, 0.531, 0.207], cone = 0.26, axis = [0, 0, 0]) {
  return [x, y, z, r, ...colour.map((c) => c * e), cone, ...axis]
}
const copper = [1, 0.38, 0.108],
  glass = [1, 0.652, 0.316],
  white = [1, 0.791, 0.539]
export const lamps = {
  farm: [
    lamp(0.0, 2.84, 0, 0.235, 1.42, glass),
    lamp(-2.275, 2.103, 0.177, 0.244, 1.55, glass, 0.92),
    lamp(-3.878, 0.581, 0, 0.157, 0.766, [1, 0.143, 0.026], 0, [0, 0, 0.416]),
    lamp(4.34, 1.683, -1.087, 0.161, 1.228, [1, 0.474, 0.184], 0.08),
    lamp(-1.328, 2.143, -3.823, 0.047, 0.327, white, 0.92, [0.24, 0, 0]),
    lamp(-3.51, 1.89, -3.78, 0.078, 0.574, glass, 0.64, [0.764, 0, 0]),
    ...[-1, 1].map((s) => lamp(s * 1.33, 2.09, 4.746, 0.094, 0.677, copper)),
  ],
  cafe: [
    ...[-1, 1].flatMap((s) =>
      [-1, 0, 1].map((j) => lamp(s * 7.39, 2.535, j * 2.47 + 0.81, 0.254, 3.631, glass, 1)),
    ),
    ...[-4, -2, 0, 2, 4].map((i) =>
      lamp(i * 2.03, 4.56, 0.24, 0.052, 5.6, [1, 0.632, 0.311], 0.97, [0, 0, 4.47]),
    ),
    lamp(0.13, 3.589, -2.42, 0.242, 4.26, white, 0.72, [4.837, 0, 0]),
    lamp(0.1, 2.443, -4.349, 0.092, 1.197, glass, 0.81, [2.993, 0, 0]),
    ...[-1, 1].map((i) => lamp(5.9 * i, 4.789, -4.223, 0.091, 1.22, glass, 0.89, [1.3, 0, 0])),
  ],
  barn: [
    ...[-6, 0, 6].map((z) => lamp(0, 4.86, z, 0.466, 11.78, [1, 0.556, 0.243], 0.934)),
    lamp(-4.641, 2.211, 8.142, 0.222, 2.201, glass, 0.364),
    lamp(-5.806, 2.91, -6.04, 0.137, 3.57, copper, 0.56),
    lamp(0, 5.693, 11.24, 0.158, 4.964, glass, 0.55),
  ],
}

export function writeScene(data, dir, emit, custom = null) {
  const { name, width, height, origin, parts, rects, end, used } = data
  assert(end <= height)
  const footprint = new Uint8Array(width * height)
  const stream = new Float32Array(rects.length * 24)
  const smooth = []
  const hash = createHash('sha256')
  let pixels = 0
  for (const r of rects) {
    const { component, n, mat, id, x, y, w, h } = r,
      b = parts[component]
    const j = n * 16,
      a = n * 12,
      offset = id * 24
    for (let k = 0; k < 12; k++) stream[offset + k] = b.p[a + k] - origin[k % 3]
    const type = b.profiles?.[n] >>> 16 || 1
    const tint = (b.profiles?.[n] & 65535) / 4096 || 1
    for (let k = 0; k < 3; k++) {
      const albedo = b.c[j + k] / tint
      stream[offset + 12 + k] = Math.max(0.018, Math.min(0.82, 0.917 * Math.pow(albedo, 1.948)))
    }
    // Pale plaster and forest-green wainscot are painted at draw time.
    if (name === 'farm' && mat === 4) {
      const above = stream[offset + 1] + stream[offset + 7] > 1.77
      stream.set(above ? [0.688, 0.601, 0.432] : [0.077, 0.12, 0.103], offset + 12)
    }
    if (name === 'barn' && mat === 9 && stream[offset + 1] > 6.98)
      stream.set([0.244, 0.276, 0.307], offset + 12)
    const inactive = [5, 7, 66, 68, 69].includes(mat)
    stream.set([mat, x, y, w, h, type, inactive ? 1 : 0, 0, 0], offset + 15)
    // Both leaves of this single-thickness tin roof store irradiance
    // on the underside. The exterior uses dynamic weather and sky light.
    if (name === 'barn' && mat === 9 && type === 1 && stream[offset + 1] > 6.98) stream[offset + 22] = 2
    if (b.curves?.has(n)) {
      stream[offset + 23] = 1
      smooth.push(...b.curves.get(n))
    }
    if (custom) custom(r, b, stream, offset)
    if (w > 0) {
      const uv = b.indirect.subarray(n * 8, (n + 1) * 8)
      assert(uv.every((c) => c > 0 && c <= 8192))
      for (let row = 0; row < r.H; row++) {
        const k = (y + row - gutter) * width + x - gutter
        assert(k >= 0 && k + r.W <= footprint.length)
        for (let q = k; q < k + r.W; q++) {
          if (footprint[q]) throw Error('Overlap in ' + name + ' at ' + id)
          footprint[q] = 1
        }
      }
      pixels += r.W * r.H
    }
  }
  assert.equal(pixels, used)
  assert(stream.every(Number.isFinite))
  const head = new Uint32Array([width, height, gutter, rects.length, emit.length])
  const light = new Float32Array(emit.flat())
  assert.equal(emit.length * 11, light.length)
  const file = Buffer.concat(
    [head, stream, light, new Float32Array(smooth)].map((a) => Buffer.from(a.buffer)),
  )
  const stamp = hash.update(file).digest('hex').slice(0, 20)
  fs.writeFileSync(resolve(dir, name + '.bin'), file)
  console.log(name, stamp, light.length / 11, 'lights')
  return stamp
}
if (process.argv[1]?.endsWith('/lighting/compile.js')) {
  const dir = process.argv[3] || 'qa/photons'
  const result = {}
  fs.mkdirSync(dir, { recursive: true })
  fixtures(process.argv[2], (data) => (result[data.name] = writeScene(data, dir, lamps[data.name])))
  fs.writeFileSync(resolve(dir, 'registry.json'), JSON.stringify(result, null, 2) + '\n')
}
