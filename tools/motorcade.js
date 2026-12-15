import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, wrap } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { pose, bearing, available } from '../src/parkway/tape.js'
import { angleDelta, motoring } from '../src/parkway/surface.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
setHeightMap(readFileSync(process.argv[2]))
const { round, cos, sin, max, min, hypot, abs } = Math
const net = motorSurvey(traceMotorways())
rightOfWay(net)
import { between, roam, speedOn } from '../src/parkway/itinerary.js'
import { settleInto, placeCar, highwayDrive } from '../src/parkway/pilot.js'
const { lanes, interchanges } = net
import { coachBoard } from '../src/parkway/windowSeat.js'
const byCoach = process.argv.includes('--coach')

import { roadUsers } from '../src/parkway/sharing.js'
const fleet = roadUsers(net)
function separation(p, b, dx = wrap(b.x - p.x), dz = b.z - p.z) {
  const dot = abs(p.fx * b.fx + p.fz * b.fz)
  const cross = abs(p.fx * b.fz - p.fz * b.fx)
  return max(
    abs(dx * p.fx + dz * p.fz) - (p.length + b.length * dot + b.width * cross) * 0.5,
    abs(dz * p.fx - dx * p.fz) - (p.width + b.length * cross + b.width * dot) * 0.5,
    abs(dx * b.fx + dz * b.fz) - (b.length + p.length * dot + p.width * cross) * 0.5,
    abs(dz * b.fx - dx * b.fz) - (b.width + p.width * dot + p.length * cross) * 0.5,
  )
}
const info = (q) => [
  q.uid,
  q.line?.kind,
  q.variant,
  q.r?.id,
  q.s?.toFixed(2),
  q.v?.toFixed(1),
  q.speed?.toFixed(2),
]

let record = new Map(),
  largest = 0,
  bad = 0,
  peakTurn = 0,
  whom,
  swivel,
  big = 0,
  userInfo
let last
function meter(p, t, dt) {
  const { near, q } = fleet.local
  const next = new Map()
  for (let a of near) {
    const u = a.car
    const old = record.get(u.uid)
    next.set(u.uid, { x: u.x, y: u.y, z: u.z, v: u.speed, fx: u.fx, fz: u.fz, offset: a.offset })
    if (last == null || !old || t - last > dt * 1.3 || abs(a.gap) > 70) continue
    const rate = hypot(wrap(u.x - old.x), u.y - old.y, u.z - old.z) / dt
    const rel = abs(rate - (u.speed + old.v) * 0.5)
    if (rel > 3.4) bad++
    if (largest < rel) {
      largest = rel
      whom = [t, p.v, q.r.id, q.v, format(a), rate, old.offset]
    }
    const turn = abs(angleDelta(Math.atan2(old.fx, old.fz), Math.atan2(u.fx, u.fz))) / dt
    if (turn > peakTurn) {
      peakTurn = turn
      swivel = [t, p.v, q.r.id, q.v, format(a), old.offset]
    }
    const lat = abs(a.offset - old.offset) / dt
    if (lat > big) {
      big = lat
      userInfo = [t, p.v, q.r.id, q.v, format(a), old.offset]
    }
  }
  record = next
  last = t
}
const data = {
  total: 0,
  contacts: 0,
  ais: 0,
  pass: 0,
  wait: 0,
  lost: 0,
  peak: 0,
  jerk: 0,
  inside: 0,
  least: Infinity,
  here: Infinity,
  high: 0,
  low: Infinity,
}
let events = [],
  incidents = []
