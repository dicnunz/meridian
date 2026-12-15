import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap, hash } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
import { coachBoard, changeSeat, riseUp, walkAisle } from '../src/parkway/windowSeat.js'
import { settleInto, placeCar, skipAhead, engageHighway, finale } from '../src/parkway/pilot.js'
import { recallRoad, roadPhoto } from '../src/parkway/bookmark.js'
import { motoring } from '../src/parkway/surface.js'
import { between } from '../src/parkway/itinerary.js'
import { crossRoute, packPlan, planTrip, playerOnRoad } from '../src/parkway/drives.js'
import { crossings } from '../src/parkway/crossings.js'
import { mountCycle } from '../src/cycle.js'
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
rightOfWay(net)
let n = 0,
  bike = 0,
  walk = 0,
  side = 0,
  seats = 0
const solid = () => false
function verify(p) {
  n++
  const data = roadPhoto(p)
  const point = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, mode: 'walk', now: 42.8 }
  const restored = JSON.parse(JSON.stringify(data))
  assert(
    recallRoad(point, restored, () => (point.mode = 'drive'), solid),
    'Unresolved ' + JSON.stringify(data),
  )
  assert.equal(point.mode, p.mode)
  assert.equal(point.yaw, p.yaw)
  assert.equal(point.pitch, p.pitch)
  assert(Math.abs(point.y - p.y) < 0.037)
  assert(Math.abs(wrap(point.x - p.x)) < 0.011)
  assert(point.highwayGoal == p.highwayGoal)
  assert.equal(!!point.cruise, !!p.cruise, 'Changed state ' + JSON.stringify(data))
  if (p.cruise) {
    const a = p.cruise,
      b = point.cruise
    assert.equal(b.t, a.t)
    assert.equal(b.index, a.index)
    assert.equal(b.travel, a.travel)
    assert(b.plan.distance === a.plan.distance || Math.abs(b.plan.distance - a.plan.distance) < 1e-7)
    assert.equal(b.finished, a.finished)
    assert.equal(b.passenger?.seat, a.passenger?.seat)
    assert.equal(b.passenger?.standing, a.passenger?.standing)
    if (b.passenger) {
      seats++
      assert.equal(b.passenger.z, a.passenger.z)
    }
  }
}
for (let a of net.interchanges)
  for (let b of net.interchanges)
    if (a !== b) {
      const plan = planTrip(net, a.i, b.i)
      assert(plan.to === b.i && plan.from === a.i)
      const packed = packPlan(net, plan)
      assert(packed.transfers[0].enter && packed.transfers.at(-1).leave)
      assert(packed.seconds > 0)
      const p = { mode: 'drive', model: n % 8, paint: n % 16, v: 0, now: 0, driveCam: n % 4 }
      settleInto(p, plan)
      placeCar(p, p.cruise)
      if ((a.i + b.i) % 2 === 1) {
        coachBoard(p, n % 7)
        if (a.i % 3 === 0) {
          riseUp(p)
          walkAisle(p, 1, -0.1, 0.16)
        }
      }
      for (let [i, g] of p.cruise.plan.legs.entries()) {
        skipAhead(p, i, g.length * hash(n, i, 83))
        verify(p)
        if (i === 1 && !p.cruise.passenger) {
          const c = p.cruise
          p.cruise = null
          verify(p)
          p.cruise = c
          side++
        }
      }
      skipAhead(p, p.cruise.plan.legs.length - 1, Infinity)
      finale(p, p.cruise)
      verify(p)
    }
for (let c of crossings)
  for (let d of [-1, 1]) {
    const plan = crossRoute(net, c, d)
    assert(packPlan(net, plan).spans.some((v) => v.c === c))
    const p = { mode: 'drive', model: n % 8, paint: n % 16, v: 0, now: 0, driveCam: n % 4 }
    settleInto(p, plan)
    placeCar(p, p.cruise)
    const result = packPlan(net, plan)
    const info = result.spans.find((t) => t.c === c)
    skipAhead(p, info.index, info.at)
    verify(p)
    const q = motoring(p)
    assert.equal(q.r.id, c.route)
    assert(Math.abs(q.s - c.s) < 0.03)
    p.cruise = null
    p.mode = 'walk'
    p.y = q.y + 1.72
    verify(p)
    walk++
    assert(mountCycle(p, solid))
    verify(p)
    assert(engageHighway(p))
    verify(p)
    bike++
  }
console.log({ n, walk, bike, side, seats })
