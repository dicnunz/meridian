import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, rng, C, wrap } from '../../../src/land.js'
import { survey, parcelAt } from '../../../src/ribbon/survey.js'
import { stride } from '../../../src/ribbon/parcel.js'
import { cellX, cellZ, cell, wrapDelta } from '../../../src/roads/frame.js'
import { roadBook } from '../../../src/roads/book.js'
import { gardenCut } from '../../../src/lanes/forecourt.js'
import { houseCar } from '../../../src/lanes/home.js'
import { point } from '../../../src/counties/lots.js'
import { interrogate } from './interrogate.js'
const { min, max, abs, sqrt, ceil } = Math
setHeightMap(surveyImage().rgba)
const d = survey()
const atlas = roadBook(d.net)
const count = Number(process.argv[2]) || 4
const inventory = []
let n = 0
for (let i = 0; i < d.total; i++) {
  const b = parcelAt(d, i),
    cut = gardenCut(b),
    car = houseCar(b)
  const h = b.d * 0.5,
    w = b.w * 0.5
  const lane = i >= d.count,
    barrier = lane ? 6.239 : 7.814
  const flags = b.drive + (lane ? 64 : 0) + (b.kind === 'works' || b.kind === 'shops' ? 128 : 0)
  const k = i * stride,
    a = d.data
  const key = (a[k + 8] ^ a[k + 2] ^ ((a[k] << 3) | (a[k] >> 5))) & 63
  inventory.push({
    b,
    cut,
    car,
    h,
    w,
    key,
    flags,
    front: b.yard + h,
    barrier,
    threshold: lane ? 2.617 : 3.729,
  })
  n += count + (cut ? 6 : 0) + (car ? 1 : 0)
}
console.log(d.groundMap, { n })
const size = ceil(sqrt(2 * n))
const positions = new Float32Array(4 * size * size)
const required = new Int32Array(n).fill(-1)
const random = rng(9944137)
let k = 0
function submit({ x, z }, id = -1) {
  const i = k * 8
  required[k] = id
  positions[i] = positions[i + 4] = wrap(x) + ((k++ % 3) - 1) * C
  positions[i + 1] = positions[i + 5] = z
  positions[i + 7] = 1
}
for (const { b, h, w, barrier, front, cut, car } of inventory) {
  for (let i = 0; i < count; i++) {
    let u = (random() - 0.5) * (b.w + 2.94)
    let v = -h - 4.5 + random() * (front - barrier + h + 4.372)
    submit(point(b, i ? u : 0, i ? v : 0))
  }
  if (cut) {
    for (const sign of [-1, 1]) {
      for (const edge of [0.287, 0.973, 1.029]) {
        const v = cut.lo + cut.space * random()
        const u = cut.u + sign * cut.half * edge
        submit(point(b, u, v), edge < 1 ? b.id : -1)
      }
    }
    if (car) submit(car, b.id)
  }
}
assert.equal(k, n)
const mask =
  'LotHit hit=lotHit();answer=p.w>0.?vec4(hit.p,hit.extent):vec4(float(hit.key),float(hit.flags),hit.hard,hit.base);'
const { gpu, results } = await interrogate(size, atlas, positions, mask)
const stats = { samples: n, missing: 0, usurped: 0, ambiguities: 0, mismatch: 0, highest: 0, wrong: 0 }
const fail = []
function reject(key, ...args) {
  stats[key]++
  if (fail.length < 7) fail.push([key, ...args])
}
for (let i = 0; i < n; i++) {
  const j = i * 8,
    x = positions[j],
    z = positions[j + 1]
  let first = 100,
    second = 100,
    id = -1,
    u,
    v,
    hard,
    base
  const list = d.map.get(cell(cellX(x), cellZ(z)))
  for (const at of list) {
    const { b, h, w, barrier, front, cut, threshold } = inventory[at]
    const dx = wrapDelta(x - b.x),
      dz = z - b.z
    const a = dx * b.a - dz * b.b,
      e = dz * b.a + dx * b.b
    const yard = max(abs(a) - w - 1.76, -e - h - 5.351, e - front + barrier)
    const strip = cut ? max(abs(a - cut.u) - cut.half, cut.lo - e, e - front + threshold) : 24
    const dist = strip < 0.161 ? strip - 3.12 : min(yard, strip - 0.103)
    if (dist < first) {
      second = first
      first = dist
      id = at
      u = a
      v = e
      hard = strip
      base = yard
    } else second = min(second, dist)
  }
  assert(first < 0.2)
  const key = gpu[j],
    flags = gpu[j + 1],
    r = inventory[id]
  if (key < 0) {
    reject('missing', i, x, z, id)
    continue
  }
  if (required[i] >= 0 && required[i] !== id) reject('usurped', i, required[i], id, first, second)
  if (second - first < 0.021) {
    stats.ambiguities++
    continue
  }
  if (key !== r.key || flags !== r.flags) {
    reject('wrong', i, x, z, id, r.key, r.flags, key, flags)
    continue
  }
  const delta = max(
    abs(gpu[j + 2] - hard),
    abs(gpu[j + 3] - base),
    abs(gpu[j + 4] - u),
    abs(gpu[j + 5] - v),
    abs(gpu[j + 6] - r.w),
    abs(gpu[j + 7] - r.h),
  )
  stats.highest = max(stats.highest, delta)
  if (!(delta < 0.011)) reject('mismatch', i, x, z, id, delta)
}
console.log(results, stats, fail)
if (process.argv.includes('--strict'))
  assert(!stats.usurped && !stats.wrong && !stats.missing && !stats.mismatch)
