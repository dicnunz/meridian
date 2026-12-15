import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap } from '../src/land.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
import { between } from '../src/parkway/itinerary.js'
import { settleInto, placeCar } from '../src/parkway/pilot.js'
import { motoring } from '../src/parkway/surface.js'
import {
  changeSeat,
  leaveCoach,
  coachBoard,
  nextChange,
  riseUp,
  walkAisle,
  exterior,
  ticket,
} from '../src/parkway/windowSeat.js'
import { seatZ, freeSeats } from '../src/parkway/saloon.js'
import { highwaySeat, centreOfGrip } from '../src/borough/lakeside/acting.js'
import { Vector3, Matrix4 } from 'three'
import { hash } from '../src/land.js'
const id = 14
const size = 0.984 + 0.034 * hash(id, 1, 751)
const weight = size * (0.885 + 0.226 * hash(id, 42, 106))
const ob = {
  userData: { joints: Array.from({ length: 15 }, () => new Matrix4()) },
  scale: new Vector3(weight, size, weight),
}
const frame = { braking: 0.94, turn: 0, swing: 0.02 }
const d = { frame, face: id, z: 4.908, base: 1.18 }
let err = 0
for (let t = -0.85; t < 0.86; t += 0.009) {
  frame.turn = t
  highwaySeat(ob, d, t * 71)
  const row = []
  for (let k = 0; k < 2; k++) {
    const q = centreOfGrip(ob, k, new Vector3())
    const side = 2 * k - 1
    const angle = frame.turn + side * 0.279
    const h = 0.203 * side * Math.sin(angle),
      x = side * 0.203 * Math.cos(angle)
    row.push(q.distanceTo(new Vector3(x, 1.984 + h * 0.862 - d.base, 5.419 + h * 0.507 - d.z)))
  }
  err = Math.max(err, ...row)
}
assert(err < 1e-5)
assert.equal(new Set(freeSeats.map((_, i) => ticket(i))).size, 6)
for (let [i] of freeSeats) {
  const z = seatZ(i) + 0.206
  for (let k = 0; k < 8; k++) assert(Math.abs(z - 4.404 + k * 1.326) > 0.3)
}
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
rightOfWay(net)
let jumps = 0,
  services = 0,
  max = 0
for (let a of net.interchanges)
  for (let b of net.interchanges)
    if (b !== a) {
      const route = between(net, a.i, b.i)
      const p = { mode: 'drive', model: 3, v: 0, now: 0, driveCam: services % 4 }
      const view = p.driveCam
      settleInto(p, route)
      placeCar(p, p.cruise)
      coachBoard(p)
      assert(route.distance - p.cruise.plan.distance > 4)
      assert.equal(p.cruise.passenger.service, 17 + (p.cruise.passenger.vehicle % 4) * 38)
      for (let i = 0; i < exterior; i++) {
        assert.equal(p.cruise.passenger.seat, i)
        riseUp(p)
        for (let k = 0; k < 30; k++) walkAisle(p, Math.sin(i), Math.cos(k), 0.03)
        assert(p.cruise.passenger.standing)
        changeSeat(p)
      }
      assert(p.driveCam === 3)
      let count = 0
      while (!p.cruise.finished) {
        const x = p.x,
          z = p.z
        const start = p.cruise.travel
        assert(nextChange(p))
        assert(Math.hypot(wrap(p.x - x), p.z - z) > 10)
        assert.equal(motoring(p).r.id, p.cruise.plan.legs[p.cruise.index].id)
        assert(p.cruise.travel > start)
        assert(++count <= route.legs.length)
      }
      assert.equal(p.v, 0)
      assert(leaveCoach(p))
      assert.equal(view, p.driveCam)
      jumps += count
      max = Math.max(max, count)
      services++
    }
console.log({ services, jumps, max, err })
assert(services === 1560)
