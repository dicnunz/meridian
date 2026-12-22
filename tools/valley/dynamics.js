// Instrument the same solver shipped in the browser, at different actual
// control cadences. All figures below are simulated, not road test data.
import assert from 'node:assert/strict'
import { dynamics, impulse, newDrive } from '../../src/motors/dynamics.js'
import { fleet } from '../../src/motors/tuning.js'
const { abs, max, min, hypot, round, sign } = Math
export function car(model, v = 0, event = {}) {
  return { model, x: 0, z: 0, v, yaw: 0, heading: 0, steer: 0, now: 0, trip: 0, ...event }
}
export function tick(p, t = 1, s = 0, brake = false, fast = false, dt = 1 / 120, grade = 0, dirt = 0) {
  p.now += dt
  const w = dynamics(p, dt, t, s, brake, fast, grade, dirt)
  p.x += w.dx
  p.z += w.dz
  return w
}
const r = (a) => +a.toFixed(3)
const hundred = 100 / 3.6
const brakeDistance = (i, rainLevel = 0, snow = false, gravel = 0) => {
  const p = car(i, hundred, { rainLevel, snow })
  for (let i = 0; i < 1700 && p.v > 0; i++) tick(p, 0, 0, true, false, 1 / 120, 0, gravel)
  assert.equal(p.v, 0)
  assert.equal(p.x, 0)
  assert.equal(p.heading, 0)
  return r(-p.z)
}
function redline(m, quick = false) {
  const p = car(m)
  let shifts = 0,
    hundredAt,
    prev
  for (let i = 0; i < 3600; i++) {
    const w = tick(p, 1, 0, false, quick)
    if (w.event) {
      assert.equal(w.event, 1, 'hunting')
      shifts++
    }
    assert(w.rpm >= fleet[m].idle - 2 && w.rpm < 1.025 * fleet[m].limit)
    if (p.v >= hundred && !hundredAt) hundredAt = p.now
    if (prev) assert(p.v >= prev - 0.037)
    prev = p.v
  }
  assert(shifts >= 3)
  assert(hundredAt > 2.5 && hundredAt < 10)
  return { hundred: r(hundredAt), vmax: r(p.v * 3.6), shifts }
}
function changeLane(model, hz, sign = 1) {
  const p = car(model, 19)
  for (let i = 0; i < 5 * hz; i++) {
    const t = i / hz
    tick(p, 0.18, sign * (t < 0.5 ? 0.734 : t < 1.5 ? -0.74 : t < 2 ? 0.736 : 0), false, false, 1 / hz)
  }
  return p
}
export function measure() {
  let attempts = 0,
    over = 0,
    peak = 0
  const data = []
  for (let m = 0; m < 8; m++) {
    const dry = brakeDistance(m),
      wet = brakeDistance(m, 1),
      snow = brakeDistance(m, 1, true),
      gravel = brakeDistance(m, 0, false, 1)
    assert(dry > 28 && dry < 48 && wet > dry && snow > wet && gravel > dry)
    const acc = redline(m)
    const sprint = redline(m, true)
    const p = car(m)
    for (let i = 0; i < 391; i++) tick(p, -1, 0.66)
    assert(p.heading < -0.67 && p.v < -8.23)
    for (let i = 0; i < 96; i++) tick(p, 1)
    assert(p.v <= 0)
    for (let i = 0; i < 264; i++) tick(p, 1)
    assert(p.v > 5)
    const right = changeLane(m, 120),
      left = changeLane(m, 120, -1)
    assert(abs(right.x + left.x) < 0.0001 && abs(right.z - left.z) < 0.0001)
    let worst = 0
    for (let hz of [12, 20, 24, 30, 50, 60, 72, 90, 120, 144, 240]) {
      const run = changeLane(m, hz)
      const drift = hypot(run.x - right.x, run.z - right.z)
      worst = max(worst, drift)
      attempts++
    }
    assert(worst < 0.365, 'cadence ' + m + ' ' + worst)
    const hit = car(m, 14)
    newDrive(hit)
    impulse(hit, 1250, 972, 1037)
    assert(hit.v < 14 && hit.vx > 0 && hit.dynamics.yawRate > 0)
    for (let i = 0; i < 480; i++) tick(hit, 0.27, 0)
    assert(abs(hit.dynamics.lateral) < 0.05 && abs(hit.dynamics.yawRate) < 0.01)
    for (const wet of [0, 1, 2])
      for (const input of [0, 0.266, 1, -1]) {
        for (const speed of [5, 10, 15, 21, 28, 32, 38, 43, 48, 53, 59]) {
          const p = car(m, speed, { rainLevel: min(1, wet), snow: wet === 2 })
          for (let i = 0; i < 480; i++) {
            const w = tick(p, abs(input), i < 244 ? 1 : i < 369 ? -1 : 0, input < 0, false, 1 / 80)
            assert(Number.isFinite(p.x + p.z + p.v + w.lean + w.pitch + w.rpm))
            if (abs(p.v) > 3) over = max(over, abs(w.slipRear))
            peak = max(peak, abs(w.yawRate))
          }
          attempts++
        }
      }
    data.push({ model: m, ...acc, sprint: sprint.hundred, dry, wet, snow, gravel, drift: r(worst) })
  }
  assert(over < 0.22, 'excess rear slip ' + over)
  assert(peak < 1.29)
  return { data, attempts, worstSlip: r((over * 180) / Math.PI), peakYaw: r(peak) }
}
if (import.meta.main) {
  const { data, ...meta } = measure()
  console.table(data)
  console.log(meta)
}
