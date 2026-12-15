// Slow one of the cars to a dead stop and let the whole service
// settle. Probe the regional road in both directions, every tick.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, Z } from '../src/land.js'
import { schedule, modulo, fleet, headway, circuit, tramAt } from '../src/borough/line.js'
import { crossings, railWindow } from '../src/borough/arterial.js'
import { serviceClock } from '../src/borough/timing.js'
import { runningTime, serviceEvent, relativePass } from '../src/borough/lakeside/intervals.js'
import { restoreRide, syncRide, drivingTurn } from '../src/borough/lakeside/passage.js'

setHeightMap(readFileSync(process.argv[2]))
const { min, max, abs, round } = Math,
  rate = Z / 144
let long = 0,
  peak = 0,
  low = 1e3,
  worst = 0,
  closest = 1e3,
  follow = 1e3,
  phase = 1e3,
  stops = 0,
  moving = 0,
  dist = 0,
  slots = 0
let bad = [],
  checks = 0,
  roads = 0,
  clockError = 0,
  largest = 0,
  docked = 0,
  advances = 0
const p = { now: 0 }
function pause(id, t, dt, how, longHold) {
  restoreRide(p, { id, time: t, x: 0, z: 2 })
  drivingTurn(p)
  const q = p.streetcar,
    n = Math.ceil(194 / dt)
  const before = p.now
  let snapshot
  const stream = crossings().map((c, i) => ({
    c,
    items: Array.from({ length: 29 }, (_, j) => ({
      id: j,
      origin: j * 1.071 + 0.223 * i,
      direction: 1 - 2 * (j % 2),
      speed: null,
      last: null,
    })),
  }))
  for (let j = 0; j < n; j++) {
    const time = p.now - before
    const free = time > longHold
    if (time > longHold + 4 && q.training?.active) drivingTurn(p)
    p.now += dt
    syncRide(p, dt, free ? 1 : how, 0, false)
    const now = serviceClock(p.now)
    const list = []
    for (let k = 0; k < fleet; k++) {
      const e = serviceEvent(now, k)
      const early = runningTime(now, k) - now
      long = max(long, early)
      assert(early > -0.0001 && early < headway - 18)
      if (k === id) assert(early < 1e-8)
      if (j === n - 1) assert(early < 0.0001)
      const prior = snapshot?.[k]
      if (prior) {
        const motion = modulo(e.s - prior.s + 1e-4, circuit) - 1e-4
        if (q.event.velocity < 0.01 && k !== id) {
          if (motion > 0.021) moving++
          else stops++
        }
        const advance = modulo(e.t - prior.t + 1e-6, schedule.period) - 1e-6
        if (advance > dt + 0.005 || advance < -0.00001 || motion > dt * 13.801 + 0.001) {
          advances++
          if (bad.length < 5) bad.push({ t, id, j, k, d: motion, advance, now, early })
        }
        largest = max(largest, motion / dt)
      }
      if (e.door > 0.01) {
        const event = tramAt(now, k)
        assert(abs(event.door - e.door) < 0.000001)
        docked++
      }
      list.push(e)
      checks++
    }
    snapshot = list
    for (let k = 0; k < fleet; k++) {
      const a = list[k],
        b = list[(k + 1) % fleet]
      const gap = modulo(a.s - b.s, circuit)
      closest = min(closest, gap)
      phase = min(phase, modulo(a.t - b.t, schedule.period))
    }
    for (let { c, items } of stream) {
      let rail = 1e9
      for (let e of list) {
        const x = modulo(e.t - c.pass + schedule.period * 0.5, schedule.period) - schedule.period * 0.5
        if (abs(x) < abs(rail)) rail = x
      }
      const local = relativePass(now, c.pass)
      if (abs(rail) < 10) clockError = max(clockError, abs(local - rail))
      for (let ob of items) {
        const src = modulo(time - ob.origin + 14, items.length * 1.071) - 14
        const line = src * rate
        const z = c.z + line * ob.direction
        const w = railWindow(z, ob.direction, p.now)
        const pos = line + (w?.distance || 0)
        const v = w?.speed ?? rate
        if (abs(pos) < 1.2 && abs(rail) < 5) slots++
        if (ob.last != null && abs(line) < 115 && abs(ob.last) < 116) {
          const change = (pos - ob.last) / dt
          if (pos >= 0 && ob.last <= 0) follow = min(follow, abs(rail))
          low = min(low, change)
          peak = max(peak, change)
          const error = abs(change - 0.5 * (ob.speed + v))
          worst = max(worst, error)
          if (error > 0.25) {
            dist++
            if (bad.length < 5) bad.push({ t, j, id, ob, line, pos, rail, time, now, change, v })
          }
        }
        ob.last = pos
        ob.speed = v
        roads++
      }
    }
  }
}
let focus = Number(process.argv[3] || 46)
for (let j = 0; j < focus; j++) {
  const time =
    j < 8
      ? schedule.legs[j].leave + 0.639
      : j < 10
        ? crossings()[j - 8].pass + 2.597
        : modulo(1.614 + j * 81.431, schedule.period)
  pause(
    j % fleet,
    time,
    1 / (19 + 5 * (j % 6)),
    j < 10 ? -1 : -(0.28 + (0.72 * (j % 4)) / 3),
    43.841 + (44 * (j % 5)) / 4,
  )
}
console.log({
  checks,
  roads,
  worst,
  peak,
  low,
  follow,
  slots,
  closest,
  phase,
  long,
  moving,
  stops,
  dist,
  advances,
  largest,
  docked,
  clockError,
  bad,
})
assert(clockError < 0.00001)
assert(advances === 0)
assert(worst < 0.12 && peak < 18 && low > 2)
assert(closest > 38 && phase > 20 && follow > 2)
assert(moving > 0 && docked > 0)
