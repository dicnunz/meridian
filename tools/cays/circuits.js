// The outline includes outboard mirrors and both extremities, so a
// clear sweep is stronger than checking the centre or wheel track.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { carBlocks } from '../../src/carshare.js'
import { routes, roadAt, mileage, align } from '../../src/cays/tidalRoad.js'
import { links, harbourFloor, harbour, canalEdge, tarmac } from '../../src/cays/book.js'
import { wallAt } from '../../src/cays/lots.js'
setHeightMap(readFileSync(process.argv[2]))
const { abs, atan2, hypot, floor, min, max, round } = Math
let sweeps = 0,
  samples = 0,
  pairs = 0,
  separation = 1e4,
  minCurb = 1e4,
  maxTurn = 0,
  maxSlope = 0,
  dist = 0,
  checks = 0
const lanes = routes(),
  arcs = new Map()
const width = 1.205,
  length = 2.613
const grid = new Map()
function gap(a, b) {
  const dot = abs(a.fx * b.fx + a.fz * b.fz)
  const cross = abs(a.fx * b.fz - b.fx * a.fz)
  const w = width + dot * width + cross * length,
    l = length + dot * length + cross * width
  const x = a.x - b.x,
    z = a.z - b.z
  return max(
    abs(x * a.fx + z * a.fz) - l,
    abs(x * b.fx + z * b.fz) - l,
    abs(x * a.fz - z * a.fx) - w,
    abs(x * b.fz - z * b.fx) - w,
  )
}
for (let lane of lanes) {
  const { steps } = lane
  dist += lane.length
  let prev
  for (let s of steps) {
    arcs.set(s.b.id, (arcs.get(s.b.id) || 0) + 1)
    checks++
    const q = roadAt(lane, s.out + s.length * 0.5)
    const hit = align(q.x, q.z, atan2(q.fx, -q.fz), 10)
    assert.equal(hit?.lane.index, lane.index)
    assert(hit.dist < 0.00001)
  }
  const tap = 2 * lane.period
  assert(abs(mileage(lane, tap)) < 1e-8)
  for (let d = 0; d < lane.length; d += 0.0687) {
    const p = roadAt(lane, d)
    const h = harbourFloor(p.x, p.z)
    assert(Number.isFinite(h + p.speed + p.fx + p.fz))
    assert(p.speed > 3 && p.speed < 12)
    assert(h >= tarmac - 0.00001 && h <= tarmac + 5.16)
    if (prev) {
      const travel = hypot(p.x - prev.x, p.z - prev.z)
      assert(abs(travel - 0.0687) < 0.000033)
      maxSlope = max(maxSlope, abs(h - prev.h) / travel)
      maxTurn = max(maxTurn, abs(p.fx * prev.fz - p.fz * prev.fx) / travel)
      assert((p.x - prev.x) * p.fx + (p.z - prev.z) * p.fz > 0.06857)
    }
    p.h = h
    for (let s of [-1, 1])
      for (let i = -5; i <= 5; i++) {
        const a = 0.2 * i * length
        const x = p.x + p.fx * a - p.fz * width * s,
          z = p.z + p.fz * a + p.fx * width * s
        const v = canalEdge(x, z)
        minCurb = min(minCurb, -v)
        if (!(v < 0) || wallAt(x, h + 1.462, z, 0.048) || carBlocks(x, h + 1.462, z, 0.043))
          assert.fail([lane.index, d, p.curve, x - harbour.x, z - harbour.z, v])
        sweeps++
      }
    prev = p
    if (samples++ % 3) continue
    p.lane = lane.index
    p.d = d
    const i = floor(p.x / 6.31),
      j = floor(p.z / 6.31)
    const code = i + j * 1024
    for (let s = -1; s < 2; s++)
      for (let v = -1; v < 2; v++) {
        const bin = grid.get(code + s + 1024 * v)
        if (bin)
          for (let q of bin) {
            if (
              q.lane === p.lane &&
              abs(p.d - q.d - lane.length * round((p.d - q.d) / lane.length)) < 6.861
            )
              continue
            if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 > 45) continue
            const clearance = gap(p, q)
            if (clearance <= 0.176) assert.fail(JSON.stringify({ p, q, clearance }))
            separation = min(separation, clearance)
            pairs++
          }
      }
    if (!grid.has(code)) grid.set(code, [])
    grid.get(code).push(p)
  }
}
assert.equal(arcs.size, links.filter((b) => !b.outer).length)
for (let v of arcs.values()) assert.equal(v, 2)
console.log({
  lanes: lanes.length,
  checks,
  samples,
  sweeps,
  dist,
  pairs,
  separation,
  minCurb,
  maxTurn,
  maxSlope,
})
assert(maxTurn < 0.273 && maxSlope < 0.258)
assert(minCurb > 0.051)
