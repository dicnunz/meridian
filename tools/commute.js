import assert from 'node:assert/strict'
import { cabins, available, passengers } from '../src/commute.js'
import {
  rings,
  headAt,
  board,
  ride,
  seat,
  sitAboard,
  trackSpeed,
  coachHeight,
  trackTrain,
} from '../src/transit.js'
import { wrap, C, R } from '../src/land.js'
import fs from 'node:fs'
let spots = 0,
  people = 0,
  intervals = 0,
  seams = 0,
  trips = 0
const views = []
function capture(p, yaw = p.yaw, pitch = p.pitch, hour = 13.21) {
  const name = 'crown' + views.length
  views.push({
    name,
    clock: p.now,
    p: { ...p, rail: { ...p.rail }, yaw, pitch },
    settings: { scale: '1', weather: 0, hour, fov: 72 },
  })
}
assert.equal(cabins.length, 40)
const passengersPerCar = cabins.filter((c) => c.passenger).length
for (let line = 0; line < 4; line++)
  for (let dir of [-1, 1]) {
    const p = { x: dir * (C * 0.5 - 12), y: 0, z: rings[line], now: 8.691, yaw: dir * 1.57 }
    board(p, { dir, line })
    assert.equal(p.mode, 'rail')
    assert.equal(p.rail.dir, dir)
    const r = p.rail
    const snap = line === 3 && dir === 1
    if (snap) capture(p)
    for (let i = 0; i < 4; i++) {
      seat(p)
      if (r.seated) assert.equal(cabins[r.seatNumber].passenger, 0)
      if (snap) capture(p)
    }
    for (let chair of cabins) {
      r.forward = chair.forward
      r.side = chair.aisle
      ride(p, 0, 0, 0, false)
      if (chair.passenger) {
        people++
        assert.notEqual(available(p)?.number, chair.number)
        continue
      }
      assert.equal(available(p)?.number, chair.number)
      assert(sitAboard(p))
      assert.equal(r.seatNumber, chair.number)
      assert(r.seated)
      assert(p.y > coachHeight + 1.25 && p.y < coachHeight + 1.5)
      if (snap && [1, 4, 11, 19, 21, 27, 37].includes(chair.number)) {
        capture(p, p.yaw, -0.178)
        capture(p, (dir * Math.PI) / 2 + (chair.end === 1 ? Math.PI : 0), -0.184, 21.33)
      }
      assert(sitAboard(p) && !r.seated)
      assert.equal(r.side, chair.aisle)
      assert.equal(r.forward, chair.forward)
      assert(sitAboard(p))
      ride(p, 1 / 60, 0.01, 0.02, false)
      assert(!r.seated)
      assert(Math.abs(r.side - chair.aisle) < 0.005)
      spots++
    }
    if (snap) {
      for (let [f, s, a, pitch, h] of [
        [16.5, 0.07, Math.PI, 0.017, 14.62],
        [-9.3, -0.18, 0, -0.065, 20.12],
        [-1.48, 1.25, 1.12, -0.21, 15.33],
        [-8.7, -4.85, -2.37, -0.136, 15.61],
        [-16.21, -3.71, Math.PI, 0.169, 12.67],
      ]) {
        r.forward = f
        r.side = s
        ride(p, 0, 0, 0, false)
        capture(p, (dir * Math.PI) / 2 + a, pitch, h)
      }
    }
    r.head = dir * (C * 0.5 - 31)
    r.forward = 12.7
    r.side = 0
    p.vx = p.vz = 0
    const start = r.head
    for (let t = 0; t < 24000; t++) {
      p.now += 1 / 20
      const lastX = p.x
      ride(p, 1 / 20, 0, 0, false)
      if (Math.abs(lastX - p.x) > 0.9 * C) seams++
      assert(Math.abs(wrap(start + (dir * (t + 1) * trackSpeed) / 20 - r.head)) < 1e-5)
      if (t < 18 || t % 137 === 0) {
        let count = 0
        passengers(
          p,
          p.now,
          {
            place(_, x, z, time, id, angle, rate, pose) {
              assert(Math.abs(x - p.x) < 33 && Math.abs(z - p.z) < 6.5)
              assert.equal(pose.base, coachHeight)
              count++
            },
          },
          p.x + wrap(r.head - p.x),
          coachHeight,
        )
        assert.equal(count, passengersPerCar)
      }
      intervals++
    }
    r.head = headAt(p.x, dir, p.now)
    trackTrain(p)
    const initial = p.now
    for (let j = 0; j < 12000; j++) {
      p.now = initial + 0.1 * (j + 1)
      p.x = wrap(p.x + (p.vx * 0.1 * R) / (R - p.y))
      assert(Math.abs(wrap(p.x - headAt(p.x, dir, p.now)) - dir * 62.15) < 0.0005)
      assert(p.y > 1079 && Math.abs(p.z - rings[line]) < 0.1)
    }
    board(p, p.cruise.train)
    assert.equal(p.rail.dir, dir)
    assert.equal(p.rail.line, line)
    trips++
  }
console.log({
  passengersPerCar,
  placesPerCar: cabins.length - passengersPerCar,
  spots,
  people,
  intervals,
  seams,
  trips,
})
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ w: 1064, h: 616, views }, null, 2))
