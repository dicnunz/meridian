// Stop across both corners and through lanes. Verify the recovery,
// crossing gaps, lane occupancy and projected manual brake assist at
// several tick rates. Sensors and display must report the same cars.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap, mod } from '../src/land.js'
import { suburbs, streetEdge } from '../src/counties/form.js'
import { lanes as trafficLanes, wheelsAt, position as lanePosition } from '../src/counties/circulation.js'
import { joinLocal, engageLocal, roundTrip } from '../src/counties/rounds.js'
import { localFleet } from '../src/counties/flow.js'
const { abs, round, min, max, PI } = Math
setHeightMap(readFileSync(process.argv[2]))
const all = process.argv.includes('--all'),
  stride = all ? 1 : 19
const county = []
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    const plan = suburbs(i, j)
    if (plan) county.push(plan)
  }
function actor(lane, d, mode = 'walk', speed = 0, x = 0) {
  const g = lanePosition(lane, d, { speed }, x)
  wheelsAt(g)
  return {
    ...g,
    y: g.y + 1.72,
    v: speed,
    mode,
    heading: PI - g.angle,
    yaw: PI - g.angle,
    vx: g.fx * speed,
    vz: g.fz * speed,
  }
}

import { carAt, startAt } from '../src/traffic.js'
const { hypot } = Math
const stats = { joins: 0, turns: 0, frames: 0, distance: 0, held: 0, wraps: 0, cross: 0, runs: 0 }
const minimum = {},
  maximum = {},
  problems = []
const low = (k, v) => (minimum[k] = min(minimum[k] ?? 1e8, v))
const high = (k, v) => (maximum[k] = max(maximum[k] ?? -1e8, v))
const issue = (...m) => {
  if (problems.length < 16) {
    console.log(m)
    problems.push(m)
  }
}
const started = performance.now()
const fleet = localFleet()
function journey(a, n, start, seconds) {
  const plan = county[a],
    lane = trafficLanes(plan)[n]
  const px = actor(lane, start, 'walk', 0, n ? -3.317 : 3.268)
  const t0 = 24.3593 + 17.89 * a + 11.283 * n
  px.now = t0
  px.x = wrap(px.x)
  fleet.reset()
  if (!joinLocal(px, fleet)) {
    issue('join', a, n, start)
    return
  }
  high('jump', hypot(wrap(px.x - lane.plan.x), px.z - lane.plan.z))
  px.mode = 'drive'
  const text = engageLocal(px, fleet)
  const c = px.cruise?.local
  if (!c) {
    issue('cruise', a, n, start, text)
    return
  }
  if (c.lane.dir !== lane.dir) issue('direction', a, n, start, text)
  const tm = startAt(plan.i, plan.j)
  const dt = 1 / [24, 30, 20, 36][a % 4]
  const boost = (a + n) % 2 === 0
  let time = 0,
    stop = 0
  for (let f = 0; f * dt < seconds; f++) {
    const prior = px.v
    px.now += dt
    fleet.observe(px)
    const m = roundTrip(px, dt, boost, fleet)
    const run = hypot(wrap(m.x - px.x), m.z - px.z)
    if (!(f % 13)) assert(streetEdge(m.x, m.z) < -2.1)
    if (abs(wrap(m.x) - px.x) > lane.length) stats.wraps++
    const turn = abs(Math.atan2(Math.sin(m.heading - px.heading), Math.cos(m.heading - px.heading)))
    high('change', turn / dt)
    high('vertical', abs(m.y + 1.6 - px.y) / dt)
    high('speed', px.v)
    high('error', abs(run - px.v * dt) / dt)
    high('gain', (px.v - prior) / dt)
    low('brake', (px.v - prior) / dt)
    low('gap', c.info.front - run)
    low('tail', c.info.back)
    if (Math.min(c.info.back, c.info.front - run) < 5.08) {
      issue('bumper', a, n, f, c.info.front - run, c.info.back)
      break
    }
    if (!Number.isFinite(px.v + m.x + m.z)) throw Error('Nonfinite')
    if (px.v < 0.4) {
      stop += dt
      stats.held++
      high('hold', stop)
    } else stop = 0
    if (stop > 54) {
      issue('long wait', a, n, f, c.info, c.s, px.v)
      break
    }
    for (let q of lane.links) {
      const ds = c.s - q.origin
      const dx = ds - lane.length * round(ds / lane.length)
      if (abs(dx) > 13.35) continue
      const phase = mod(px.now - q.gate.start, 48)
      if (abs(dx) < 4.83) {
        low('margin', min(phase, q.gate.space - phase))
        if (phase < 0.917 || phase > q.gate.space - 0.917)
          issue('conflict', a, n, f, phase, q.gate.space, px.v, dx)
      }
      if (f % 4) continue
      for (let dir of [-1, 1])
        for (let k = 0; k < 4; k++)
          for (let g = 0; g < 3; g++) {
            const b = carAt(q.gate.axis, plan.i, plan.j, k, dir, g, px.now, true, tm)
            const d = hypot(wrap(m.x - b.x), m.z - b.z)
            low('cross', d)
            if (d < 5.21) issue('side', a, n, f, k, dir, g, d)
            stats.cross++
          }
    }
    px.x = wrap(m.x)
    px.y = m.y + 1.6
    px.z = m.z
    px.heading = m.heading
    stats.distance += run
    stats.frames++
    time += dt
    if (c.travel > lane.length + 3.4) {
      stats.runs++
      break
    }
  }
  stats.turns += c.turns
  if (seconds > 450 && c.travel < lane.length) issue('lap', a, n, c.travel, lane.length, time)
  high('time', time)
}
for (let a = 0; a < county.length; a += stride) {
  for (let n = 0; n < 2; n++) {
    const lane = trafficLanes(county[a])[n]
    const dt = all ? 21.341 : 72.37
    for (let s = 0; s < lane.length; s += dt) {
      const origin = actor(lane, s, 'walk', 0, (3.77 + (a % 7)) * (n ? -1 : 1))
      const p = { ...origin, now: 1.831 * s + a * 0.231 }
      p.x = wrap(p.x)
      assert(joinLocal(p, fleet), 'Cannot join ' + [a, n, s])
      assert(streetEdge(p.x, p.z) < -2.1)
      high('parking', hypot(wrap(p.x - origin.x), p.z - origin.z))
      stats.joins++
    }
    const t = lane.links[(a + n) % 4].origin
    if (!n && a % (all ? 9 : 57) === 0) journey(a, n, t - 64.419, 791)
    else journey(a, n, t - (93.138 + ((a * 17 + n * 3) % 111)), all ? 72 : 49)
  }
  if (a % 36 === 0) console.log({ a, stats, ms: performance.now() - started })
}
console.log({ stats, minimum, maximum, problems, ms: performance.now() - started })
assert.deepEqual(problems, [])
assert(stats.turns > 15 && stats.runs >= 1 && stats.held > 0)
assert(maximum.error < 0.111 && maximum.change < 0.5)
assert(minimum.cross > 5.51)
