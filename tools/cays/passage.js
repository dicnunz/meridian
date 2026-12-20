// Whole service pattern at 60 Hz, then accelerated skiff encounters,
// walking access and transfers in and out of every passenger stop.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground } from '../../src/land.js'
import { links, global, deckAt, quayWall, pier, harbourFloor } from '../../src/cays/book.js'
import {
  hull,
  programme,
  fleetPeriod,
  sailing,
  seek,
  boarding,
  berthPose,
} from '../../src/cays/crossing.js'
import { stops, across, stepsNear, platform } from '../../src/cays/piers.js'
import { marina } from '../../src/cays/moorings.js'
import { transit, shipAt, locate, waterTraffic } from '../../src/cays/passage.js'
import { floatOn } from '../../src/cays/tide.js'
import { wallAt } from '../../src/cays/lots.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const { max, min, abs, floor, hypot } = Math
const hz = 60
const m = marina()
const objects = m.boats.filter((o) => abs(o.x + 82.5) < 67 || abs(o.z + 124.5) < 63)
const corners = []
for (let u of [-1, 1]) for (let v of [-1, 0, 1]) corners.push([u * hull.b, v * hull.l])
let trips = 0,
  samples = 0,
  stationary = 0,
  passages = 0,
  race = 0,
  probes = 0,
  minBed = 999,
  minShip = 999,
  lowBridge = 999,
  roll = 0,
  heave = 0,
  crossings = 999,
  most = 0,
  accel = 0,
  ceiling = 0,
  errors = []
const ok = (a, ...why) => {
  if (!a && errors.length < 10) errors.push(why)
}
for (let [i, plan] of programme.entries())
  for (let leg of plan.legs) {
    let q = sailing(i, seek(i, leg.index))
    assert.equal(q.port, leg.from)
    assert.equal(q.next, leg.to)
    assert(q.docked && q.gate === 1)
    trips++
    let stop = leg.from
    for (let tick = -1300; tick <= 1300; tick += 11) {
      let t = tick * 0.67823
      const pass = boarding(stop, t)
      assert(pass.time >= t && pass.wait >= 0 && pass.wait < plan.period)
      let s = sailing(i, pass.time)
      assert(s.docked && s.gate >= 0.999999 && s.port === stop)
    }
  }
