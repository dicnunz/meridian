// Continuous driving checks use the public people and arterial APIs
// independently from the two prediction paths used by the drivers.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, hash } from '../../../src/land.js'
import { survey } from '../../../src/ribbon/survey.js'
import { countryWalk, walker } from '../../../src/ribbon/outing.js'
import { streams, sideWalk, residentAt } from '../../../src/lanes/strollers.js'
import { foot } from '../../../src/roads/tiles.js'
import { wrapDelta } from '../../../src/roads/frame.js'
import { departure } from '../../../src/roads/pace.js'
import { beside } from '../../../src/roads/movements.js'
import { period } from '../../../src/roads/pulse.js'
import { blocks, rearAt } from '../../../src/lanes/blocks.js'
import { through, cycleAt } from '../../../src/lanes/timing.js'
import { release, schedule, departures } from '../../../src/lanes/schedule.js'
const { floor, ceil, abs, hypot, min, max, atan2, PI, sqrt } = Math
setHeightMap(surveyImage().rgba)
const d = survey(),
  { loops } = blocks(d)
const runs = Number(process.argv[2]) || 2
const step = Number(process.argv[3]) || 0.413
const walking = process.argv.includes('--walk')
const motorway = process.argv.includes('--shared')
const full = process.argv.includes('--all')
const strict = process.argv.includes('--strict')
const tally = {
  cars: 0,
  visits: 0,
  entries: 0,
  joins: 0,
  pulses: 0,
  clear: 10,
  marked: 0,
  stopped: 0,
  turning: 0,
  brake: 0,
  speed: 0,
  curve: 0,
  rpm: 0,
  wheel: 0,
  rate: 0,
  dv: 0,
  space: 1e6,
  walked: 0,
  crossed: 0,
  crossGap: 10,
  mixed: 0,
  convoy: 0,
  service: 0,
  window: 1e6,
  primary: 1e6,
  short: 0,
}
const risk = {},
  worst = {}
