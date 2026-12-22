import { initialise } from './basins.js'
import { map } from './atlas.js'
import { size } from './junctions.js'
import { X, Z, L, C, shift, urban, raw } from '../../../src/land.js'
import { hamlet } from '../../../src/mill/plan.js'
import { readFileSync } from 'node:fs'
const { abs, floor, ceil, min } = Math
initialise()
const rawData = readFileSync('qa/works/tmp/control-points.bin')
const buffer = new Float64Array(rawData.buffer, rawData.byteOffset, rawData.byteLength / 8)
const points = JSON.parse(readFileSync('qa/lab/saddles.json'))
const old = process.argv[6] === 'old'
const m = map({
  x: +process.argv[3] * X || 0,
  z: +process.argv[4] * Z || 0,
  span: +process.argv[5] || 13200,
  w: +process.argv[7] || 1180,
  h: +process.argv[8] || 953,
})
const width = 0.5 * m.span,
  height = (0.5 * m.h) / m.rate
for (let axis of [0, 1])
  for (let lane = -32 + !axis; lane < 32; lane++) {
    let origin = lane * (axis ? X : Z),
      span = axis ? L : C
    let start = (axis ? m.z - height : m.x - width) - 36,
      end = (axis ? m.z + height : m.x + width) + 36
    if (!axis && abs(origin - m.z) > height + 457) continue
    for (let n = -1; n <= 1; n++) {
      if (axis ? abs(origin + n * C - m.x) > width + 457 : n) continue
      const row = (lane + 32 + 64 * axis) * size
      let prev
      for (let k = floor((start / span + 0.5) * size); k <= ceil((end / span + 0.5) * size); k++) {
        let u = (k / size - 0.5) * span
        if (axis && abs(u) > L / 2) continue
        let v = origin + (axis ? shift(u) + n * C : 0) + (old ? 0 : buffer[row + (k & 4095)])
        let x = axis ? v : u,
          z = axis ? u : v
        if (prev) {
          let y = raw(x, z)
          m.line(
            ...prev,
            x,
            z,
            min(2, 0.641 + m.rate * 2.89),
            y < 3 ? 0xc1dae8 : axis ? 0xf9d284 : 0xffe8c6,
            0.9,
          )
        }
        prev = [x, z]
      }
    }
  }
m.cells((i, j, x, z) => {
  if (urban(i, j)) {
    m.rect(x, z, 369, 336, 0xd7ab75, 0.34)
    m.dot(x, z, 2.22, 0xf1cda2)
  } else {
    let q = hamlet(i, j)
    if (q) m.rect(q.mx, z, q.half + 20, 142, 0xce7855, 0.83)
  }
})
for (let q of points) if (!q.fixed) m.dot(q.x, q.z, 1.88, 0xa8fbf7)
m.save(process.argv[2])
