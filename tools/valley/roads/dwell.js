// Stand in the lane, park across a live movement, then clear the
// road. Exercise interactions with both services and the resulting
// queue in the same order as the walk and drive update loops.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, hash, ground, wrap } from '../../../src/land.js'
import { survey } from '../../../src/ribbon/survey.js'
import { blocks, rearAt } from '../../../src/lanes/blocks.js'
import { cycleAt } from '../../../src/lanes/timing.js'
import { branchFleet as f } from '../../../src/lanes/fleet.js'
import { schedule, departures } from '../../../src/lanes/schedule.js'
import { countyRoads as towns } from '../../../src/motors/district.js'
import { countryWalk } from '../../../src/ribbon/outing.js'
import { sideWalk } from '../../../src/lanes/strollers.js'
import { vehicle, overlap } from '../../../src/motors/impacts.js'
const { floor, ceil, round, min, max, abs, atan2, hypot, sin, cos } = Math
setHeightMap(surveyImage().rgba)
const d = survey(),
  { loops } = blocks(d)
const count = +process.argv[2] || 16
const rate = +process.argv[3] || 30
const hold = +process.argv[4] || 12
const walks = process.argv.includes('--foot')
const fine = process.argv.includes('--long')
const start = +process.env.DWELL_START || 0
const strict = process.argv.includes('--strict')
const tally = {
  cases: 0,
  joins: 0,
  ticks: 0,
  observed: 0,
  stops: 0,
  moved: 0,
  foot: 0,
  delayed: 0,
  retained: 0,
  latest: 0,
  longest: 0,
  side: 100,
  vibration: 0,
  accel: 0,
  braking: 0,
  closest: 91,
  hulls: 0,
  inlet: 0,
  pairs: 0,
  worker: 0,
  stream: 0,
}
const details = process.argv.includes('--detail')
const trace = +(process.env.TRACE || 0)
const range = (process.env.SPAN || '0,6000').split(',').map(Number)
const printed = new Set()
const compact = (a) =>
  [
    a.uid,
    a.x,
    a.z,
    a.speed,
    a.lag,
    a.at,
    a.gap,
    a.lead ?? a.follow,
    a.leg?.main || false,
    a.leg?.turnAt - a.at,
    a.at - a.leg?.mark,
    a.leg?.until - a.at,
    a.station,
    a.shared?.key,
    a.route?.key,
    !!a.grant,
    !!a.leader,
    a.fx,
    a.fz,
    a.offset ?? 0,
    a.passing,
    a.subject?.at,
    a.subject?.right,
    a.choice,
    a.followRoom,
    a.grant?.plan.duration,
  ]
    .map((x) => (typeof x === 'number' && x < 1e7 && isFinite(x) ? +x.toFixed(3) : x))
    .join(',')
const bad = {},
  worst = {}
