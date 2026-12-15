import { strict as assert } from 'node:assert'
import { gardens, pave, distance, pitch, side, reach } from '../src/borough/gardens/plate.js'
import { groundworks } from '../src/borough/courts.js'
import { cityNetwork } from '../src/borough/network.js'
import { setHeightMap } from '../src/land.js'
import { readFileSync } from 'node:fs'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { contains, dist } from '../src/borough/axis.js'
import { railLocation } from '../src/borough/line.js'
const { max, min, hypot, abs, cos, sin } = Math
setHeightMap(readFileSync(process.argv[2]))
let space = 0,
  count = 0,
  primary = 0,
  second = 0,
  length = 0,
  routes = 0,
  wide = 0,
  sites = 0,
  inside = 0,
  hits = 0,
  closest = 100,
  outer = []
console.time('Garden plan')
const plan = gardens()
const data = pave(plan)
console.timeEnd('Garden plan')
assert.equal(plan.lots.length, 22)
assert(!plan.byId.has(88))
assert.deepEqual(data, pave(plan))
assert.equal(data.length, 2 * side * side)
for (let p of plan.lots) {
  assert(p.ring.length >= 3 && p.area > 1000)
  space += p.area
  assert(p.marks.length >= 2)
  assert(p.u >= 0 && p.v >= 0 && p.u + p.w <= side && p.v + p.h <= side)
  for (let q of plan.lots) {
    if (p === q) continue
    assert(p.u + p.w <= q.u || p.v + p.h <= q.v || q.u + q.w <= p.u || q.v + q.h <= p.v)
  }
  for (let z = p.b; z < p.d; z += 1.091) {
    for (let x = p.a; x < p.c; x += 1.09) {
      if (!contains(p.ring, [x, z])) continue
      const a = distance(data, p, x, z),
        b = distance(data, p, x, z, 1)
      assert(Number.isFinite(a + b))
      count++
      if (a < 0) primary++
      if (b < 0) second++
    }
  }
  for (let r of p.lanes) {
    routes++
    const v = r.points
    let last = v[0]
    for (let i = 1; i < v.length; i++) {
      const next = v[i],
        span = dist(last, next)
      for (let s = 0; s < span; s += 0.421) {
        const t = s / span,
          x = last[0] + t * (next[0] - last[0]),
          z = last[1] + t * (next[1] - last[1])
        if (!contains(p.ring, [x, z])) continue
        const d = min(distance(data, p, x, z), distance(data, p, x, z, 1))
        length += min(0.421, span - s)
        if (r.width > 2.5) wide += min(0.421, span - s)
        if (d > 0.13) hits++
      }
      last = next
    }
  }
  for (let o of p.land) {
    sites++
    const { x, z, w, h, a } = o
    let corners = 0
    for (let m of [-0.5, 0.5])
      for (let n of [-0.5, 0.5]) {
        const u = x + w * m * cos(a) + h * n * sin(a),
          v = z - w * m * sin(a) + h * n * cos(a)
        if (p.fits(u, v, 2.71)) corners++
        const rail = railLocation([u + p.x, v + p.z]).d
        closest = min(closest, rail)
      }
    if (corners < 4) outer.push([p.id, o.type, x, z, corners])
    if (p.fits(x, z, 2.32)) inside++
  }
}
const g = groundworks(cityNetwork(), plan)
g.userData.civic = data
const { shipment, transfer, bytes } = loadCargo([[g, null, { kind: 'civic' }]])
const [[draw]] = unloadCargo(structuredClone(shipment, { transfer }))
assert.equal(data.byteLength, 0)
assert.equal(draw.userData.civic.byteLength, 2 * side * side)
const { position, uv, civil } = draw.attributes
let floor = 0,
  error = 0,
  base = 0
for (let i = 0; i < position.count; i++) {
  const p = plan.byId.get(civil.getW(i))
  if (!p) {
    assert.equal(civil.getY(i), 0)
    base++
    continue
  }
  floor++
  const x = position.getX(i),
    z = position.getZ(i)
  const u = uv.getX(i),
    v = uv.getY(i)
  const err = max(abs(p.u * pitch - p.x - p.low + x - u), abs(p.v * pitch - p.z - p.left + z - v))
  error = max(error, err)
  assert.equal(civil.getY(i), 256)
  assert(
    u / pitch >= p.u + 5 &&
      u / pitch <= p.u + p.w - 5 &&
      v / pitch >= p.v + 5 &&
      v / pitch <= p.v + p.h - 5,
  )
}
console.log({
  space,
  count,
  primary,
  second,
  routes,
  length,
  wide,
  sites,
  inside,
  hits,
  outer,
  closest,
  floor,
  base,
  error,
  bytes,
})
assert(inside === sites && sites >= 68 && wide > 11800)
assert(error < 0.0002 && floor > 1000 && base > 3000)
assert(closest > 5.13)
assert.equal(outer.length, 0)
assert.equal(hits, 0)
