import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { X, Z, C, wrap, setHeightMap, homeZ, floor, shift } from '../src/land.js'
import {
  pedal,
  wheels,
  mountCycle,
  wheelRadius,
  front,
  rear,
  axle,
  crank,
  bikeView,
  leaveCycle,
} from '../src/cycle.js'
import { bicycle, gripX, gripY, gripZ, steerZ } from '../src/bicycle.js'
import { riderPose, bikePose } from '../src/cyclist.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const joints = () => Array.from({ length: 15 }, () => new T.Matrix4())
const frame = joints(),
  body = joints()
const q = new T.Vector3(),
  r = new T.Vector3()
const geo = bicycle()
let worst,
  hand = 0,
  foot = 0,
  acts = 0,
  rotations = 0
for (let a of geo.attributes.position.array) assert(Number.isFinite(a))
for (let a of geo.attributes.normal.array) assert(Number.isFinite(a))
const rider = { pitch: -0.146, yaw: 0, heading: 0, bike: { spin: 1.844 } }
for (let [rest, seat, cadence] of [
  [1, 0, 0],
  [0, 0, 5],
  [0, 0.078, 10],
  [0.484, 0.023, 3],
]) {
  for (let j = -17; j <= 17; j++)
    for (let i = 0; i < 128; i++) {
      Object.assign(rider.bike, { turn: j * 0.052, angle: (Math.PI * 2 * i) / 128, rest, seat, cadence })
      bikePose(frame, rider.bike)
      riderPose(body, frame, rider, i / 128)
      for (let part of body) assert(Math.abs(part.determinant() - 1) < 1e-6)
      const span = (i, j) => q.setFromMatrixPosition(body[i]).distanceTo(r.setFromMatrixPosition(body[j]))
      for (let k of [0, 1]) {
        let m = 3 + k * 3,
          n = 9 + k * 3,
          s = k * 2 - 1
        assert(Math.abs(span(m, m + 1) - 0.437) < 0.000001)
        assert(Math.abs(span(m + 1, m + 2) - 0.43) < 0.000001)
        assert(Math.abs(span(n, n + 1) - 0.303) < 0.000001)
        assert(Math.abs(span(n + 1, n + 2) - 0.259) < 0.000001)
        if (!rest || k === 0) {
          const miss = q
            .set(0, -0.097, 0.086)
            .applyMatrix4(body[m + 2])
            .distanceTo(r.setFromMatrixPosition(frame[5 + k]))
          foot = Math.max(foot, miss)
        }
        const grip = q.set(0, -0.059, 0).applyMatrix4(body[n + 2])
        const target = r.set(gripX * s, gripY, gripZ - steerZ).applyMatrix4(frame[3])
        const miss = grip.distanceTo(target)
        if (hand < miss) {
          hand = miss
          worst = { j, i, k, rest, seat, cadence }
        }
      }
      acts++
    }
}
console.log({ poses: acts, triangles: geo.index.count / 3, foot, hand, worst })
assert(hand < 0.003 && foot < 0.003)
let steps = 0
const open = () => false,
  flat = () => 53
const start = (terrain = flat, x = 0, z = -125, heading = 0) => {
  const p = { x, z, y: terrain(x, z) + 1.72, v: 0, yaw: heading, now: 33, dist: 0, mode: 'walk' }
  assert(mountCycle(p, open, terrain))
  assert(!mountCycle(p, open, terrain))
  return p
}
function ride(p, seconds, f = 1, s = 0, sprint = false, brake = false, block = open, terrain = flat) {
  for (let j = 0; j < Math.round(seconds * 90); j++) {
    p.now += 1 / 90
    pedal(p, 1 / 90, f, s, sprint, brake, block, terrain)
    steps++
    assert(Number.isFinite(p.v) && Number.isFinite(p.x) && Number.isFinite(p.y))
    assert(Math.abs(p.bike.lean) < 0.552)
    assert(p.v >= 0 && p.v < 18.67)
    assert(p.bike.gear >= 0 && p.bike.gear <= 5)
    assert(Math.abs(p.bike.distance - p.bike.spin * wheelRadius) < 1e-7)
  }
}
const a = start(),
  b = start(),
  c = start(),
  d = start()
ride(a, 14)
ride(b, 14, 1, 0, true)
assert(b.v > a.v + 2)
assert(Math.abs(a.z + 125 + a.bike.distance) < 1e-7)
const slow = a.v,
  fast = b.v
ride(a, 1, 0)
assert(a.v < slow)
ride(a, 3, 0, 0, false, true)
assert.equal(a.v, 0)
assert.equal(bikeView(a), 1)
assert.equal(bikeView(a), 0)
leaveCycle(a)
assert(a.mode === 'walk' && !a.bike)
ride(b, 2, 1, 1)
assert(b.heading > 0.6 && b.bike.lean > 0.33)
ride(b, 5, 1, -1)
assert(b.heading < 0 && b.bike.lean < -0.31)
ride(c, 15, 1, 0, false, false, (x, y, z, r) => z - r < -133)
assert(c.z > -133 && c.z < -131.84 && c.v === 0)
d.cruise = { target: 6.9 }
ride(d, 12, 0)
assert(Math.abs(d.v - 6.9) < 0.03)
ride(d, 0.6, 0, 0, false, true)
assert(!d.cruise)
const climb = (x, z) => 53 - z * 0.15,
  fall = (x, z) => 53 + z * 0.15
const e = start(climb, 0, 0),
  h = start(fall, 0, 0)
ride(e, 8, 1, 0, false, false, open, climb)
ride(h, 8, 1, 0, false, false, open, fall)
assert(e.v < h.v - 0.4)
const seam = start(flat, C * 0.5 - 0.011, 0, Math.PI * 0.5)
ride(seam, 5)
assert(seam.x < -46000)
const bikeZ = homeZ
const real = (x, z) => floor(x, z)
const haven = start(real, 6.1, bikeZ, -0.12)
ride(haven, 1.2, 1, 0, false, false, open, real)
assert(haven.bike.distance > 1)
let limit = 0
for (let j = -31; j < 32; j++)
  for (let i = -32; i <= 32; i++)
    for (let heading of [0, Math.PI * 0.5, -Math.PI, 1.133]) {
      const z = j * Z,
        x = i * X + shift(z)
      const q = wheels(x, z, heading, 99)
      assert(Number.isFinite(q.height) && Number.isFinite(q.grade))
      limit = Math.max(limit, Math.abs(q.grade))
      rotations++
    }
console.log({ slow, fast, downhill: h.v, uphill: e.v, steps, rotations, limit })