function issue(k, ...info) {
  const entry = (bad[k] ??= { n: 0, examples: [] })
  if (entry.n++ < 5) entry.examples.push(info)
}
function high(k, value, ...where) {
  if (tally[k] < value) {
    tally[k] = value
    worst[k] = where
  }
}
const pool = []
for (let it = start; it < count + start; it++) {
  const loop = loops[floor(hash(it, 451, 84) * loops.length)]
  const clock = 357 * hash(it, 24, 71)
  const roster = schedule(d, loop)
  let car = null
  departures(d, roster, clock, (a) => {
    if (!car || car.speed < a.speed) car = { ...a }
  })
  const distance = 29.471 + car.speed * car.speed * 0.143
  const p = rearAt(loop, cycleAt(loop, car.at + distance))
  const driving = it % 2 === 1
  p.model = it % 8
  p.heading = p.yaw = atan2(p.fx, -p.fz)
  p.mode = driving ? 'drive' : 'walk'
  p.v = p.vx = p.vz = 0
  p.x = wrap(p.x)
  p.y = ground(p.x, p.z) + 1.53
  const pos = { x: p.x, z: p.z }
  const hero = vehicle({}, p.model, p.x, p.z, p.heading, 0)
  let stopped = false,
    arrive = false
  const until = max(hold, distance / max(car.speed, 3) + 8)
  tally.cases++
  if (loop.main) tally.joins++
  f.reset()
  towns.clear()
  const previous = new Map()

  let last = null
  for (let step = 0; step <= rate * (until + (fine ? 104 : 32)); step++) {
    const elapsed = step / rate
    p.now = clock + elapsed
    if (step === ceil(until * rate)) {
      p.x = wrap(pos.x - p.fz * 8.52)
      p.z = pos.z + p.fx * 8.52
      p.y = ground(p.x, p.z) + 1.53
      p.mode = 'walk'
    }
    const cold = performance.now()
    f.observe(p)
    towns.sample(p)
    const sample = performance.now()
    if (step) tally.worker += sample - cold
    tally.ticks++
    if (step % 47 === 0) {
      const set = new Set()
      f.view(p, p.now, p, 381, (u, r) => {
        if (set.has(u.uid)) issue('repeat', it, u.uid)
        set.add(u.uid)
        if (!Number.isFinite(u.speed + u.pitch + u.camber)) issue('invalid', it, u.uid)
      })
      for (const a of f.active) if (!set.has(a.uid)) issue('stream', it, step, a.uid)
      tally.stream += set.size
    }
    if (p.mode === 'walk' && f.barrier(p.x, p.y, p.z, 0.292)) issue('foot', it, step, loop.id)
    let n = 0
    for (const a of f.active) {
      if (a.grant) tally.inlet++
      if (walks && a.lag > 0.003 && step % max(1, round(rate * 0.14)) === 0) {
        const check = (route, actor, pos, speed, ds) => {
          tally.foot++
          const x = wrap(pos.x - a.x),
            z = pos.z - a.z
          const end = abs(x * a.fx + z * a.fz) - a.length * 0.5,
            side = abs(x * a.fz - z * a.fx) - a.width * 0.5
          const clear = hypot(max(0, end), max(0, side)) + min(0, max(end, side))
          tally.side = min(tally.side, clear)
          if (details && clear < 0.315 && !printed.has(actor.actor + ':' + a.uid)) {
            printed.add(actor.actor + ':' + a.uid)
            console.log(
              'crosswalk',
              it,
              step,
              compact(a),
              [actor.actor, +pos.x.toFixed(3), +pos.z.toFixed(3), !!pos.leg?.cross, !!pos.turn],
              'player',
              p.x,
              p.z,
              'clock',
              p.now,
            )
          }
          if (clear < 0.315) issue('zebra', it, step, a.uid, actor.actor, a.speed, a.lag, clear)
        }
        countryWalk(a, 5.15, p.now, 1, null, check)
        sideWalk(a, 5.15, p.now, 1, null, check)
      }
      if (a.uid === trace && step >= range[0] && step <= range[1])
        console.log(
          'trace',
          step,
          compact(a),
          [...towns.cars.values()]
            .filter((b) => hypot(wrap(b.x - a.x), b.z - a.z) < 45)
            .map(compact)
            .join('/'),
        )
      const old = previous.get(a.uid)
      if (old && old.step === step - 1) {
        const v = rate * (a.mileage - old.u)
        const diff = abs(v - (a.speed + old.v) * 0.5)
        const rateChange = (a.speed - old.v) * rate
        high('vibration', diff, it, a.uid, step, a.lag)
        high('braking', -rateChange, it, a.uid, step, a.lag)
        high('accel', rateChange, it, a.uid, step, a.lag)
        if (rateChange < -9.3 || rateChange > 4.27 || diff > 0.111 || v < -0.0001)
          issue('motion', it, a.uid, step, diff, rateChange, v, old.v, a.speed, a.lag)
      }
      previous.set(a.uid, { step, u: a.mileage, v: a.speed })
      if (a.lag > 0.001) tally.delayed++
      high('longest', a.lag, it, a.uid, step)
      tally.observed++
      const rect = vehicle(
        (pool[n] ??= {}),
        a.variant,
        p.x + wrap(a.x - p.x),
        a.z,
        atan2(a.fx, -a.fz),
        a.speed,
      )
      rect.uid = a.uid
      n++
      const dist = hypot(wrap(a.x - pos.x), a.z - pos.z)
      if (elapsed < until) {
        if (driving && overlap(rect, hero, {})) issue('park', it, step, a.uid, dist, loop.id)
        if (a.uid === car.uid) {
          if (dist < tally.closest) tally.closest = dist
          if (dist < 12 && a.speed < 0.43) stopped = true
        }
      } else if (a.uid === car.uid) {
        if (dist < 4 && a.speed > 1) arrive = true
        last = a.lag
      }
    }
    const m = n
    for (const a of towns.cars.values()) {
      const rect = vehicle(
        (pool[n] ??= {}),
        a.model,
        p.x + wrap(a.x - p.x),
        a.z,
        atan2(a.fx, -a.fz),
        a.speed,
      )
      rect.uid = a.uid
      n++
    }
    tally.hulls += n
    for (let i = 0; i < m; i++)
      for (let j = i + 1; j < n; j++) {
        const u = pool[i],
          v = pool[j]
        if (abs(u.x - v.x) > 6.1 || abs(u.z - v.z) > 6.1) continue
        tally.pairs++
        if (details && j >= m && overlap(u, v, {}) && !printed.has(u.uid + ':' + v.uid)) {
          printed.add(u.uid + ':' + v.uid)
          console.log(
            'overlap',
            it,
            step,
            compact(f.active[i]),
            compact([...towns.cars.values()][j - m]),
            'player',
            p.x,
            p.z,
            'clock',
            p.now,
          )
        }
        if (overlap(u, v, {})) issue(j < m ? 'pair' : 'mixed', it, step, u.uid, v.uid)
      }
  }
  if (stopped) tally.stops++
  if (arrive) tally.moved++
  if (stopped && !arrive) issue('release', it, loop.id, car.uid, car.speed, last)
  tally.latest = max(tally.latest, last || 0)
  if (last > 0.05) tally.retained++
}
console.log({ count, rate, hold }, tally, worst)
console.log(JSON.stringify(bad))
if (strict) assert.equal(Object.keys(bad).length, 0)
