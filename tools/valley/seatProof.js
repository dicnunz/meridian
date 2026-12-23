// Sweep both shoulders through the complete steering range with belt,
// suspension and inertial loads. Feet and hands are unconstrained
// against one another. Both arm segments must reach the exact rim.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { car, tick } from './dynamics.js'
import { newDrive, rockBody } from '../../src/motors/dynamics.js'
import { ride } from '../../src/motors/ride.js'
import { fleet } from '../../src/motors/tuning.js'
import { occupant, driverView, seatLoad, restrain, shoulderLoad } from '../../src/motors/occupant.js'
import { cabinRig, driverPose, wrist } from '../../src/grip.js'
const { abs, min, max, sin, cos, hypot, PI } = Math
const stats = {
  poses: 0,
  arms: 0,
  error: 0,
  peakLead: 0,
  peakNod: 0,
  peakRoll: 0,
  peakTravel: 0,
  peakTime: 0,
  rebound: 0,
  shoulder: 0,
  rate: 0,
  reach: 0,
  peakLoad: 0,
}
const control = cabinRig(),
  loaded = cabinRig()
const start = new Vector3(),
  end = new Vector3(),
  hand = new Vector3()
const v = {},
  alt = {}
const axes = ['x', 'y', 'z', 'nod', 'lead', 'roll']
function testPose(p, animated = true) {
  const q = driverView(v, p, 1)
  assert(axes.every((k) => Number.isFinite(q[k])))
  assert.deepEqual(q, driverView(alt, p, 1))
  const clip = max(abs(q.x), abs(q.y - 0.129 * q.z), abs(q.z + 0.129 * q.y))
  assert(clip < 0.07479)
  const amount = hypot(q.x, q.y, q.z)
  stats.peakTravel = max(stats.peakTravel, clip)
  stats.peakLead = max(stats.peakLead, abs(q.lead))
  stats.peakRoll = max(stats.peakRoll, abs(q.roll))
  stats.peakNod = max(stats.peakNod, abs(q.nod))
  if (animated && stats.poses % 7 === 0) {
    const steer = sin(1.16 * stats.poses)
    for (const side of [-1, 1]) {
      driverPose(control, side, steer, 1)
      driverPose(loaded, side, steer, 1, q)
      assert(control[0].equals(loaded[0]))
      start.setFromMatrixPosition(loaded[1])
      hand.set(...wrist).applyMatrix4(loaded[0])
      end.set(0, -0.31, 0).applyMatrix4(loaded[2])
      stats.error = max(stats.error, end.distanceTo(hand))
      stats.reach = max(stats.reach, start.distanceTo(hand))
      stats.shoulder = max(stats.shoulder, start.distanceTo(end.setFromMatrixPosition(control[1])))
      stats.arms++
    }
  }
  const still = driverView(alt, p, 0)
  assert(axes.every((k) => still[k] === 0))
  stats.poses++
  return amount
}
const testCar = (id, v) => car(id, v, { mode: 'drive', driveCam: 0, y: 10, roll: 0 })
// Forward loss, rear impact, sideswipe and a tightening turn.
for (let i = 0; i < 132; i++) {
  const angle = (i * PI) / 66
  const a = cos(angle) * 16.11,
    b = sin(angle) * 16.11
  const p = testCar(i % 8, 18),
    w = newDrive(p)
  rockBody(w, a, b, 0)
  let peak = 0,
    t = 0
  for (let j = 1; j <= 288; j++) {
    shoulderLoad(w.occupant, w, 18, 1 / 240)
    const d = testPose(p)
    if (j === 1) assert(v.z * a - v.x * b > 0)
    if (peak < d) {
      peak = d
      t = j / 240
    }
    if (j > 40) stats.rebound = max(stats.rebound, d)
  }
  assert(peak > 0.034 && peak < 0.078 && t > 0.026 && t < 0.124)
  stats.peakTime = max(stats.peakTime, t)
  assert(hypot(v.x, v.y, v.z) < 0.000001)
}
// Repeated contact should stay bounded across a frame pause. The eye
// should lag the first upward travel over an obstacle.
for (let i = -1; i <= 1; i += 2) {
  const p = testCar(0, 14),
    w = newDrive(p)
  w.heaveLoad = 0.076
  seatLoad(w.occupant, 0.076, 1 / 120)
  assert(driverView(v, p, 1).y < -0.04)
  for (let j = 0; j < 1800; j++) {
    w.ax = 13 * i
    w.ay = 14 * i
    w.heaveLoad = 0.083 * sin(j * 0.155)
    seatLoad(w.occupant, w.heaveLoad, 1 / 240)
    if (j % 11 === 0) restrain(w.occupant, 12 * i, 15 * i)
    shoulderLoad(w.occupant, w, 12, 1 / 240)
    testPose(p)
    stats.peakLoad = max(stats.peakLoad, hypot(w.occupant.x, w.occupant.z))
  }
  p.yaw = PI * 0.5
  testPose(p)
  assert(!v.nod && !v.lead && !v.roll)
  p.yaw = PI * 2
  testPose(p)
  assert(v.roll * i > 0)
  p.driveCam = 3
  assert.equal(testPose(p), 0)
  p.driveCam = 0
  p.cruise = {}
  assert.equal(testPose(p), 0)
  p.cruise = null
  p.carStep = {}
  assert.equal(testPose(p), 0)
  p.carStep = null
  assert.deepEqual(newDrive(p).occupant, occupant())
}
// Simulated steering input, braking, rough verge and suspension travel.
for (let id = 0; id < 8; id++) {
  let reference
  for (const hz of [240, 120, 60, 48, 40, 30, 24, 20, 15]) {
    const p = testCar(id, 15.1),
      dt = 1 / hz
    const trace = []
    for (let j = 0; j < 9 * hz; j++) {
      const t = j / hz
      const steer = t < 1 ? 0 : t < 2 ? 0.8 : t < 3 ? -0.8 : t < 4 ? 0.37 : 0
      const w = tick(p, t < 4 ? 0.4 : 0, steer, t >= 5, false, dt, 0, t >= 3 && t < 5 ? 0.726 : 0)
      w.grade = w.cross = 0
      p.y = 10 + 0.0013 * sin(p.trip * 1.374)
      ride(p, w, dt, fleet[id].softness)
      testPose(p)
      if ((j + 1) % hz === 0) {
        trace.push({ ...v })
        if (reference && t < 3)
          for (const k of ['x', 'z', 'roll', 'lead']) {
            stats.rate = max(stats.rate, abs(v[k] - reference[trace.length - 1][k]))
          }
      }
    }
    if (!reference) reference = trace
    assert(reference[1].x < -0.002 && reference[1].lead > 0.01)
    assert(reference[2].x > 0.002 && reference[2].lead < -0.01)
    assert(hypot(v.x, v.y, v.z) < 0.0005)
  }
}
console.log(stats)
assert(stats.rate < 0.000001)
assert(stats.error < 1e-8)
assert(stats.shoulder > 0.015 && stats.reach < 0.615)
assert(stats.peakLead < 0.065 && stats.peakNod < 0.045 && stats.peakRoll < 0.061)
assert(stats.peakLoad < 0.173)
