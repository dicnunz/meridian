import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Quaternion, Vector3, PerspectiveCamera, Euler } from 'three'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import {
  platforms,
  schedule,
  tramAt,
  atRail,
  fleet,
  headway,
  circuit,
  modulo,
} from '../src/borough/line.js'
import { serviceClock, changeService } from '../src/borough/timing.js'
import {
  platformLanding,
  arrive,
  boarding,
  stairs,
  atIsland,
  durationTo,
  lineTime,
  avoidStock,
  departureBoard,
} from '../src/borough/lakeside/conductor.js'
import {
  carFromWorld,
  worldFromCar,
  porch,
  carPose,
  leafTravel,
  openDoor,
  railFloor,
} from '../src/borough/lakeside/carriage.js'
import {
  availableSeat,
  boardAt,
  takeSeat,
  coachView,
  leaveCar,
  resetPoint,
  streetcarCamera,
  jumpLine,
  callFor,
  syncRide,
  roomForFeet,
  saveRide,
  restoreRide,
  stepAboard,
  lineAction,
  saloonEye,
} from '../src/borough/lakeside/passage.js'
import { cardFor, impressions, punched } from '../src/borough/lakeside/punch.js'
import { chairs } from '../src/borough/lakeside/saloon.js'
import { delta } from '../src/borough/axis.js'
setHeightMap(readFileSync(process.argv[2]))
const { abs, sin, cos, PI, hypot, max, min } = Math
const camera = new PerspectiveCamera()
const yaw = new Euler()
const deltaAngle = new Quaternion()
const v = new Vector3()
let p = { now: 0 }
function checkWorld() {
  assert.ok([p.x, p.y, p.z, p.yaw, p.roll, p.pitch, p.v, p.vz, p.vx].every(Number.isFinite))
  const q = p.streetcar
  if (!q) return
  const t = tramAt(lineTime(p), q.id)
  assert.ok(abs(t.s - q.event.s) < 0.00001)
  const body = carFromWorld(q.pose, p.x, p.y, p.z)
  assert.ok(hypot(body.x - q.x, body.y - q.y, body.z - q.z) < 0.021)
  if (q.transfer) {
    if (abs(q.x + 1.26) < 0.229)
      assert.ok(leafTravel(t.door) * openDoor > 0.67, 'Passengers must fit between the leaves')
    assert.ok(t.dwell)
    assert.ok(
      q.y > 1.661 && q.y < 2.57,
      JSON.stringify({ y: q.y, x: q.x, t: q.transfer, station: q.event.here.index }),
    )
  } else if (q.seat < 0 && !q.sit) {
    assert.ok(roomForFeet(q.x, q.z))
  }
}
function tick(seconds, f = 0, s = 0, hz = 60) {
  const n = Math.ceil(seconds * hz),
    dt = seconds / n
  for (let j = 0; j < n; j++) {
    p.now += dt
    syncRide(p, dt, f, s)
    checkWorld()
  }
}
let tests = 0,
  minimum = 1
