import fs from 'node:fs'
import assert from 'node:assert/strict'
import {
  ports,
  eyeHeight,
  distanceLeft,
  courseLength,
  sampleAirway,
  apparentGravity,
  atFloat,
} from '../src/airroute.js'
import { boardFloat, trimFlight, flyFloat, saveFlight, airView, minimumHeight } from '../src/flying.js'
import { setHeightMap, ground, wrap, piers, jetty, mod, X, hash } from '../src/land.js'
import { pillar } from '../src/viaduct.js'

setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const { hypot, min, max, abs } = Math
const begin = (port) => {
  const p = { ...port.pin, mode: 'walk', dist: 0, y: 2.76, now: 0 }
  assert.equal(atFloat(p), port)
  boardFloat(p, port)
  assert(!atFloat(p))
  return p
}
const fly = (p, dt, f = 0, s = 0, rise = 0, boost = 0) => {
  p.now += dt
  flyFloat(p, dt, f, s, rise, boost)
}
let samples = 0,
  water = 0,
  saves = 0,
  free = 0
function testCircuit(port, hz) {
  const p = begin(port)
  trimFlight(p)
  let fastest = 0,
    highest = 0,
    bank = 0,
    rate = 0,
    closest = 1e5,
    clear = 1e5,
    wall = 1e5,
    edge = 1e5,
    peak = 0
  let splash = 0,
    takeoff = 0
  for (let i = 0; i < hz * 360 && p.cruise; i++) {
    const x = p.x,
      z = p.z,
      h = p.plane.h,
      v = p.v,
      roll = p.plane.bank,
      angle = p.heading,
      pitch = p.plane.pitch
    fly(p, 1 / hz)
    const q = p.plane
    samples++
    const jump = hz * hypot(wrap(x - p.x), z - p.z)
    fastest = max(fastest, jump)
    rate = max(rate, abs(roll - q.bank) * hz)
    bank = max(bank, abs(q.bank))
    highest = max(highest, q.h)
    const gap = q.h - max(ground(p.x, p.z), 0)
    closest = min(closest, gap)
    const cover = minimumHeight(p.x, p.z)
    if (cover > 0) clear = min(clear, q.h - cover)
    if (q.air && !h && !takeoff) takeoff = p.dist
    if (!q.air && h) splash = hypot(p.x - port.x, p.z - port.z)
    if (!q.air) {
      assert(ground(p.x, p.z) < -0.7)
      water++
    }
    peak = max(peak, abs(q.pitch - pitch) * hz)
    edge = min(edge, 50000 - abs(p.z))
    if (pillar(p.x, p.z, 12)) wall = 0
    if (i % 2701 === 105 || i === 24 || i === 1227) {
      const state = saveFlight(p)
      const copy = { x: p.x, z: p.z, dist: p.dist, now: p.now, pitch: p.pitch, yaw: p.yaw }
      boardFloat(copy, port, state)
      assert.equal(hypot(copy.x - p.x, copy.y - p.y, copy.z - p.z), 0)
      for (let j = 0; j < 8; j++) fly(copy, 1 / hz)
      assert(copy.cruise)
      const before = copy.heading
      fly(copy, 1 / hz, 0, 0.1)
      assert(!copy.cruise)
      assert(abs(copy.heading - before) < 0.046)
      assert.equal(copy.plane.course, null)
      assert(airView(copy))
      assert(!airView(copy))
      saves++
    }
    assert(abs(angle - p.heading) < 0.021)
    assert(Math.abs(p.y - q.h - eyeHeight) < 0.00001)
    assert(abs(q.vertical) < 12)
  }
  console.log(
    'Circuit',
    port.field,
    hz,
    ...[p.now, p.dist, fastest, highest, bank, rate, peak, closest, clear, takeoff, splash].map((v) =>
      v.toFixed(3),
    ),
  )
  assert(!p.cruise && p.plane.arrived && p.v < 0.1)
  assert(abs(p.dist - distanceLeft(port.index)) < 0.12)
  assert(hypot(port.x - p.x, port.z - p.z, p.y - eyeHeight) < 0.1)
  assert(
    fastest < 72 &&
      highest > 381 &&
      bank < 0.853 &&
      rate < 1.67 &&
      closest > -0.01 &&
      clear > 2 &&
      edge > 542 &&
      wall > 0,
  )
  for (let j = 0; j < hz * 19; j++) {
    const prev = p.heading
    fly(p, 1 / hz, 1, 0, 0)
    assert(abs(p.heading - prev) < 0.055)
    const along = wrap(p.x - port.x) * port.d.u + (p.z - port.z) * port.d.v
    assert(along >= -0.001)
  }
  assert(p.plane.air && p.plane.h > 11)
}
function checkTakeoff(port, hz) {
  const p = begin(port)
  const dt = 1 / hz
  let airborneAt = 0,
    landedAt = 0,
    highest = 0,
    fast = 0,
    maxPitch = 0,
    lowest = 1e5
  for (let i = 0; i < 155 * hz; i++) {
    const q = p.plane
    fly(p, dt, p.now < 15 ? 1 : p.now < 22 ? 0 : -1, 0, p.now < 19 ? 0 : p.now < 30 ? -1 : 0)
    if (q.air && !airborneAt) airborneAt = p.dist
    if (!q.air && airborneAt && !landedAt) landedAt = p.dist
    if (p.dist > 331 && p.dist < 440) lowest = min(lowest, q.h)
    highest = max(highest, q.h)
    fast = max(fast, p.v)
    maxPitch = max(maxPitch, q.pitch)
    free++
    if (landedAt && p.v < 0.01) break
  }
  console.log(
    'Manual',
    port.field,
    hz,
    ...[airborneAt, landedAt, p.dist, highest, fast, maxPitch, lowest, p.v].map((v) => v.toFixed(2)),
  )
  assert(
    airborneAt > 62 &&
      airborneAt < 210 &&
      landedAt > 641 &&
      landedAt < 2190 &&
      fast > 35 &&
      highest > 41 &&
      p.v < 0.1,
  )
  return landedAt
}
for (const q of ports) {
  const touchdowns = []
  for (const hz of [30, 60, 120, 240]) {
    testCircuit(q, hz)
    touchdowns.push(checkTakeoff(q, hz))
  }
  assert(max(...touchdowns) - min(...touchdowns) < 6.93)
}
console.log({ samples, water, saves, free, east: apparentGravity(70, 0), west: apparentGravity(-70, 0) })
