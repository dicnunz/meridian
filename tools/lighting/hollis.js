import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assemble, saloonCharts, salonSheet, emitters } from '../../src/borough/lakeside/model.js'
import { part } from '../../src/borough/lakeside/carriage.js'
import { L } from '../../src/borough/lakeside/varnish.js'
import { ceilingLights } from '../../src/borough/lakeside/saloon.js'
import { writeScene } from './compile.js'
import { pack } from './pack.js'

export const saloonLamps = ceilingLights.map((z) => [
  0,
  3.007,
  z,
  0.114,
  0.614,
  0.423,
  0.228,
  0.518,
  0,
  0,
  0,
])
for (let s of [-1, 1]) {
  saloonLamps.push(
    [0.01, 2.926, 4.984 * s, 0.071, 0.026, 0.021, 0.017, 0, 1.341, 0, 0],
    [-1.126, 0.736, 4.29 * s, 0.082, 0.074, 0.051, 0.024, 0.087, 0, 0, 0.329],
  )
}
saloonLamps.push(
  [0.047, 2.122, 5.974, 0.068, 0.035, 0.022, 0.016, 0.21, 0.617, 0, 0],
  [0, 2.843, -5.934, 0.098, 0.094, 0.071, 0.037, 0.231, 0.672, 0, 0],
)

function optics(b) {
  b.c = Float32Array.from(b.c, (v, i) => (i % 4 === 3 ? v : v / 255))
  b.profiles = new Uint32Array(b.count)
  b.curves = new Map()
  for (let i = 0; i < b.count; i++) {
    const face = b.facets[i] >>> 16
    b.profiles[i] = (face << 16) | 4096
    const q = b.normals.subarray(12 * i, 12 * i + 12)
    if (q.some((v) => v !== 0))
      b.curves.set(
        i,
        Float32Array.from(q, (n) => n / 127),
      )
  }
}
export function hollis(dir, preview = false) {
  const b = assemble(3)
  const data = saloonCharts(b, preview)
  const labels = b.labels()
  console.log(
    'Car',
    data.rects.length,
    'panels, height',
    data.end,
    '/',
    data.height,
    'samples',
    data.pixels,
  )
  if (preview) return data
  mkdirSync(dir, { recursive: true })
  optics(b)
  const stamp = writeScene(data, dir, saloonLamps, (r, b, buf, n) => {
    const id = labels[r.n * 4],
      m = r.mat
    // Do not let a moving handle or wheel, authored near the origin
    // of its frame, occlude the diffuse solution in the aisle.
    if ((id !== 0 && id !== part.door && id !== part.door + 1) || emitters.has(m)) buf[n + 21] = 1
    if (m === L.green) buf.set([0.027, 0.089, 0.071], n + 12)
    if (m === L.stripe) buf.set([0.752, 0.621, 0.4], n + 12)
    if (m === L.moquette) buf.set([0.128, 0.101, 0.076], n + 12)
    if (m >= L.print && m <= L.line) buf.set([0.109, 0.133, 0.109], n + 12)
  })
  const summary = { stamp, lamps: saloonLamps.length, faces: b.count, rows: data.end, samples: data.pixels }
  writeFileSync(join(dir, 'hollis.json'), JSON.stringify(summary, null, 2) + '\n')
  return summary
}
if (process.argv[1]?.endsWith('/lighting/hollis.js')) {
  const [task = 'test', dir = 'qa/carGI', asset = 'assets/hollis.webp'] = process.argv.slice(2)
  if (task === 'pack') pack(dir, asset, { hollis: salonSheet }, salonSheet.w, salonSheet.h, 95)
  else hollis(dir, task !== 'bake')
}
