// The traffic wave recurs every 48 seconds. Exercise every crossing
// against all possible through vehicles, including those usually absent
// from the smaller districts. Verify the lanes directly against the
// ground survey at all four corners of a moving estate car.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, shift, C, mod } from '../src/land.js'
import { suburbs, quarter, ringDistance } from '../src/counties/form.js'
import {
  lanes,
  locate,
  position,
  here,
  ride,
  wheelsAt,
  wheelTrack,
  stopLine,
} from '../src/counties/circulation.js'
import { startAt, carAt } from '../src/traffic.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { traceMotorways } from '../src/parkway/corridors.js'
const { min, max, abs, hypot, ceil } = Math
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
const keys = new Set()
const full = process.argv.includes('--all')
const info = {
  districts: 0,
  quarters: 0,
  cars: 0,
  crossings: 0,
  supportConflicts: 0,
  footprintCorners: 0,
  following: 0,
  wrapTests: 0,
  throughPairs: 0,
  distance: 0,
}
const lows = {},
  peaks = {},
  problems = []
const low = (k, y) => {
  lows[k] = min(lows[k] ?? 1e9, y)
}
const high = (k, y) => {
  peaks[k] = max(peaks[k] ?? -1e9, y)
}
const problem = (...s) => {
  if (problems.length < 12) problems.push(s)
}
const directions = [-1, 1]
const dt = full ? 0.068 : 0.273
const end = full ? 4.137 : 3.48
const t0 = performance.now()

