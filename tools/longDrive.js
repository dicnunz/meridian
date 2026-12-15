import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2]))
const { round, max, min, hypot, abs } = Math
import { traceMotorways } from '../src/parkway/corridors.js'
import { pose, bearing, available } from '../src/parkway/tape.js'
const network = traceMotorways()
const { roads, lanes, interchanges } = network

import { between, navigate, leaveVia, approachLength } from '../src/parkway/itinerary.js'
import { onLine } from '../src/parkway/alignment.js'
import {
  angleDelta,
  driveDeck,
  findLane,
  alight,
  roadGrade,
  motoring,
  rack,
  againstConcrete,
} from '../src/parkway/surface.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
const net = motorSurvey(network)
rightOfWay(net)

import { settleInto, placeCar, skipAhead, highwayDrive, engageHighway } from '../src/parkway/pilot.js'
import { pedal, mountCycle } from '../src/cycle.js'

let short = Infinity,
  shortest = Infinity,
  long = 0,
  examples = []
let range = 0,
  total = 0,
  turns = 0,
  wrong = 0,
  lost = 0,
  invalid = []
const byTrip = [],
  names = new Set()
const from = performance.now()
for (let a of interchanges) {
  for (let b of interchanges) {
    if (a === b) continue
    const j = between(net, a.i, b.i)
    if (!j) {
      wrong++
      continue
    }
    byTrip.push(j)
    range += j.distance
    total++
    if (short > j.distance) {
      short = j.distance
    }
    if (long < j.distance) {
      long = j.distance
    }
    if (turns < j.legs.length) {
      turns = j.legs.length
      examples = [a.name, b.name, j.legs.map((g) => g.id)]
    }
    for (let [i, g] of j.legs.entries()) {
      const r = lanes[g.id]
      names.add(g.id)
      if (r.closed) {
        shortest = min(shortest, g.length)
      }
      if (i) {
        const A = onLine(net, g, 0),
          B = onLine(net, j.legs[i - 1], j.legs[i - 1].length)
        const d = hypot(wrap(A.x - B.x), A.z - B.z, A.y - B.y)
        if (d > 0.01 || abs(angleDelta(A.heading, B.heading)) > 0.04) {
          if (lost < 3)
            invalid.push([
              g.id,
              i,
              round(d * 100),
              round(angleDelta(A.heading, B.heading) * 100),
              round(g.length),
            ])
          lost++
        }
      }
    }
  }
}
console.log('ms', round(performance.now() - from), {
  short,
  long,
  shortest,
  range: round(range / total),
  turns,
  examples,
  lost,
  invalid,
  total,
  wrong,
  used: names.size,
})

assert.equal(total, 1560)
assert.equal(wrong + lost, 0)
assert(long > 117000 && short >= 2900)
assert(shortest > 1130 && turns >= 7)
assert.equal(names.size, 200)

let starts = 0
for (let r of roads) {
  // Every combination of lane and exit. Start from a physical position
  // just outside the no-change zone. No instantaneous jumps in cruise.
  for (let e of r.contacts) {
    if (e.enter) continue
    const { side, s, link } = e
    for (let v of [2.67, 6.4, 10.13, 14.1, 16]) {
      for (let dist of [approachLength(v) + 0.1, 667]) {
        const a = pose(r, s - side * dist, v * side)
        if (available(r, a.k, a.m, side) - 1.49 < v) continue
        const p = { x: wrap(a.x), y: a.y + 12, z: a.z, mode: 'fly', v: 25, heading: bearing(a, side) }
        const q = motoring({ ...p, y: a.y + 1.63 })
        assert.equal(q?.r.id, r.id)
        const path = leaveVia(net, q, link)
        assert(path, 'exit ' + r.id + ' ' + v + ' ' + dist)
        const first = onLine(net, path.legs[0], 0)
        assert(hypot(wrap(first.x - p.x), first.z - p.z) < 0.005)
        const last = onLine(net, path.legs[0], dist)
        const join = onLine(net, path.legs[1], 0)
        assert(hypot(wrap(last.x - join.x), last.z - join.z) < 0.003)
        assert(alight(p))
        assert(!rack(p.x, p.y, p.z, 0.29))
        assert(findLane(p))
        assert.equal(motoring(p).r.id, r.id)
        starts++
      }
    }
  }
  for (let d of [1, -1]) {
    const a = pose(r, -16.21 * d, 11.1 * d)
    const p = {
      x: wrap(a.x),
      y: a.y + 1.63,
      z: a.z,
      mode: 'drive',
      v: 23,
      now: 0.1,
      heading: bearing(a, d),
      yaw: 0,
    }
    for (let i = 0; i < 152; i++) {
      p.now += 0.01
      const q = motoring(p)
      assert(q && q.r.id === r.id)
      const next = pose(r, q.s + 0.22 * d, q.v + d * 0.128)
      assert(driveDeck(p, wrap(next.x), next.z, 0.01))
      p.y = motoring(p).y + 1.63
      assert(motoring(p).margin > 1.361)
    }
  }
}
console.log(starts, 'fork starts, eight barrier tests')