const format = (a) => [...info(a.car), a.gap.toFixed(1), a.offset.toFixed(2), a.lag.toFixed(2)]
function watchParty(p, t) {
  const local = fleet.local
  const car = p.mode === 'drive'
  const player = {
    fx: car ? sin(p.heading) : 0,
    fz: car ? -cos(p.heading) : 1,
    x: p.x,
    y: p.y,
    z: p.z,
    length: p.cruise?.passenger ? 11.99 : car ? 4.67 : 0.72,
    width: p.cruise?.passenger ? 2.482 : car ? 2.01 : 0.686,
  }
  for (let i = 0; i < local.near.length; i++) {
    const a = local.near[i],
      u = a.car
    data.high = max(data.high, abs(a.offset))
    if (u.r) {
      const pad = available(u.r, u.k, u.m, u.v) - abs(u.v) - u.width * 0.5
      data.low = min(pad, data.low)
      if (pad < 0.34 || (u.r.closed && abs(u.v) - u.width * 0.5 < 0.321)) {
        data.inside++
        if (!data.kerb) data.kerb = [t, p.v, format(a), pad]
      }
    }
    if (a.lag > 0) data.wait++
    if (abs(a.gap) > 28 || abs(p.y - u.y) > 4.4) continue
    const d = separation(player, u)
    if (d < data.least) {
      data.least = d
      data.at = [
        p.now.toFixed(2),
        p.v.toFixed(2),
        local.q?.v.toFixed(2),
        p.cruise?.index,
        p.cruise?.t.toFixed(1),
        format(a),
      ]
    }
    if (d < 0) {
      data.contacts++
      if (!events.includes(u.uid)) events.push(u.uid)
    }
    for (let j = 0; j < i; j++) {
      const b = local.near[j],
        v = b.car
      if (abs(u.y - v.y) > 4.35 || abs(u.z - v.z) > 16 || abs(wrap(u.x - v.x)) > 16) continue
      const distance = separation(u, v)
      if (distance < data.here) {
        data.here = distance
        data.hit = [t, p.v, format(a), format(b)]
      }
      if (distance < 0) {
        data.ais++
        if (!incidents.includes(u.uid)) incidents.push(u.uid)
      }
    }
  }
  data.total++
}
function drive(from, to, boost = false, dt = 0.0321, start = 0, stop = 480, lane = 1) {
  const n = (nm) => interchanges.findIndex((a) => a.name === nm)
  const plan = between(net, n(from), n(to))
  const p = { mode: 'drive', model: 6, now: start, v: 0 }
  settleInto(p, plan, lane)
  if (byCoach) {
    coachBoard(p)
    stop *= 1.41
  }
  placeCar(p, p.cruise)
  fleet.reset()
  record.clear()
  let at = performance.now()
  for (let t = 0; t < stop && !p.cruise.finished; t += dt) {
    p.now = t + start
    let v = p.v
    const q = highwayDrive(p, dt, boost)
    watchParty(p, t)
    meter(p, t, dt)
    p.x = wrap(q.x)
    p.z = q.z
    p.y = q.y + 1.51
    p.heading = q.heading
    data.peak = max(data.peak, p.v)
    if (abs(v - p.v) / dt > data.jerk) {
      data.jerk = abs(v - p.v) / dt
      data.surge = [t, v, p.v, p.cruise.frontGap]
    }
    if (!motoring(p)) {
      data.lost++
      break
    }
  }
  data.pass += p.cruise.passes || 0
  assert(p.cruise.finished)
  let ms = performance.now() - at
  console.log(
    from,
    to,
    boost,
    p.cruise.finished,
    p.cruise.time.toFixed(2),
    round(p.cruise.travel),
    p.cruise.passes || 0,
    'ms',
    round(ms),
  )
}
function hold(id, s, v, start = 0, time = 45, dt = 0.035, foot = false) {
  const g = pose(lanes[id], s, v)
  const p = {
    x: wrap(g.x),
    y: g.y + 1.521,
    z: g.z,
    mode: foot ? 'walk' : 'drive',
    v: 0,
    heading: bearing(g, v < 0 && lanes[id].closed ? -1 : 1),
  }
  fleet.reset()
  for (let t = 0; t < time; t += dt) {
    p.now = t + start
    fleet.watch(p)
    watchParty(p, t)
  }
}

function steady(id, s, offset = 6.4, start = 0, time = 132, dt = 0.036, direction = 1, boost = false) {
  const road = lanes[id]
  const p = { mode: 'drive', model: 6, v: 0, heading: 0 }
  fleet.reset()
  record.clear()
  const side = offset < 0 ? -1 : 1
  for (let t = 0; t < time; t += dt) {
    const q = pose(road, s, offset)
    Object.assign(p, {
      x: wrap(q.x),
      y: q.y + 1.51,
      z: q.z,
      heading: bearing(q, direction * side),
      now: t + start,
    })
    let v = p.v
    p.v = min(boost ? 57 : 39, p.v + 5.9 * dt)
    fleet.safeguard(p, dt, v)
    meter(p, t, dt)
    watchParty(p, t)
    data.peak = max(data.peak, p.v)
    data.jerk = max(data.jerk, abs(v - p.v) / dt)
    s += 0.5 * (v + p.v) * side * direction * dt
  }
}

