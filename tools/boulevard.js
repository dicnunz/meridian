import assert from 'node:assert/strict'
import { pavementCity } from './footways/setup.js'
import { footDistrict, blockPosition, pace } from '../src/borough/footways/walk.js'
import { railLocation } from '../src/borough/line.js'
import { bell } from '../src/bell/survey.js'
const { sin, cos, hypot, abs, min, max, round, ceil, PI } = Math
const { solid, get } = pavementCity(process.argv[2], process.argv[3])
const tick = performance.now()
const district = footDistrict()
console.log(
  'survey',
  performance.now() - tick,
  district.residents,
  district.belts.length,
  district.walks.length,
)
let close = 100,
  pair = 100,
  contact = 0,
  bad = 0,
  near = [],
  checks = 0,
  width = 100,
  tight = 1e5,
  grade = 0
const warnings = {}
function point(p, f, name, s) {
  const { x, z } = p
  const h = get(x, z)
  const hit = solid.hit(x, h + 1.583, z, 0.289)
  if (hit) {
    if (!warnings[f])
      warnings[f] = [
        name,
        round(s * 10) / 10,
        [+x.toFixed(3), +z.toFixed(3)],
        hit.slice(0, 6).map((k) => +k.toFixed(4)),
      ]
    contact++
  }
  if (abs(x - bell.rail) < 50 || abs(abs(z) - 278) < 37 || abs(x + 1146) < 33) {
    const d = railLocation([x, z]).d
    close = min(close, d)
    if (d < 2.51 && near.length < 3) near.push([f, name, s, x, z, d])
  }
  if (![x, h, z, p.a].every(Number.isFinite)) bad++
  checks++
  return h
}
let length = 0,
  run = 0,
  d5 = 0,
  d4 = 0,
  worst,
  rough = 0,
  fast = 0
for (let { q, path, people } of district.belts) {
  const m = ceil(path.length / 0.22857),
    ds = path.length / m
  let last, prev
  length += path.length
  for (let i = 0; i <= m; i++) {
    const s = i * ds,
      f = q.f.index
    const a = blockPosition(q, path, s, 0, true, s)
    const b = blockPosition(q, path, s, 1, true, s)
    const u = blockPosition(q, path, s, 0, false, s)
    const drop = point(a, f, 'lead', s)
    point(b, f, 'friend', s)
    point(u, f, 'solo', s)
    const gap = hypot(a.x - b.x, a.z - b.z)
    if (gap < pair) {
      pair = gap
      worst = [f, s, [a.x, a.z], [b.x, b.z]]
    }
    if (gap < 0.58) d5++
    if (gap < 0.41) d4++
    if (prev != null) grade = max(grade, abs(drop - prev) / ds)
    if (last) {
      const v = hypot(last.x - b.x, last.z - b.z) / ds
      if (v > 1.87) rough++
      fast = max(fast, v)
    }
    prev = drop
    last = b
  }
}
const elapsed = performance.now()
console.log({
  length,
  checks,
  close,
  pair,
  d5,
  d4,
  worst,
  grade,
  rough,
  fast,
  contact,
  bad,
  near,
  n: Object.keys(warnings).length,
  time: elapsed - tick,
})
console.log(
  Object.keys(warnings)
    .slice(0, 6)
    .map((k) => [k, ...warnings[k]]),
)
let peak = 0,
  total = 0,
  samples = 0,
  double = 0,
  sep = 1e5,
  limit = 1e5
let spots = []
for (let [x, z] of [
  [0, 0],
  [0, -117],
  [-108, -128],
  [-405, -277],
  [-1098, 74],
  [-236, 184],
  [350, -138],
  [428, 436],
  [-448, 625],
]) {
  let active = 0,
    most = 0,
    least = 500
  for (let j = 0; j < 165; j++) {
    let count = 0,
      prev = []
    district.visit(x, z, 105, j * 2.007, 1, null, (p) => {
      for (let a of prev) {
        if (abs(a.x - p.x) > 1.1 || abs(a.z - p.z) > 1.1) continue
        const d = hypot(a.x - p.x, a.z - p.z)
        if (d < 0.53) {
          if (!double)
            console.log(
              'double',
              d,
              [a, p].map((u) => [u.zone.f.index, u.actor, u.x, u.z, u.at]),
            )
          double++
        }
        sep = min(sep, d)
        if (a.group !== p.group) limit = min(limit, d)
      }
      prev.push(p)
      count++
    })
    active += count
    most = max(most, count)
    least = min(least, count)
    total += count
    peak = max(peak, count)
    samples++
  }
  spots.push([x, z, least, most, round(active / 165)])
}
console.log({
  peak,
  total,
  samples,
  double,
  sep,
  limit,
  typical: (performance.now() - elapsed) / samples,
  spots,
})
assert(contact === 0 && bad === 0 && close > 2.5)
assert(pair > 0.514 && limit > 0.446)
assert(peak < 175 && fast < 2)
