// Complete speed and timing census. At the seam the front bumper, yaw,
// odometer, speed, light state and identity must all hand over together.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, wrap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { service, period } from '../../../src/roads/pulse.js'
import { profiles, departure } from '../../../src/roads/pace.js'
import { trip, registration, inService } from '../../../src/roads/readout.js'
import { atLane } from '../../../src/roads/movements.js'
const { abs, min, max, hypot, round } = Math
setHeightMap(surveyImage().rgba)
const before = performance.now(),
  { lanes, loops, size } = service(streets()),
  made = performance.now()
const faults = {}
const strict = process.argv.includes('--strict')
function problem(type, l, value) {
  const q = (faults[type] ??= { count: 0, cases: [] })
  q.count++
  if (q.cases.length < 5) q.cases.push([l.key, value])
}
let active = 0,
  samples = 0,
  seams = 0,
  knots = 0,
  signals = 0
for (let i = 0; i < size * 4; i++) active += +inService(i)
const metrics = {
  position: 0,
  pace: 0,
  speedStep: 0,
  minimumRoom: 1e5,
  minimumGap: 1e5,
  peak: 0,
  adjust: 0,
  rolling: 0,
  deficit: -1e6,
  braking: 0,
  gas: 0,
}
function continuity(l, k, a, r, b, w) {
  const p = departure(l, k, a, a)
  const q = departure(r, k, b, a)
  const x = atLane(l, p.at),
    y = atLane(r, q.at)
  const roll = abs(trip(l, w, p.at) - trip(r, l === r ? w : w + l.waves, q.at))
  const step = hypot(wrap(x.x - y.x), x.z - y.z),
    speed = abs(p.speed - q.speed)
  metrics.position = max(metrics.position, step)
  metrics.speedStep = max(metrics.speedStep, speed)
  metrics.rolling = max(metrics.rolling, roll)
  if (step > 0.0014 || speed > 0.017 || roll > 0.0015) problem('jump', l, [k, a, b, step, speed, roll])
}
const gap = 0.000002
const point = {},
  next = {}
for (let l of lanes) {
  const e = period * l.waves
  const spread = profiles(l)
  for (let k = 0; k < 4; k++) {
    const w = round(-0.023 * l.key)
    const exit = l.to.time[k]
    assert.equal(registration(l, w, k), registration(l.next, w + l.waves, k))
    continuity(l, k, e + exit, l.next, exit, w)
    seams++
    if (l.locked) {
      const t = l.from.origin[k] + 72
      continuity(l, k, t - gap, l, t + gap, w)
    } else {
      for (const t of [l.depart.times[k], e + l.arrive.times[k]]) continuity(l, k, t - gap, l, t + gap, w)
      const { step, n, speed, time, deficit, adjust } = spread[k]
      metrics.adjust = max(metrics.adjust, abs(1 - adjust))
      metrics.deficit = max(metrics.deficit, deficit)
      const other = spread[(k + 1) % 4]
      for (let i = 0; i <= n; i++) {
        const head = l.depart.times[(k + 1) % 4] - l.depart.times[k] + (k === 3 ? period : 0)
        const delta = (head + other.time[i] / other.adjust - time[i] / adjust) * speed[i]
        metrics.minimumRoom = min(metrics.minimumRoom, delta)
        if (delta < 6.7) problem('tight', l, delta)
        metrics.peak = max(metrics.peak, speed[i])
        if (i) {
          const a = (speed[i] * speed[i] - speed[i - 1] * speed[i - 1]) / (2 * step)
          metrics.braking = max(metrics.braking, -a)
          metrics.gas = max(metrics.gas, a)
          if (a > 2.36 || a < -3.04) problem('force', l, a)
        }
        knots++
      }
    }
    const t0 = l.from.time[k],
      t1 = e + exit
    if (l.from.signal) signals++
    for (let t = t0 + 0.024; t < t1 - 0.011; t += 1.271) {
      departure(l, k, t, t, point)
      departure(l, k, t + 0.002, t + 0.002, next)
      const distance = next.at - point.at
      const v = distance / 0.002,
        ev = abs(v - (point.speed + next.speed) * 0.5)
      metrics.pace = max(metrics.pace, ev)
      if (ev > 0.0049 || v < -0.001 || v > 23.8 || !Number.isFinite(v))
        problem('pace', l, [t, ev, v, point.at, point.speed])
      const k1 = (k + 1) % 4
      const time = t - (k === 3 ? period : 0)
      if (time >= l.from.time[k1]) {
        departure(l, k1, time, t, next)
        const gap = point.at - next.at
        metrics.minimumGap = min(metrics.minimumGap, gap)
        if (gap < 6.6) problem('close', l, gap)
      }
      samples++
    }
  }
}
console.log({
  made: round(made - before),
  run: round(performance.now() - made),
  active,
  loops: loops.length,
  knots,
  seams,
  signals,
  samples,
  metrics,
})
console.log(JSON.stringify(faults))
if (strict) {
  assert(!Object.keys(faults).length)
  assert(metrics.adjust < 0.00001)
}