function note(key, ...data) {
  const report = (risk[key] ??= { n: 0, first: [] })
  report.n++
  if (report.n <= 4) report.first.push(data)
}
function below(key, v, ...data) {
  if (v < tally[key]) {
    tally[key] = v
    worst[key] = data
  }
}
function higher(key, v, ...data) {
  if (v > tally[key]) {
    tally[key] = v
    worst[key] = data
  }
}
function conflicts(c, e) {
  const { loop } = c.q
  const h = e.plan
  const l = c.q.route.lane
  const pos = {},
    p = {}
  function at(t) {
    if (t < h.duration) through(h, t, pos)
    else through(e.local, t - h.duration, pos)
    return rearAt(loop, cycleAt(loop, pos.s), p)
  }
  function zebra(begin, end) {
    const x = at(0.5 * (begin + end))
    const list = []
    sideWalk(x, 28, e.time + 0.5 * (begin + end), 1, null, (loop, actor) => {
      const s = streams(d, loop).find((s) => actor.actor >= s.seed && actor.actor < s.seed + s.n)
      list.push({ loop, s, actor, temp: {} })
    })
    countryWalk(x, 28, e.time + 0.5 * (begin + end), 1, null, (path, actor) => list.push({ path, actor }))
    for (let t = begin; t <= end; t += step) {
      const a = at(t)
      const time = e.time + t
      tally.walked++
      for (const u of list) {
        const person = u.s ? residentAt(u.loop, u.s, u.actor, time, u.temp) : walker(u.path, u.actor, time)
        const x = wrapDelta(person.x - a.x),
          z = person.z - a.z
        if (abs(x) > 9 || abs(z) > 9) continue
        const long = abs(x * a.fx + z * a.fz - 1.626) - 2.695
        const side = abs(x * a.fz - z * a.fx) - 1.061
        const gap = min(0, max(long, side)) + hypot(max(0, long), max(0, side))
        tally.crossed++
        if (u.path) tally.mixed++
        if (gap < tally.crossGap) below('crossGap', gap, loop.id, c.q.index, e.w, e.clear, t, u.actor.actor)
        if (gap < 0.418) note('pedestrian', loop.id, c.q.index, e.w, e.clear, t, u.actor.actor, gap)
      }
    }
  }
  if (walking) {
    zebra(0, 6.754)
    zebra(h.duration - 5.79, h.duration + 2.341)
  }
  if (motorway) {
    const p = {}
    for (let t = 0; t <= h.duration + 0.21; t += max(0.146, step)) {
      const a = at(t)
      const time = e.time + t
      const mid = foot(c.q.e, a.x + 1.458 * a.fx, a.z + 1.458 * a.fz)
      const u = beside(l, mid) - l.offset
      const entry = t < 1.2 || t > h.duration - 0.204
      for (let k = 0; k < 4; k++) {
        const first = ceil((time - l.to.time[k]) / period - l.waves)
        const last = floor((time - l.from.time[k]) / period)
        for (let w = first; w <= last; w++) {
          departure(l, k, time - w * period, time, p)
          const gap = abs(u - p.at)
          if (!entry && gap < tally.primary) below('primary', gap, loop.id, c.q.index, e.w, k, t)
          if (!entry && gap < 11.127) note('main', loop.id, c.q.index, e.w, k, t, gap, u, p.at)
          tally.service++
        }
      }
    }
  }
}
const seen = new Set()
function test(loop, roster, t) {
  const old = {},
    range = []
  const cars = roster.cars
  const dt = 0.0027
  departures(d, roster, t, (p) => {
    if (old[p.uid]) note('repeat', loop.id, p.uid, t)
    old[p.uid] = {
      m: p.mileage,
      s: p.speed,
      x: p.x,
      z: p.z,
      xr: p.x - p.fx * p.car.axle,
      zr: p.z - p.fz * p.car.axle,
      fx: p.fx,
      fz: p.fz,
      steer: p.steer,
    }
    if (!Number.isFinite(p.x + p.z + p.speed + p.acceleration + p.curve + p.mileage)) note('NaN', p.uid, t)
    if (p.speed < -0.0001) note('reverse', p.uid, t, p.speed)
    const corner = p.speed * p.speed * abs(p.curve)
    if (corner > tally.curve) higher('curve', corner, loop.id, p.uid, p.speed, p.curve, t)
    if (corner > 4.23) note('slide', loop.id, p.uid, t, corner, p.speed, p.curve)
    if (p.speed < 0.043) tally.stopped++
    if (p.brake) tally.brake++
    if (p.signal) tally.marked++
    if (p.turn) tally.turning++
    tally.speed = max(tally.speed, p.speed)
    tally.rate = max(tally.rate, abs(p.acceleration))
    tally.pulses++
    range.push(p.at)
  })
  if (range.length !== cars.length) note('invisible', loop.id, t, range.length, cars.length)
  if (range.length > 1) {
    range.sort((a, b) => a - b)
    for (let i = 0; i < range.length; i++) {
      const v = i ? range[i] - range[i - 1] : range[0] + loop.run - range.at(-1)
      if (v < tally.space) below('space', v, loop.id, t)
      if (v < 8.42) note('queue', loop.id, t, v)
      tally.convoy++
    }
  }
  departures(d, roster, t + dt, (p) => {
    const o = old[p.uid]
    if (!o) {
      note('lost', loop.id, p.uid, t)
      return
    }
    const speed = (p.mileage - o.m) / dt
    const dx = wrapDelta(p.x - p.fx * p.car.axle - o.xr),
      dz = p.z - p.fz * p.car.axle - o.zr
    const diff = abs(hypot(dx, dz) / dt - speed)
    const err = abs(speed - 0.5 * (p.speed + o.s))
    const steer = abs(p.steer - o.steer) / dt
    if (diff > tally.rpm) higher('rpm', diff, loop.id, p.uid, t)
    if (steer > tally.wheel) higher('wheel', steer, loop.id, p.uid, t)
    if (err > tally.dv) higher('dv', err, loop.id, p.uid, t)
    if (diff > 0.008 || err > 0.025 || steer > 5.1)
      note('odometer', loop.id, p.uid, t, p.mileage, o.m, diff, err, steer)
  })
  tally.visits++
}
for (const loop of loops) {
  const roster = schedule(d, loop)
  if (loop.short) tally.short++
  for (const car of roster.cars) {
    assert(!seen.has(car.uid))
    seen.add(car.uid)
    tally.cars++
  }
  const start = period * floor(hash(loop.id, 521, 772) * 9000)
  const length = period * runs
  if (full) for (let t = start; t < start + length; t += max(step, 0.123)) test(loop, roster, t)
  if (roster.orders) {
    for (const c of roster.orders) {
      tally.joins++
      for (let i = 0; i < runs; i++) {
        const w = floor(start / period) + i
        const e = release(d, c, w)
        test(loop, roster, e.time - 0.00054)
        test(loop, roster, e.time + e.plan.duration - 0.001)
        test(loop, roster, e.next - e.wait - 0.001)
        if (e.clear < tally.clear) below('clear', e.clear, loop.id, c.q.index, w)
        if (e.clear < 0.629) note('yield', loop.id, c.q.index, w, e.clear)
        const margin =
          c.margin -
          max(abs(e.time - e.centre), abs(e.time - e.centre + e.plan.duration - c.travel.duration))
        if (margin < tally.window) below('window', margin, loop.id, c.q.index, w)
        if (margin < 0.182) note('window', loop.id, c.q.index, w, margin)
        if (walking || motorway) conflicts(c, e)
        tally.entries++
      }
    }
  } else {
    const t = roster.travel.duration
    for (const car of roster.cars) {
      let s = start - car.phase
      for (let k = 0; k < 6; k++) s = start - car.phase - 0.753 * Math.sin(s * car.rate + car.change)
      test(loop, roster, s)
    }
  }
}
console.log({ runs, step, walking, motorway, full }, tally, worst)
console.log(JSON.stringify(risk))
if (strict) assert.equal(Object.keys(risk).length, 0)