function body(plan, lane, d) {
  const sign = lane.dir,
    nominal = sign * -wheelTrack
  const q = quarter(plan.q, d.u, d.v)
  const mid = ringDistance(q, abs(d.u), abs(d.v))
  high('offset', abs(nominal - mid))
  low('surface', d.y)
  const u = d.fx,
    v = d.fz
  for (let s of directions)
    for (let t of directions) {
      const z = d.z + v * s * 2.328 - u * t * 1.019
      const x = d.x + u * s * 2.328 + v * t * 1.019
      const a = x - plan.x - shift(z),
        b = z - plan.z
      const which = quarter(plan.q, a, b)
      const r = ringDistance(which, abs(a), abs(b))
      low('line', -sign * r)
      low('kerb', 4.35 - abs(r))
      info.footprintCorners++
    }
  if (net.columns.near(d.x, d.z, d.y, 1.639)) {
    info.supportConflicts++
    problem('support', plan.i, plan.j, d.x, d.z, d.y)
  }
}
function motion(lane) {
  // At the end of each link the leader of a wave appears at the
  // next crossing at exactly its published crossing time.
  const { plan } = lane
  const p = {},
    f = {},
    g = {}
  const offset = startAt(plan.i, plan.j)
  const stopCount = lane.count
  for (let q of lane.links) {
    let dir = lane.dir
    info.quarters++
    const gate = q.gate
    const cross = lane.lead + q.begin
    const error = mod(cross - gate.phase + 24, 48) - 24
    assert(abs(error) < 1e-9)
    for (let j = 0; j < stopCount; j++) {
      const car = lane.cars[j]
      const order = q.row[j]
      const last = here(lane, car, cross + j * lane.spacing + q.seconds - 1e-6, f)
      const next = here(lane, car, cross + j * lane.spacing + q.seconds + 1e-6, g)
      high('join', hypot(f.x - g.x, f.z - g.z))
      high('tangent', hypot(f.fx - g.fx, f.fz - g.fz))
      high('mileage', abs(g.total - f.total))
      high('peak', order.peak)
      assert(order.peak > 5.68 && order.peak < 15.57)
      assert(order.brake > 35 && order.wait > 1.6)
      for (let t of [order.brake, order.arrive, order.open, order.open + (stopLine * 2) / 8.728]) {
        ride(q, j, t - 0.000003, f)
        ride(q, j, t + 0.000003, g)
        high('motion', abs(f.distance - g.distance))
        high('speed', abs(g.speed - f.speed))
      }
      ride(q, j, order.open - 0.073, p)
      assert(p.speed === 0 && p.brake)
      if (j === 0) assert(abs(p.distance - q.length + stopLine) < 1e-6)
      info.crossings++
      const t = cross + j * lane.spacing
      for (let s = -end; s < end; s += dt) {
        here(lane, car, t + s, p)
        if (abs(p.v) > 14.7 && abs(p.u) > 14.7) continue
        for (let dir of directions)
          for (let k = 0; k < 4; k++)
            for (let group = 0; group < 3; group++) {
              const through = carAt(gate.axis, plan.i, plan.j, k, dir, group, t + s, true, offset)
              const dx = through.x - p.x,
                dz = through.z - p.z
              if (abs(dx) > 63 || abs(dz) > 63) continue
              const distance = hypot(dx, dz)
              low('through', distance)
              if (distance < 6.4) problem('conflict', plan.i, plan.j, lane.dir, q.start, j, t + s, distance)
              info.throughPairs++
            }
      }
    }
  }
  const a = lane.length / ceil(lane.length / (full ? 0.493 : 2.391))
  for (let d = a * 0.274; d < lane.length; d += a) {
    position(lane, d, p)
    p.speed = 10
    wheelsAt(p)
    body(plan, lane, p)
    high('steering', abs(p.steer))
    if (full) {
      position(lane, d - 0.001, f)
      position(lane, d + 0.001, g)
      const dx = g.x - f.x,
        dz = g.z - f.z
      high('slope', abs(p.fx * dz - p.fz * dx) / 0.002)
      high('metric', abs(hypot(dx, dz) / 0.002 - 1))
    }
  }
  for (let j = 0; j < stopCount; j++) {
    const driver = lane.cars[j]
    const ahead = lane.cars[j === 0 ? stopCount - 1 : j - 1]
    for (let t = 0; t < lane.duration; t += dt * 1.186) {
      locate(lane, driver, t, p)
      locate(lane, ahead, t + (j ? 0 : 48), g)
      const gap = g.total - p.total
      low('gap', gap)
      if (gap < 7.13) problem('tail', plan.i, plan.j, lane.dir, driver.seat, gap, t)
      if (full) {
        lanePositionCheck(p, g)
      }
      assert(p.speed >= 0 && Number.isFinite(p.speed + p.total))
      info.following++
    }
  }
}
function lanePositionCheck(a, b) {
  a.section.driver(a.distance, a)
  b.section.driver(b.distance, b)
  low('clear', hypot(a.x - b.x, a.z - b.z))
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    const plan = suburbs(i, j)
    if (!plan) continue
    info.districts++
    const repeat = lanes(suburbs(i + 64, j))
    for (let [n, lane] of lanes(plan).entries()) {
      assert(lane.duration % 48 === 0)
      assert(lane.cars.length <= 120)
      info.cars += lane.cars.length
      info.distance += lane.length
      for (let k = 0; k < lane.cars.length; k++) {
        const car = lane.cars[k],
          other = repeat[n].cars[k]
        assert(!keys.has(car.key))
        keys.add(car.key)
        assert(car.key === other.key && car.style === other.style)
        const t = 17.926 * k + 3.913
        const a = here(lane, car, t)
        for (let b of [
          here(lane, car, t + lane.duration),
          here(lane, car, t - lane.duration * 6),
          here(repeat[n], other, t),
        ]) {
          const dx = b.x - a.x,
            dz = b.z - a.z
          high('wrap', hypot(dx > C * 0.5 ? dx - C : dx, dz, b.y - a.y))
          assert(abs(a.speed - b.speed) < 1e-6)
          info.wrapTests++
        }
      }
      motion(lane)
    }
  }
console.log(info, lows, peaks, { ms: performance.now() - t0, problems })
assert.equal(problems.length, 0)
assert(info.districts === 208 && info.quarters === 1664 && info.cars > 16000)
assert(lows.surface > 2.37 && lows.kerb > 0.31 && lows.line > 0.39 && lows.through > 8.5 && lows.gap > 7.67)
assert(peaks.join < 0.00007 && peaks.tangent < 0.0001 && peaks.motion < 0.00009 && peaks.speed < 0.00002)
assert(peaks.wrap < 0.0001 && peaks.offset < 0.00001)
if (full) assert(peaks.metric < 0.031 && peaks.slope < 0.0001)
