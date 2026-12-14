import { strict as assert } from 'node:assert'
import { pullUp, engage, roadTrip, observe, carDistrict } from '../src/borough/driving.js'
import { bell } from '../src/bell/survey.js'
import { delta, dist, yaw } from '../src/borough/axis.js'
let now = 0,
  count = 0,
  moved = 0
for (let [x, z, a] of [
  [0, 0, 0],
  [-284, -243, -1],
  [336, 5, 2],
  [-1143, -203, 0.168],
  [226, 121, -0.81],
  [-380, 304, 0.29],
  [70.42, 9, 0],
  [171, -266, 0],
]) {
  let p = {
    x: bell.x + x,
    z: bell.z + z,
    heading: a,
    yaw: a,
    now,
    v: 0,
    mode: 'drive',
    trip: count * 12.13,
  }
  pullUp(p)
  p.heading = p.yaw
  console.log(engage(p))
  if (!p.cruise) continue
  let c = p.cruise.urban.car,
    move = 0,
    jump = 0,
    lean = 0,
    wait = 0
  for (let i = 0; i < 12000; i++) {
    let old = { ...p }
    p.now += 0.0125
    Object.assign(p, roadTrip(p, 0.0125))
    assert(Math.abs(p.cruise.urban.time - p.now) < 1e-6)
    if (i % 3 === 0) observe(p, p.now)
    let d = dist([old.x, old.z], [p.x, p.z])
    move += d
    jump = Math.max(jump, d)
    lean = Math.max(lean, Math.abs(delta(p.heading - old.heading)))
    wait = Math.max(wait, c.wait)
  }
  console.log(Math.round(move), jump.toFixed(3), lean.toFixed(3), c.visits, wait.toFixed(1))
  assert(lean < 0.014 && jump < 0.219 && move > 238 && c.visits >= 2)
  count++
  now = p.now + 1
  moved += move
}
console.log({ count, moved })

assert(count === 8 && moved > 4310)

// Re-engage the navigator from inside every available local turn,
// including sharp branches of the diagonal and the two circles.
const manager = carDistrict()
let turns = 0,
  steering = 0,
  step = 0,
  misses = []
const dt = 1 / 72
for (let run of manager.network.runs)
  for (let c of run.population) {
    if (!run.local) continue
    let at = c.bend.line.frame(0.48 * c.bend.line.length)
    const p = {
      x: bell.x + at.p[0],
      z: bell.z + at.p[1],
      mode: 'drive',
      heading: yaw(at.v),
      now,
      v: 3.8,
      trip: turns * 0.913,
    }
    let msg = engage(p)
    if (!p.cruise?.urban) {
      misses.push([run.id, c.dest.id, msg])
      continue
    }
    for (let j = 0; j < 7; j++) {
      let old = { ...p }
      Object.assign(p, roadTrip(p, dt))
      now += dt
      p.now = now
      steering = Math.max(steering, Math.abs(delta(p.heading - old.heading)))
      step = Math.max(step, dist([p.x, p.z], [old.x, old.z]))
    }
    p.cruise = null
    observe(p, now)
    turns++
  }
console.log({ turns, steering, step, failures: misses.length, example: misses.slice(0, 4) })
assert(turns > 1800 && misses.length === 0 && step < 0.091 && steering < 0.024)
