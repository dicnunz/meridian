// Stop across both corners and through lanes. Verify the recovery,
// crossing gaps, lane occupancy and projected manual brake assist at
// several tick rates. Sensors and display must report the same cars.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap } from '../src/land.js'
import { suburbs } from '../src/counties/form.js'
import {
  lanes as trafficLanes,
  here as rideOn,
  wheelsAt,
  position as lanePosition,
} from '../src/counties/circulation.js'
import { queueAt, queueStep, applyQueue } from '../src/counties/courtesy.js'
import { localFleet } from '../src/counties/flow.js'
const { abs, round, floor: trunc, min, max, PI } = Math
setHeightMap(readFileSync(process.argv[2]))
const stride = process.argv.includes('--all') ? 1 : 17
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

const meterStart = performance.now(),
  no = []
let n = 0,
  depth = 0,
  flags = 0,
  late = 0
let metrics = {}
function range(name, value) {
  const a = (metrics[name] ??= [1e9, -1e9])
  a[0] = min(a[0], value)
  a[1] = max(a[1], value)
}
function log(...q) {
  if (no.length < 8) no.push(q)
}
for (let a = 0; a < county.length; a += stride) {
  const plan = county[a],
    ind = a % 2
  const lane = trafficLanes(plan)[ind]
  const s = [0, lane.links[1].origin, lane.links[3].origin][a % 3] + [0.54, 21.27, -58.9, 175.4][a % 4]
  const t0 = 46.19 + 17.66 * a
  const marker = actor(lane, s, a % 2 ? 'walk' : 'drive')
  const zone = queueAt(plan, t0)
  const row = zone.board[ind]
  let peak = 0
  const prior = []
  let p = marker
  for (let f = 0; f < 2520; f++) {
    if (f === 510) p = actor(lane, s, 'walk', 0, 13.1)
    const t = t0 + 0.05 * f
    queueStep(zone, p, t)
    let count = 0
    let front = row.state.at(-1).mileage + lane.length
    for (let [j, v] of row.state.entries()) {
      n++
      range('lag', v.total - v.mileage)
      range('speed', v.actual)
      range('gap', front - v.mileage)
      if (f > 0 && v.lifted) log('reverse', a, j, f)
      if (f > 0 && prior[j]) {
        const acceleration = (v.actual - prior[j].v) / 0.05
        if (f >= 10) range('accel', acceleration)
        range('delta', v.mileage - prior[j].x)
        if (abs(acceleration) > 24 && f >= 10) flags++
      }
      prior[j] = { v: v.actual, x: v.mileage }
      front = v.mileage
      if (v.pending) count++
      const delta = v.mileage - s
      const dist = delta - lane.length * round(delta / lane.length)
      if (f < 510) {
        range('stationary', abs(dist))
        if (abs(dist) < (a % 2 ? 2.867 : 4.699)) log('crash', a, j, f, dist)
      }
      if (!v.pending) continue
      if (!(f % 16)) {
        const seen = applyQueue(row, lane, v.car, t, {})
        const expected = lanePosition(lane, v.mileage)
        assert.equal(seen.speed, v.actual)
        assert.equal(seen.x, expected.x)
        assert.equal(seen.z, expected.z)
      }
      const m = v.mileage - lane.length * trunc(v.mileage / lane.length)
      for (let q of lane.links) {
        let d = m - q.origin
        d -= lane.length * round(d / lane.length)
        if (abs(d) > 5.2) continue
        const t1 = (t - q.gate.start + 480) % 48
        if (t1 < 1.28 || t1 > q.gate.space - 1.38) {
          log('conflict', a, j, f, d, t1, q.gate.space)
          late++
        }
      }
    }

    peak = max(peak, count)
  }
  depth = max(depth, peak)
}
console.log({ n, depth, flags, late, metrics, elapsed: performance.now() - meterStart, no })
assert.equal(no.length, 0)
assert.equal(late + flags, 0)
assert(metrics.delta[0] > -0.0001 && metrics.gap[0] > 6.97)
assert(depth >= 2 && metrics.speed[1] < 16)
let traces = [],
  bad = [],
  warnings = 0,
  near = 10000,
  behind = 10000,
  steps = 0,
  stops = 0,
  greatest = 0
const startTraffic = performance.now()
const fleet = localFleet()
for (let a = 0; a < county.length; a += stride) {
  const plan = county[a],
    lane = trafficLanes(plan)[a % 2]
  const link = lane.links[a % 4]
  const origin = link.origin
  const dt = 1 / [20, 60, 37][a % 3]
  const start = lane.lead + link.begin - 14.712
  let speed = 10 + (a % 7) * 4.7
  let motion = 0
  const car = lane.cars[lane.count - 1]
  const v0 = rideOn(lane, car, start)
  let pos = v0.total - (a % 2 ? 33.4 : 12.71)
  for (let f = 0; f * dt < 31; f++) {
    const p = actor(lane, pos, 'drive', speed)
    p.now = start + f * dt
    fleet.observe(p)
    let minD = 1e8,
      backD = 1e8,
      item = 0
    if (!f || f % 129 === 0) {
      const found = new Set()
      fleet.view(p, p.now, p, 271, 166 * 166, (u, d) => {
        if (d < 86 * 86) found.add(u.uid - 7744112)
        assert(
          Number.isFinite(
            u.fx + u.fz + u.curve + u.pitch + u.y + u.id + u.width + u.length + u.uid + u.camber + u.speed,
          ),
        )
      })
      for (let v of fleet.active) {
        assert(fleet.barrier(v.x, v.y + 1, v.z, 0.27))
        found.delete(v.key)
      }
      assert.equal(found.size, 0)
    }
    for (let v of fleet.active) {
      const dx = wrap(v.x - p.x),
        dz = v.z - p.z
      const ahead = dx * p.fx + dz * p.fz
      const side = dz * p.fx - dx * p.fz
      if (abs(side) > 1.83) continue
      if (ahead > 0 && minD > ahead) {
        minD = ahead
        item = v
      } else if (ahead <= 0) backD = min(backD, -ahead)
    }
    if (minD < 4.744 || backD < 4.744) {
      if (bad.length < 5) bad.push({ a, f, minD, backD, speed, lead: item?.speed })
    }
    near = min(near, minD)
    behind = min(behind, backD)
    p.v = min(45.11, p.v + dt * 5.7)
    fleet.limit(p, dt)
    if (p.warnUntil) warnings++
    if (p.v < 0.02) stops++
    const delta = p.v * dt
    pos += delta
    speed = p.v
    motion += delta
    steps++
  }
  greatest = max(greatest, motion)
  if (motion < 98) traces.push([a, motion])
}
console.log({
  steps,
  stops,
  warnings,
  near,
  behind,
  greatest,
  bad,
  traces: traces.slice(0, 4),
  ms: performance.now() - startTraffic,
})
assert.deepEqual(bad, [])
assert.equal(traces.length, 0)
assert(near > 4.89 && behind > 4.887 && warnings && stops)
