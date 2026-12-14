import assert from 'node:assert/strict'
import { C, X, Z, shift, wrap, rng } from '../src/land.js'
import { itinerary, roadPoint, gapToEnd, roadAngle } from '../src/network.js'
const random = rng(76238)
const rnd = (n) => (random() - 0.5) * n
const node = (i, j) => ({ x: wrap(i * X + shift(j * Z)), z: j * Z })
let journeys = 0,
  refused = 0,
  joins = 0,
  shortest = 1e8,
  longest = 0,
  pickup = 0,
  walk = 0,
  samples = 0,
  over = 0
for (let k = 0; k < 12000; k++) {
  let a, b
  if (k < 3900) {
    a = node(Math.floor(rnd(64)), Math.trunc(rnd(63)))
    b = node(Math.floor(rnd(64)), Math.trunc(rnd(63)))
  } else if (k < 8400) {
    a = { x: rnd(C), z: rnd(99920) }
    b = { x: rnd(C), z: rnd(99920) }
  } else if (k < 10900) {
    a = node(Math.trunc(rnd(64)), Math.trunc(rnd(63)))
    a.x = wrap(a.x + rnd(100))
    a.z += rnd(100)
    b = { x: wrap(a.x + rnd(4100)), z: Math.min(49900, Math.max(-49900, a.z + rnd(4100))) }
  } else {
    a = node(31, Math.floor(rnd(55)))
    b = node(-31, Math.floor(rnd(55)))
  }
  const w = itinerary(a, b)
  if (!w) {
    refused++
    assert(Math.hypot(wrap(a.x - b.x), a.z - b.z) < 500)
    continue
  }
  const dx = wrap(b.x - a.x),
    dz = b.z - a.z
  if (w.total > Math.hypot(dx, dz) * 2 + 3170) {
    over++
    if (over < 3) console.log('Unexpected detour', a, b, w)
  }
  const legs = w.legs
  pickup = Math.max(pickup, w.pick)
  walk = Math.max(walk, w.walk)
  shortest = Math.min(shortest, w.total)
  longest = Math.max(longest, w.total)
  let travelled = 0
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i]
    assert(Number.isInteger(leg.index))
    assert(leg.along || Math.abs(leg.index) <= 31)
    assert.equal(travelled, leg.start)
    assert.equal(Math.sign(leg.to - leg.from), leg.dir)
    let last = Infinity
    for (let k = 0; k <= 32; k++) {
      const u = leg.from + ((leg.to - leg.from) * k) / 32
      const sample = roadPoint(leg, u)
      const gap = gapToEnd(leg, sample)
      if (!k) assert(Math.abs(gap - leg.length) < 0.00001)
      assert(gap < last && gap > -0.00001)
      last = gap
      assert(Number.isFinite(roadAngle(leg, u)))
      samples++
    }
    assert(last < 0.00001)
    if (i) {
      const prev = legs[i - 1],
        a = roadPoint(prev, prev.to, 0),
        b = roadPoint(leg, leg.from, 0)
      assert(prev.along !== leg.along)
      assert(Math.hypot(wrap(b.x - a.x), b.z - a.z) < 0.00001)
      const change = roadAngle(leg, leg.from) - roadAngle(prev, prev.to)
      assert.equal(prev.turn, Math.sign(Math.sin(change)))
      joins++
    }
    travelled += leg.length
  }
  assert.equal(w.total, travelled)
  journeys++
}
console.log({ journeys, refused, joins, shortest, longest, pickup, walk, samples, over })
assert(journeys > 11600)
assert(walk < 919 && pickup < 922)
assert.equal(over, 0)