for (const stop of platforms) {
  for (const sign of [-1, 1])
    for (let id = 0; id < fleet; id++) {
      p.now = tests * 0.2746
      resetPoint(p, stop, sign, true)
      assert.equal(atIsland(p)?.stop, stop)
      arrive(p, id, stop, -46.2)
      assert.match(lineAction(p).label, /Wait/)
      lineAction(p).use()
      assert.equal(departureBoard(p).id, id)
      assert.equal(departureBoard(p).ready, true)
      if (sign < 0) {
        const a = atIsland(p)
        const u = platformLanding(stop, sign, 1.62)
        const meet = avoidStock(p, u.x, u.z, 1 / 72)
        assert.ok(stepAboard(p, meet))
      } else {
        assert.match(lineAction(p).label, /Board/)
        lineAction(p).use()
      }
      assert.equal(p.mode, 'streetcar')
      tick(1.458, 0, 0, 32)
      const q = p.streetcar
      assert.equal(q.id, id)
      assert.equal(sign, Math.sign(q.z))
      assert.ok(punched(cardFor(p), stop.index))
      p.yaw = q.pose.heading + (sign > 0 ? PI : 0)
      tick(1.316, 1)
      assert.ok(abs(q.z) < 2.58)
      takeSeat(p)
      tick(1.587)
      assert.ok(availableSeat(id, q.seat))
      const key = q.seat
      const current = saveRide(p)
      assert.ok(restoreRide(p, current))
      assert.equal(p.streetcar.seat, key)
      p.yaw = p.heading
      coachView(p, 1)
      coachView(p, 2)
      coachView(p, 0)
      tick(0.893, 1)
      assert.equal(p.streetcar.seat, -1)
      assert.equal(p.streetcar.sit, null)
      tick(0.881, p.streetcar.z > 0 ? -1 : 1)
      const next = q.event.next
      jumpLine(p)
      assert.equal(p.streetcar.event.here, next)
      tick(0.907)
      assert.match(lineAction(p).label, /Step off/)
      lineAction(p).use()
      tick(1.427)
      assert.equal(p.mode, 'walk')
      assert.equal(atIsland(p).stop, next)
      tests++
    }
}
assert.equal(impressions(cardFor(p)), 8)
console.log(tests, 'boarding / seated / exit checks')
let recall = 0
for (let id = 0; id < fleet; id++)
  for (let c of chairs) {
    if (!availableSeat(id, c.index)) continue
    const rec = { id, seat: c.index, time: id * 57.331 + 17.74 + c.index }
    assert.ok(restoreRide(p, rec))
    tick(0.487)
    assert.equal(p.streetcar.seat, c.index)
    assert.ok(abs(p.streetcar.x - c.x) < 0.0001)
    assert.ok(abs(p.streetcar.z - c.z) < 0.0001)
    takeSeat(p)
    tick(0.961)
    assert.ok(roomForFeet(p.streetcar.x, p.streetcar.z))
    recall++
  }
console.log(recall, 'vacant seats restored')
for (let bad of [
  null,
  {},
  { id: 3 },
  { id: 9, time: 0 },
  { id: 2.7, time: 3 },
  { id: 1, time: NaN },
  { id: -1, time: 6 },
])
  assert.ok(!restoreRide(p, bad))
let routes = 0
for (let a of platforms)
  for (let b of platforms) {
    if (a === b) continue
    resetPoint(p, a, 1, true)
    arrive(p, a.index % fleet, a, -5)
    const start = cardFor(p).metres
    boardAt(p, b.index)
    assert.equal(p.streetcar.ticket, b.index)
    tick(1.467)
    if (a.index === b.index - 1) {
      tick(durationTo(p.streetcar.event, b) + 3.281, 0, 0, 20)
    } else {
      jumpLine(p)
      tick(1.489)
    }
    assert.equal(p.mode, 'walk')
    assert.equal(atIsland(p).stop, b)
    assert.equal(cardFor(p).metres - start, Math.round(modulo(b.s - a.s)))
    routes++
  }
console.log(routes, 'origin and destination pairs')
let worst = 0.0,
  err = 0.0,
  ride = 0
for (let hz of [19, 60, 144]) {
  resetPoint(p, platforms[0], 1, true)
  arrive(p, 3, platforms[0])
  lineAction(p).use()
  tick(1.51, 0, 0, hz)
  const q = p.streetcar
  p.yaw = p.heading
  p.pitch = 0
  const dt = 1 / hz
  for (let i = 0; i < schedule.period * hz; i++) {
    const prev = p.yaw
    p.now += dt
    syncRide(p, dt)
    checkWorld()
    streetcarCamera(p, v, camera, deltaAngle, yaw)
    const aim = v.set(0, 0, -1).applyQuaternion(camera.quaternion)
    const m = q.pose.matrix.elements
    err = max(err, hypot(aim.x - m[8], aim.y - m[9], aim.z - m[10]))
    worst = max(worst, abs(delta(p.yaw - prev)) / dt)
    ride++
  }
  console.log(hz, q.meters)
  assert.ok(abs(q.meters - circuit) < 0.002)
}
console.log({ ride, err, worst })
assert.ok(worst < 0.312 && err < 0.000001)
let late = 0
for (let d of platforms) {
  const leg = schedule.legs[d.index]
  for (let offset = 1.16; offset < leg.wait - 1.72; offset += 0.0841) {
    resetPoint(p, d, 1, true)
    const e = arrive(p, 3, d, offset)
    if (boarding(e)) {
      boardAt(p)
      tick(1.31, 0, 0, 37)
      assert.equal(p.streetcar.id, 3)
      late++
    }
  }
}
console.log(late, 'door closing tests')
