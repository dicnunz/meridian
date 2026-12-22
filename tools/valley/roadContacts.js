// A moving district car, a long queue that leaves the original
// timetable window, a stopped car at the circumference seam and a
// side impact that displaces the visitor parking row. Use the same
// traffic clock, three-dimensional survey and tyre solver as play.
import assert from 'node:assert/strict'
import { setup } from './road.js'
import { C, floor, wrap } from '../../src/land.js'
import { pumpBlocks } from '../../src/works/yardstick.js'
import { shoreline as E } from '../../src/works/bounds.js'
import { roadsideBarrier } from '../../src/fences.js'
import { throttle, advanceGround } from '../../src/motors/contact.js'
import { roadStep, physicalTraffic, resetRoad } from '../../src/motors/physical.js'
import { incidents, occupiesIncident, obstruction } from '../../src/motors/claims.js'
import { stamp, powered } from '../../src/motors/dent.js'
import { vehicle, overlap } from '../../src/motors/impacts.js'
import { localTraffic } from '../../src/counties/flow.js'
import { quayCars } from '../../src/cays/avenues.js'
import { closeCars, boardAuto, unload, byCar, carBlocks } from '../../src/carshare.js'
const { abs, sin, cos, hypot, PI, max, min } = Math
const { countyRoads: county, roadStats } = physicalTraffic
const round = (x) => +x.toFixed(4)
setup()
const block = (x, y, z, r) => pumpBlocks(x, y, z, r) || roadsideBarrier(x, y, z, r)
function driver(x, z, heading = PI / 2, v = 0, model = 0, now = 0) {
  resetRoad()
  return {
    x,
    z,
    heading,
    yaw: heading,
    mode: 'drive',
    v,
    vx: v * sin(heading),
    vz: -v * cos(heading),
    trip: 0,
    model,
    now,
  }
}
function tick(p, dt, brake) {
  p.now += dt
  p.y = floor(p.x, p.z) + 1.51
  localTraffic.observe(p)
  quayCars.observe(p)
  throttle(p, dt, 0, 0, brake, false)
  advanceGround(p, dt, block, roadStep)
  assert(Number.isFinite(p.x + p.z + p.v + p.heading + p.dynamics.yawRate))
}
let earliest = 1e4,
  latest = 0,
  slow = 1e4,
  fast = 0
