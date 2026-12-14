import assert from 'node:assert/strict'
import { R } from '../src/land.js'
import { onDeck } from '../src/decks.js'
import {
  cable,
  travelTime,
  totalTime,
  cablePose,
  alignCar,
  tramEnds,
  tramPins,
  tramLimit,
  leaveTram,
  boardTram,
  cabinWalk,
  tramStep,
  tramRecall,
  tramSeat,
  tramSeats,
  reserved,
  atTram,
} from '../src/zenith.js'
let height = 0,
  low = R,
  limit = 0,
  peak = 0,
  tested = 0,
  restored = 0
const cart = (c) => [(R - c.y) * Math.sin(c.x / R), -(R - c.y) * Math.cos(c.x / R), c.z]
const a = cart(alignCar(0)),
  b = cart(alignCar(1))
const error = (x, y) => Math.hypot(...x.map((v, i) => v - y[i]))
for (let i = 0; i <= 10000; i++) {
  const f = i / 10000,
    pose = alignCar(f)
  const actual = cart(pose)
  const goal = a.map((v, n) => v + (b[n] - v) * f)
  assert(error(goal, actual) < 0.00001)
  if (pose.y > height) height = pose.y
  if (pose.radius < low) low = pose.radius
}
assert(Math.abs(height - 10952.378) < 0.001)
assert(low > 3900)
for (let from = 0; from < 2; from++) {
  const p = { mode: 'walk', deck: tramEnds[from], dist: 0, x: tramPins[from].x, z: tramPins[from].z }
  assert.equal(atTram(p), from)
  assert(onDeck(p.deck, p.x, p.z))
  for (let x = 0; x < 19; x += 0.037) assert(onDeck(p.deck, p.deck.x - 60 - x, p.z))
  boardTram(p, from)
  for (let i = 0; i < tramSeats.length; i++) {
    if (reserved.includes(i)) continue
    const seat = tramSeats[i]
    p.tram.x = seat.s * 1.52
    p.tram.z = seat.z
    assert.equal(tramSeat(p), i)
    const clone = {}
    boardTram(clone, from, tramRecall(p))
    assert.equal(clone.tram.seat, i)
    assert(error(cart(p), cart(clone)) < 0.00001)
    assert.equal(tramSeat(p), -1)
    assert(cabinWalk(p.tram.x, p.tram.z))
  }
  let last = p.tram.pose
  for (let i = 0; p.tram; i++) {
    const rate = 120,
      omega = i / rate
    p.yaw += 0.005
    tramStep(p, 1 / rate, Math.sin(omega), Math.cos(omega * 0.671), i % 177 === 0, i % 911 > 811)
    if (!p.tram) break
    const { pose: state, h, x, z } = p.tram
    const accel = (state.speed - last.speed) * rate
    peak = Math.max(peak, Math.abs(accel))
    const speed = error(cart(state), cart(last)) * rate
    limit = Math.max(limit, speed)
    assert(Math.abs(speed - state.speed) < 0.014)
    assert(cabinWalk(x, z) && h >= 0 && h + 1.72 < 3.38)
    if (i % 17 === 0) {
      const clone = {}
      boardTram(clone, from, tramRecall(p))
      assert(Math.hypot(clone.tram.x - x, clone.tram.z - z) < 0.0001)
      assert(Math.abs(clone.tram.pose.f - state.f) < 1e-8)
      restored++
    }
    last = state
    tested++
    assert(i < (totalTime + 0.1) * rate)
  }
  assert.equal(atTram(p), 1 - from)
  boardTram(p, 1 - from)
  leaveTram(p)
  assert.equal(atTram(p), from)
}
assert(peak < 3 && limit < tramLimit + 0.0001)
console.log({ cable, travelTime, totalTime, height, low, limit, peak, tested, restored })
