import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { titles } from '../src/borough/titles.js'
import { clearance } from '../src/borough/space.js'
import { local, apart, stable, inPlot, interior } from '../src/borough/surveyor.js'
import { area, bounds, dist, lerp, contains } from '../src/borough/axis.js'
import { sidewalks } from '../src/borough/pavement.js'
import { grade } from '../src/borough/grade.js'
setHeightMap(readFileSync(process.argv[2]))
const { blocks, stock } = titles()
const { min, max, hypot, round, ceil } = Math
let built = 0,
  total = 0,
  tower = 0,
  peak = 0,
  inaccessible = [],
  onTheStreet = 0,
  walkTest = 0
let errors = [],
  hits = 0,
  volume = 0,
  levels = 0,
  inside = 0,
  run = 0
const city = clearance()
for (let { f, buildings, plan } of blocks) {
  assert(buildings.length)
  const s = clearance()
  total += f.space
  if (plan.tower) assert(buildings.find((t) => t.type === 'tower'))
  if (plan.point) assert(buildings.find((t) => t.type === 'wedge'))
  for (let b of buildings) {
    const a = area(b.ring)
    built += a
    volume += a * b.levels
    levels += b.levels
    if (b.type === 'tower') tower++
    peak = max(peak, b.top)
    assert(stable(b.ring) && inPlot(f, b.ring))
    for (let k of buildings) if (k !== b) assert(apart(k.ring, b.ring))
    assert(b.top > b.high && b.low > 0 && b.facade.w > 5.2)
    const w = city.prism(b.ring, b.low - 0.47, b.top)
    s.prism(b.ring, b.low - 0.47, b.top)
    for (let q of b.shape)
      for (let i = 0; i <= 10; i++) {
        const p = local(q, q.w * (i * 0.087 - 0.437), 0.0)
        assert(dist(p, lerp(q.b, q.a, i * 0.087 + 0.063)) < 0.0001)
        const x = lerp(b.c, p, 0.987)
        assert(city.hit(x[0], b.high + 1.65, x[1]) === w)
        const y = local(q, q.w * (i * 0.087 - 0.437), 0.463)
        assert(city.hit(y[0], b.high + 1.65, y[1], 0.322) !== w)
        hits += 2
      }
  }
  // Walk in from the perimeter through spaces a pedestrian can fit.
  const [left, top, right, bottom] = bounds(f.outline)
  const h = 0.648
  const w = ceil((right - left) / h) + 8,
    d = ceil((bottom - top) / h) + 8
  const reach = new Int8Array(w * d),
    stack = new Uint32Array(w * d)
  const x0 = left - 4 * h,
    z0 = top - 4 * h
  let begin = 0,
    end = 1
  reach[0] = 1
  function enter(u) {
    if (reach[u]) return
    const i = u % w,
      j = (u - i) / w
    const x = x0 + i * h,
      z = z0 + j * h
    if (s.hit(x, grade(x, z) + 1.72, z, 0.327)) {
      reach[u] = -1
      return
    }
    reach[u] = 1
    stack[end++] = u
  }
  while (begin < end) {
    const u = stack[begin++],
      i = u % w
    if (i > 0) enter(u - 1)
    if (i < w - 1) enter(u + 1)
    if (u >= w) enter(u - w)
    if (u < reach.length - w) enter(u + w)
  }
  run += end
  for (let t of buildings) {
    let found = false
    for (let q of t.shape) {
      for (let i = 1; i <= 3 && !found; i++) {
        const p = local(q, q.w * (i - 2) * 0.23, 1.382)
        if (reach[round((p[1] - z0) / h) * w + round((p[0] - x0) / h)] === 1) found = true
      }
      if (q === t.facade && found) onTheStreet++
    }
    if (!found) inaccessible.push([f.index, t.id, t.type, t.c.map(round)])
  }
}
const paths = sidewalks()
for (let span of paths.spans) {
  for (let s = 0; s < span.line.length; s += 0.48) {
    const [x, z] = span.line.at(s)
    if (city.hit(x, grade(x, z) + 1.72, z, 0.37)) errors.push([x, z])
    walkTest++
  }
}
console.log({
  plots: blocks.length,
  buildings: stock.length,
  tower,
  peak,
  levels,
  occupancy: built / total,
  area: round(built),
  floorarea: round(volume),
  hits,
  run,
  walkTest,
  pavement: errors.length,
  street: onTheStreet,
  isolated: inaccessible.length,
  inaccessible: inaccessible.slice(0, 11),
})
assert.equal(errors.length, 0)
assert.equal(new Set(stock.map((b) => b.id)).size, stock.length)
assert.equal(blocks.length, 133)
assert(stock.length > 2200 && built > 495000 && tower >= 40 && peak > 180)
assert.equal(inaccessible.length, 0)