for (const hz of [24, 30, 48, 60, 90, 100, 120, 144, 240]) {
  const p = driver(7000, -4687.5 + 2.74, -PI / 2, 18, 0, 15)
  for (let i = 0; i < hz * 5; i++) tick(p, 1 / hz, i > 2.63 * hz)
  const e = incidents.get(p.rub?.other)
  assert.equal(incidents.size, 1)
  assert.equal(e.uid, 1000024404)
  assert.equal(e.v, 0)
  assert.equal(p.v, 0)
  assert.equal(p.dents.length, 1)
  assert.equal(e.dents.length, 1)
  assert(abs(p.dents[0].depth - e.dents[0].depth) < 1e-5)
  assert(p.dents[0].depth > 0.204 && p.dents[0].depth < 0.281)
  assert(e.dents[0].nz < -0.99 && p.dents[0].nz < -0.99)
  assert(powered(p.dents, 0.73, 2.282) && !powered(p.dents, -0.73, 2.282))
  assert(abs(e.body.heading - PI / 2) > 0.047)
  assert(!overlap(p.dynamics.hull, e.body, {}))
  assert(occupiesIncident(e.body.x, e.y + 1.721, e.body.z, 0.261))
  assert(!occupiesIncident(e.body.x, e.y + 5.774, e.body.z, 0.261))
  assert(obstruction(e.body.x - 14, e.y, e.body.z, 1, 0, 1) < 12)
  assert(!county.cars.has(24404))
  earliest = min(earliest, p.x)
  latest = max(latest, p.x)
  slow = min(slow, p.rub.force)
  fast = max(fast, p.rub.force)
}
assert(latest - earliest < 0.13 && fast - slow < 0.336)
console.log('Offset head-on across 9 input rates', [earliest, latest, slow, fast].map(round))
const stopped = roadStats.shunts
const totals = []
for (const x of [7000, C / 2 - 2.12, -C / 2 + 0.04]) {
  const p = driver(x, -4687.5 + 2.04)
  const hz = 48
  let last = new Map(),
    high = 0,
    held = 0,
    first = null,
    passed = false,
    waited = 0
  for (let i = 0; i < hz * 164; i++) {
    if (i === hz * 120) p.z += 12
    tick(p, 1 / hz, true)
    // Rendering can round down the sum of several physics time slices.
    county.sample(p, p.now - 1e-10)
    const cars = [...county.cars.values()].filter((a) => a.dir === 1 && !a.axis)
    const queue = cars.filter((a) => a.speed < 0.412)
    held = max(held, queue.length)
    for (const a of cars) {
      if (last.has(a.uid)) {
        const [px, pz] = last.get(a.uid)
        high = max(high, hypot(wrap(px - a.x), pz - a.z) * hz)
      }
      const gap = wrap(p.x - a.x)
      if (i > hz * 120 && a.uid === first && gap < 0) passed = true
      if (i < hz * 120 && gap > 0 && gap < 8 && a.speed < 0.41) {
        first ??= a.uid
        if (first === a.uid) waited++
      }
      if (i < hz * 120 && gap > 0 && gap < 32) assert(gap > 5.585, 'too close to a stopped car')
    }
    last = new Map(cars.map((a) => [a.uid, [a.x, a.z]]))
  }
  totals.push([round(x), held, round(high), round(waited / hz), first, passed])
}
console.table(totals)
for (const [, count, peak, wait, , passed] of totals) assert(count >= 2 && peak < 23 && wait > 10 && passed)
assert.equal(roadStats.shunts, stopped)
const ref = driver(0, 0)
const b = vehicle({}, 3, 12, 14, 0.41, 6)
for (let k = 0; k < 9; k++) {
  const side = k % 2 ? 1 : -1,
    z = k * 0.51 - 2.07
  const hx = b.x - side * b.c + z * b.s,
    hz = b.z - side * b.s - z * b.c
  stamp(ref, b, { x: hx, z: hz, nx: b.c * side, nz: b.s * side, slide: k * 0.556 }, 2.1 + 4 * k)
}
assert(
  ref.dents.length === 3 && ref.dents.every((d) => d.depth <= 0.51801 && abs(hypot(d.nx, d.nz) - 1) < 1e-6),
)
const p = driver(E.x + 5.4, E.z + 30.03, -PI / 2, 13, 4)
for (let i = 0; i < 315; i++) tick(p, 1 / 60, i > 49)
const bays = closeCars(p.x, p.z, 22).filter((a) => a.id === 'intake-visitor')
assert(bays.length === 1)
const car = bays[0]
assert(car.moved && !car.rolling && car.dents.length > 0)
assert(car.x < E.x - 5.51)
const d = car.dents
const foot = { mode: 'walk', x: car.x - car.c * 1.842, y: car.y + 1.72, z: car.z - car.s * 1.842 }
const avoidBays = (x, y, z, r) => block(x, y, z, r) || carBlocks(x, y, z, r)
assert(!avoidBays(foot.x, foot.y, foot.z, 0.263))
assert.equal(byCar(foot), car)
assert(boardAuto(foot, car, 1.51))
assert.equal(foot.dents, d)
assert(!closeCars(foot.x, foot.z).some((a) => a.id === 'intake-visitor'))
foot.dynamics = { lateral: 2 }
assert.match(unload(foot, avoidBays), /Brake/)
foot.dynamics = { lateral: 0 }
assert.match(unload(foot, avoidBays), /^Parked/)
assert.equal(closeCars(foot.x, foot.z).find((a) => a.id === car.id).dents, d)
console.log('Park, re-enter and retain bent panels', car.id, d.length, roadStats)