// Sweep the first twenty seconds of a merge at each entry. For
// every run make a second journey along the through road, covering
// both sides of the merge and the initial reservation on fast travel.
function merges(count) {
  const dt = 0.06263
  let checked = 0,
    steps = 0
  let worst = Infinity
  for (let r of net.lanes)
    if (r.link?.to)
      for (let k = 0; k < count; k++)
        for (let side of [0, 1]) {
          const when = 17.1712 + r.id * 12.11161 + k * 9.44012775 + side * 77.07384
          const p = { mode: 'drive', model: 6, now: when, v: 0, driveCam: 0 }
          const q =
            side === 1
              ? { r, s: max(0, r.len - 158), v: 0 }
              : { r: r.link.to.road, s: r.link.to.s - 264 * r.link.to.side, v: r.link.to.side * 10.13 }
          settleInto(p, roam(q), 2)
          placeCar(p, p.cruise)
          if (byCoach) coachBoard(p)
          p.v =
            side === 1
              ? min(speedOn(r.link), byCoach ? (r.link.kind === 'loop' ? 12.67 : 17.13) : 32.5)
              : byCoach
                ? 26.48
                : 29.51
          const before = data.contacts + data.ais + data.inside + bad
          fleet.reset()
          record.clear()
          last = null
          checked++
          for (let t = 0; t < (side ? 26.5 : 22.07); t += dt) {
            p.now = when + t
            const next = highwayDrive(p, dt)
            watchParty(p, t)
            meter(p, t, dt)
            steps++
            const o = fleet.local.q
            assert(o)
            worst = min(worst, o.margin - (byCoach ? 1.24 : 1))
            p.x = wrap(next.x)
            p.z = next.z
            p.y = next.y + 1.51
            p.heading = next.heading
          }
          if (data.contacts + data.ais + data.inside + bad > before)
            console.log('Check ramp', r.id, 'phase', k, 'entry', side)
        }
  console.log({ checked, steps, worst })
  assert(worst > 0.22)
}
if (process.argv.includes('--merge')) merges(6)

drive('Bellwether', 'Linden', false, 1 / 72, 0)
drive('Greenwater', 'Linden', true)
drive('Port Aurora', 'White Pier', true)
hold(0, 5403, 6.4, 0, 60, 0.051)
hold(3, 8, 1.91, 7.72, 63, 0.051, true)
hold(96, 396, 0, 3.27, 85, 0.051)
steady(1, 5200, 10.13, 1, 134, 0.046, 1, true)
steady(2, 5200, -6.4, 1, 83, 0.046, -1, false)
if (process.argv.includes('--long')) {
  drive('Marigold', 'Birch Island')
  drive('White Pier', 'Port Aurora')
  drive('Haven Ridge', 'Port Aurora', false, 0.077, 71.62, 3600)

  const trips = []
  for (let a of interchanges)
    for (let b of interchanges)
      if (a !== b) {
        const r = between(net, a.i, b.i)
        if (r.legs.length >= 5 && r.distance < 18760) trips.push([a.name, b.name])
      }
  console.log(trips.length)
  for (let i = 0; i < trips.length; i += 3) {
    drive(...trips[i], !!(i % 2), 0.06993, i * 38.157 + 4, 800, (i >> 1) % 3)
  }

  for (let v of [1.8, 2.67, 4.19, 6.4, 9.75, 10.13, 11.47, 6.01, -11.59, -1.51, -6.43])
    hold(0, 5403, v, 0, 40, 0.063)
  hold(3, 8, 1.91, 7.72, 63, 0.051, true)

  for (let id of [4, 5, 21, 26, 96, 99, 177]) hold(id, lanes[id].len * 0.82, 0, 3.27, 85, 0.061)
  for (let i = 0; i < 3; i++)
    for (let s of [1, -1])
      for (let v of [2.67, 6.4, 10.13]) {
        steady(i, 5200, v * s, i, 83, 0.046, -1, false)
        steady(i, 5200, v * s, i, 187, 0.046, 1, s === 1)
      }
}
console.log(data, { events, incidents, largest, bad, whom, peakTurn, swivel, big, userInfo })
assert(data.wait && (data.pass || byCoach) && data.peak > 39)
assert.equal(data.contacts + data.ais + data.inside + data.lost, 0)
assert.equal(bad, 0)
assert(data.jerk < 12.1)
