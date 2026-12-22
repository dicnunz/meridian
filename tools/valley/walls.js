import assert from 'node:assert/strict'
import { vehicle, place } from '../../src/motors/impacts.js'
import { sweep } from '../../src/motors/walls.js'
const { abs, max, min, hypot, sin, cos, PI } = Math
const wall = (x, y, z, r) => z - r < -10
const pole = (x, y, z, r) => hypot(x, z + 10) < r + 0.065
const power = (a) => a.vx * a.vx + a.vz * a.vz + (a.omega * a.omega * a.im) / a.ii
let queries = 0,
  contact = 0,
  tests = 0,
  perCall = 0,
  maxLaunch = 0
function advance(a, dt, shape = wall) {
  let hits = []
  const q = queries,
    energy = power(a)
  const turn = a.omega * dt
  const x = a.cx + a.vx * dt - sin(a.heading + turn) * a.offset
  const z = a.cz + a.vz * dt + cos(a.heading + turn) * a.offset
  sweep(
    a,
    1.72,
    x,
    z,
    a.heading + turn,
    dt,
    (x, y, z, r) => {
      queries++
      return shape(x, y, z, r)
    },
    (b, c) => {
      contact++
      assert(abs(hypot(c.nx, c.nz) - 1) < 1e-7)
      hits.push({ ...c })
    },
  )
  tests++
  assert(power(a) <= energy + 1e-6)
  perCall = max(perCall, queries - q)
  return hits
}
function impact(m) {
  const a = vehicle({}, m, 0, 0, 0, 54)
  for (let h of [0, PI]) {
    const b = vehicle({}, m, 0, 0, h, h ? -54 : 54)
    const hits = advance(b, 0.2)
    assert.equal(hits.length, 1)
    assert(abs(b.z + 10 - b.half) < 0.7 && b.vz > 0 && abs(b.omega) < 1e-8)
    assert(abs(hits[0].force - 54) < 0.0001)
  }
  for (let offset of [-0.89, -0.41, 0, 0.51, 0.89]) {
    const b = vehicle({}, m, offset, 0, 0, 44)
    assert(advance(b, 0.45, pole).length)
    assert(b.z > -11.21 || (b.x * Math.sign(offset) > 1.5 && b.vx * offset > 0))
    if (abs(offset) > 0.6) assert(b.omega * offset > 0)
  }
  const free = vehicle({}, m, 1.34, 0, 0, 40)
  assert(!advance(free, 0.5, pole).length && abs(free.z + 20) < 0.0001)
  // Brush a wall then follow it. Reverse motion should always clear it.
  const wallHit = vehicle({}, m, 0, -10 + a.half - 0.04, 0, -2.5)
  advance(wallHit, 0.008)
  assert(wallHit.z > -10 + a.half - 0.032)
  // Smooth oblique surfaces anywhere in the 94 km circuit. If a planar
  // contact is head-on, it should arrest the car without spinning it.
  let error = 0,
    peak = 0
  for (let i = 0; i < 128; i++) {
    const h = (i * 0.446633 - 1.93) * PI
    const dx = sin(h),
      dz = -cos(h),
      x = 43088.12,
      z = -21315.44
    const plane = (u, y, v, r) => (u - x) * dx + (v - z) * dz + r > 10
    const b = vehicle({}, m, x, z, h, 35)
    let hits = advance(b, 0.266, plane)
    assert(hits.length)
    peak = max(peak, abs(b.omega))
    error = max(error, hypot(hits[0].nx + dx, hits[0].nz + dz))
    assert((b.x - x) * dx + (b.z - z) * dz < 10 - b.half + 0.001)
    const c = vehicle({}, m, x, z, h + 0.0031, 36.9)
    advance(c, 0.256, plane)
    maxLaunch = max(maxLaunch, abs(c.omega))
  }
  return { m, peak, error }
}
const results = Array.from({ length: 8 }, (_, m) => impact(m))
console.table(results)
console.log({ tests, contact, queries, perCall, maxLaunch })
assert(maxLaunch < 0.26)
for (const r of results) assert(r.error < 0.012 && r.peak < 0.14)