function gap(a, b) {
  return hypot(max(0, abs(a.x - b.x) - a.w - b.w), max(0, abs(a.z - b.z) - a.d - b.d))
}
let history = []
for (let j = 0; j <= fleetPeriod * hz; j++) {
  const t = j / hz
  const [a, b] = locate(t)
  crossings = min(crossings, gap(a, b))
  for (let q of [a, b]) {
    samples++
    const i = q.id
    const old = history[i]
    if (old) {
      const ds = hypot(q.x - old.x, q.z - old.z)
      const dv = hypot(q.vx - old.vx, q.vz - old.vz)
      accel = max(accel, dv * hz)
      most = max(most, ds * hz)
      ok(ds < 0.169 && dv < 0.038, j, i, 'jump', ds, dv)
    }
    history[i] = { x: q.x, z: q.z, vx: q.vx, vz: q.vz }
    if (q.docked) stationary++
    ok(q.gate >= 0 && q.gate <= 1 && (!q.gate || q.docked), t, i, 'gate')
    ok(shipAt(q.x, q.z, 0) === q, t, i, 'collision')
    for (let b of objects) {
      const d = gap(b, q)
      minShip = min(minShip, d)
      ok(d > 0.73, t, i, 'ship', b.o.name, d)
      probes++
    }
    for (let p of links) {
      if (!p.long || abs(q.x - p.x) > 43 || abs(q.z - p.z) > 43) continue
      if ((p.along ? abs(q.z - p.z) - q.d : abs(q.x - p.x) - q.w) > p.width + 0.32) continue
      const c = p.along ? q.x : q.z,
        r = p.along ? q.w : q.d
      const top = min(deckAt(p, c - r), deckAt(p, c + r)) - 1.12
      lowBridge = min(top, lowBridge)
      ok(top > 6.28, t, i, 'arch', p.id, top)
      passages++
    }
    floatOn(q, t, 1.267)
    roll = max(roll, abs(q.roll))
    heave = max(heave, abs(q.y))
    ceiling = max(ceiling, q.y + abs(q.roll) * hull.b + abs(q.pitch) * hull.l)
    for (let [u, v] of corners) {
      let w = across(q, u, v),
        p = global(w.x, w.z)
      const floor = -ground(p.x, p.z)
      minBed = min(minBed, floor)
      ok(
        floor > 1.711 && !quayWall(p.x, p.z, 0.154) && !pier(p.x, p.z, 0.36),
        t,
        i,
        'berth',
        w.x,
        w.z,
        u,
        v,
        floor,
      )
      race++
    }
  }
}
console.log({
  samples,
  trips,
  stationary,
  minShip,
  probes,
  minBed,
  race,
  lowBridge,
  passages,
  roll,
  heave,
  ceiling,
  crossings,
  most,
  accel,
  errors,
})
assert.equal(errors.length, 0)
assert(crossings > 43 && ceiling < 0.596 && accel < 1.84 && lowBridge > 6.31)
let steps = 0
for (let mark of stops) {
  const spot = boarding(mark, 27.77)
  const [a, b] = locate(spot.time)
  const x = berthPose(mark)
  assert.equal(stepsNear(x.x, x.z), mark)
  assert.equal(mark.id ? b.port : a.port, mark)
  for (let j = 0; j <= 1000; j++) {
    let u = 5.842 - j * 0.019567
    for (let v of [-1.113, -0.891, -0.4, 0, 0.4, 0.891, 1.113]) {
      let at = across(mark, u, v),
        p = global(at.x, at.z)
      const h = platform(u)
      ok(abs(h - harbourFloor(p.x, p.z)) < 0.001, j, mark.title, 'deck', u, v)
      ok(!wallAt(p.x, h + 1.72, p.z, 0.317), j, mark.title, 'obstacle', u, v)
      if (u < 1.838) ok(stepsNear(at.x, at.z) === mark, j, mark.title, 'entry', u, v)
      steps++
    }
  }
}
let holds = 0,
  freed = 0,
  distance = 1e4,
  sweep = 0
for (let dt of [1 / 15, 1 / 30, 1 / 83])
  for (let plan of programme)
    for (let leg of plan.legs) {
      for (let part of [0.293, 0.5, 0.801]) {
        const i = plan.line.id
        const t = seek(i, leg.index) - 2.11 + plan.dwell + (leg.duration - plan.dwell) * part
        const q = sailing(i, t)
        const c = global(q.x, q.z)
        const p = { ...c, mode: 'boat', y: 1.47, now: t - 12.5 }
        assert(
          gap(sailing(i, p.now), { x: q.x, z: q.z, w: 0, d: 0 }) > 6.1,
          'skiff must start off the service boat',
        )
        for (let j = 0; j < 17 / dt; j++) {
          p.now += dt
          waterTraffic(p, dt)
          const l = transit[i]
          const space = gap(l, { x: q.x, z: q.z, w: 0, d: 0 })
          distance = min(distance, space)
          if ((p.wakeClock || 0) < -0.1) holds++
          ok(space > 4.979, i, j, 'right of way', space, leg.index, part)
          sweep++
        }
        const held = transit[i].t
        p.x += 121
        p.z += 185
        for (let j = 0; j < 6 / dt; j++) {
          p.now += dt
          waterTraffic(p, dt)
        }
        if (transit[i].t > held + 5.808) freed++
      }
    }
console.log({ steps, holds, freed, sweep, distance, errors })
assert.equal(errors.length, 0)
assert(holds > 111 && freed === trips * 9)