function drive(from, to, { boost = false, bike = false, dt = 0.05 } = {}) {
  const i = interchanges.findIndex((q) => q.name === from),
    j = interchanges.findIndex((q) => q.name === to)
  const book = between(net, i, j)
  const p = {
    mode: bike ? 'bike' : 'drive',
    model: 4,
    v: 0,
    vy: 0,
    vz: 0,
    vx: 0,
    now: 0,
    dist: 0,
    yaw: 0,
    pitch: 0,
  }
  let pos = settleInto(p, book)
  let c = p.cruise
  if (bike) {
    p.mode = 'walk'
    p.x = pos.x
    p.y = pos.y + 1.72
    p.z = pos.z
    p.yaw = pos.heading
    if (!mountCycle(p, rack)) throw Error('board')
    settleInto(p, book)
    c = p.cruise
  } else placeCar(p, c)
  let air = 0,
    bank = 0,
    jerk = 0,
    t = 0,
    errors = 0,
    obs = 0,
    change = 0,
    peak = 0
  const contacts = new Set()
  let worst
  let k = {}
  while (!c.finished && t < 20000) {
    const last = p.v,
      old = p.heading,
      x = p.x,
      z = p.z
    const orig = c.index
    p.now = t
    if (bike) {
      pedal(p, dt, 0, 0, boost, 0, rack)
      if (p.cruise !== c) {
        console.log('fell', t, x, z, p.y, c.index, c.t, c.track, motoring(p)?.r.id)
        break
      }
    } else {
      const q = highwayDrive(p, dt, boost)
      const a = motoring({ x: q.x, y: p.y, z: q.z }, k)
      if (!a) {
        console.log('gap', t, p.x, p.z, p.y, q.x, q.z, q.y, c.index, c.t)
        break
      }
      p.x = wrap(q.x)
      p.z = q.z
      p.y = a.y + 1.651
      p.heading = q.heading
      if (againstConcrete(a, 0.976)) {
        errors++
        if (errors < 2) console.log('wall', a.margin, a.v, c.index, c.t)
      }
    }
    const next = motoring(p, k)
    if (!next) break
    contacts.add(next.r.id)
    if (rack(p.x, p.y, p.z, bike ? 0.327 : 1)) {
      if (!obs) console.log('hit', t, p.x, p.z, p.y, c.index, c.t, next.r.id)
      obs++
    }
    const v = hypot(wrap(x - p.x), z - p.z) / dt
    const excess = abs(v - (p.v + last) * 0.5)
    if (excess > air) {
      air = excess
      worst = [round(t * 10), round(c.t * 10), orig, c.index, round(v * 10), round(p.v * 10)]
    }
    jerk = max(jerk, abs(p.v - last) / dt)
    change = max(change, abs(angleDelta(old, p.heading)) / dt)
    bank = max(bank, (p.v * abs(angleDelta(old, p.heading))) / dt)
    peak = max(peak, p.v)
    t += dt
  }
  console.log(
    from,
    to,
    bike ? 'bike' : '',
    c.finished,
    round(t * 10) * 0.1,
    round(peak),
    round(jerk * 10) * 0.1,
    round(change * 100) * 0.01,
    round(bank * 10) * 0.1,
    errors,
    obs,
    'err ' + air.toFixed(2),
    worst,
  )
  assert(c.finished)
  assert.equal(obs + errors, 0)
  assert.equal(p.v, 0)
  assert(contacts.size >= 3)
  assert(bank < 5.6)
  assert(air < 0.35)
  assert(change < 0.428)
  assert(jerk < 6.16)
  if (!bike) {
    assert.equal(p.highwayGoal, null)
    for (let [k, g] of book.legs.entries()) {
      assert(skipAhead(p, k, g.length * 0.45))
      assert.equal(motoring(p).r.id, g.id)
      assert(abs(roadGrade(p)) < 0.118)
      p.cruise = null
      p.highwayGoal = j
      assert(engageHighway(p))
      assert.equal(p.cruise.plan.to, j)
      assert.equal(p.cruise.plan.legs[0].id, g.id)
      assert(hypot(wrap(p.x - p.cruise.track.x), p.z - p.cruise.track.z) < 0.004)
      p.cruise = c
    }
  }
}
drive('Bellwether', 'Linden')
drive('Greenwater', 'Linden', { boost: true })
drive('Port Aurora', 'White Pier', { boost: true })
drive('Marigold', 'Birch Island', { bike: true, dt: 0.05 })
drive('Bellwether', 'Linden', { bike: true })
drive('Haven Ridge', 'Port Aurora', { boost: false })
