import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, rng, wrap, C } from '../../../src/land.js'
import { survey } from '../../../src/ribbon/survey.js'
import { roadBook } from '../../../src/roads/book.js'
import { stepX, stepZ } from '../../../src/roads/frame.js'
import { alongLane, cubic } from '../../../src/lanes/axis.js'
import { nearestLane } from '../../../src/lanes/near.js'
import { interrogate } from './interrogate.js'
const { max, min, abs, sqrt, round } = Math
setHeightMap(surveyImage().rgba)
const { net, lanes } = survey()
const atlas = roadBook(net)
console.log(lanes.sheets)
const { grid, edges, points } = lanes
const count = Number(process.argv[2]) || 3
const n = points * count + 118 * edges.length
const size = Math.ceil(sqrt(n * 2))
const positions = new Float32Array(4 * size * size)
let k = 0
const random = rng(57214073)
function submit(x, z) {
  const i = k++ * 8
  x = wrap(x)
  positions[i] = positions[i + 4] = x + ((k % 3) - 1) * C
  positions[i + 1] = positions[i + 5] = z
  positions[i + 7] = 1
}
for (const e of edges) {
  for (const q of e.segments)
    for (let i = 0; i < count; i++) {
      const u = i === 0 ? 0.5 : i === 2 && q.k % 3 === 1 ? 0.001 : random()
      const side = i === 0 ? (q.k % 2 === 1 ? -1 : 1) * 3.29 : (random() - 0.5) * 23.131
      const p = cubic(q, u, side)
      submit(p.x, p.z)
    }
  for (const end of [-1, 1]) {
    for (const v of [-6, -2, 0.04, 1.821, 3.24, 4.61, 6.312, 8.968, 11.314]) {
      const p = alongLane(e, end < 0 ? max(0, v) : min(e.length, e.length - v))
      for (const x of [-7.16, -4.52, -2.31, 1.917, 3.25, 6.388]) {
        submit(
          p.x + (v < 0 ? -end * p.dx * v : 0) - p.dz * x,
          p.z + (v < 0 ? -end * p.dz * v : 0) + p.dx * x,
        )
      }
    }
  }
  for (let j = 0; j < 10; j++) {
    const p = alongLane(e, e.length * random(), (random() - 0.5) * 12)
    const spacing = j % 2 ? stepX : stepZ
    const change = (random() - 0.5) * 0.016
    const near = (v) => (round((v * 4) / spacing) * spacing) / 4 + change
    submit(j % 2 ? near(p.x) : p.x, j % 2 ? p.z : near(p.z))
  }
}
assert.equal(k, n)
const mask = 'answer=p.w>0.?vec4(float(laneTag),float(otherTag),laneOther.x,laneOther.w):laneHit;'
const { gpu, results } = await interrogate(size, atlas, positions, mask)
const errors = []
const stats = {
  used: k,
  secondary: 0,
  joins: 0,
  ambiguous: 0,
  unmatched: 0,
  side: 0,
  station: 0,
  cap: 0,
  first: 0,
  second: 0,
  paved: 0,
  skip: 0,
}
const a = {},
  b = {}
function fail(...args) {
  stats.unmatched++
  if (errors.length < 5) errors.push(args.map((x) => (typeof x === 'number' ? +x.toFixed(5) : x)))
}
for (let i = 0; i < k; i++) {
  const j = i * 8
  const x = positions[j],
    z = positions[j + 1]
  const d = nearestLane(grid, x, z, 29, -1, a)
  const primary = gpu[j],
    secondary = gpu[j + 6]
  const first = gpu[j + 4],
    second = gpu[j + 5]
  if (d > 11.616) {
    if (primary <= 11.587) fail('subcell', i, x, z, d, primary)
    stats.skip++
    continue
  }
  const d2 = nearestLane(grid, x, z, 27, a.lane, b)
  const err = abs(primary - d)
  stats.first = max(stats.first, err)
  if (!(err <= 0.01291)) fail('ground', i, x, z, a.lane, d, primary)
  if (d2 < 11.614) {
    stats.secondary++
    const delta = abs(secondary - d2)
    stats.second = max(stats.second, delta)
    if (!(delta <= 0.0134)) fail('second', i, x, z, a.lane, b.lane, d2, secondary)
    if (d2 - d < 0.013) {
      stats.ambiguous++
      continue
    }
    if ((second & 16383) !== b.lane) fail('connection', i, x, z, b.lane, second)
  }
  if (first < 0 || (first & 16383) !== a.lane) {
    fail('winner', i, x, z, a.lane, first)
    continue
  }
  const e = edges[a.lane]
  const ds = abs(gpu[j + 2] - a.s)
  const station = abs(ds - round(ds / 256) * 256)
  const side = abs(gpu[j + 1] - a.offset)
  if (d < 6.37) stats.paved++
  const near = min(a.s, e.length - a.s)
  if (near < 39) {
    stats.joins++
    const at = a.s < e.length * 0.5
    const to = at ? a.s : a.s - e.length
    const delta = abs(to - gpu[j + 3])
    stats.cap = max(stats.cap, delta)
    const lane = !!(at ? e.a : e.b).lane
    if (delta > 0.025 || lane !== !!(first & 32768)) fail('end', i, x, z, e.id, near, gpu[j + 3], first)
  }
  stats.station = max(stats.station, station)
  stats.side = max(stats.side, side)
  if (!(station < 0.0375 && side < 0.019)) fail('accuracy', i, x, z, e.id, a.s, d, station, side)
}
console.log(results, stats, errors)
if (process.argv.includes('--strict')) assert(!stats.unmatched)
