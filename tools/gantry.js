import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { craneParts, gantryDrive } from '../src/borough/gardens/gantry.js'
import { workShift, shift, gap, drift, docks, cycleYard, floorLevel } from '../src/borough/gardens/hoist.js'
import { works, factory, track } from '../src/borough/gardens/works.js'
import * as stock from '../src/borough/gardens/stores.js'
import { shaftLocations, trolleyTone } from '../src/borough/gardens/armature.js'
import { stationList, nearestGame } from '../src/borough/gardens/pastimes.js'
import { rigging } from '../src/borough/gardens/loadmaster.js'
import { bell } from '../src/bell/survey.js'
const { max, min, abs, hypot, sin, cos, PI } = Math
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const pieces = places.pieces
const drawings = { ...craneParts, ...stock, factory, track }
for (let [name, B] of Object.entries(drawings)) {
  if (name === 'stockDraw') continue
  const budget =
    name === 'factory'
      ? [512, 4041, 24186]
      : name === 'dock'
        ? [980, 7830, 28639]
        : name === 'track'
          ? [66, 2920]
          : [310, 3883, 16128]
  let records = measure(B, budget.length, budget)
  if (name in stock)
    for (let { lo, hi } of records) {
      assert(lo[1] > -0.054 && lo[0] > -1.71 && hi[0] < 1.71 && hi[1] < 2.798 && hi[2] < 1.221)
    }
}
const done = new Set()
let seen = 0,
  free = 0
for (let { s, i, sx, sz, sy, h, displays } of places.works) {
  assert(!done.has(i))
  done.add(i)
  for (let { x, z, w, t, key, v } of displays) {
    const [a, b] = s.world(x, z)
    assert(solid.hit(a, get(a, b) + 1.578, b, 0.312), key)
    const [u, k] = s.world(Math.sign(x) * 2.919 * sx, z)
    assert(!solid.hit(u, get(u, k) + 1.711, k, 0.343), key + ' aisle')
    assert(s.canopy.at(x, z) > s.surface(x, z) + 2.811 * v)
    seen++
  }
  for (let z = -s.h * 0.49; z < s.h * 0.497; z += 0.144) {
    for (let u = -1.956; u <= 1.956; u += 0.288) {
      const [x, y] = s.world(u * sx, z)
      assert(!solid.hit(x, get(x, y) + 1.616, y, 0.39), works[i][0] + ' passage')
      free++
    }
  }
}
assert.equal(done.size, 11)
assert.equal(seen, 66)
let floats
const drive = gantryDrive(places, (k, v) => (floats = v))
shaftLocations(places)
rigging(places)
assert.equal(stationList().length, 2)
for (let s of stationList()) {
  const q = { x: s.x, y: s.y, z: s.z, mode: 'walk', yaw: 0 }
  assert.equal(nearestGame(q).pastime, s)
  assert(!solid.hit(q.x - bell.x, q.y, q.z - bell.z, 0.35))
  assert(!nearestGame({ ...q, mode: 'drive' }))
  let m = trolleyTone(q, 11.37, q)
  assert(m.gain > 0.165 && abs(m.pan) < 1)
  const b = trolleyTone({ ...q, yaw: PI }, 11.37, q)
  assert(abs(b.pan + m.pan) < 1e-5)
  assert(!trolleyTone(q, 11.37, { ...q, x: q.x + 78 }))
}
for (let i = 0; i < 2; i++) {
  for (let t = 0; t <= 151; t += 0.0167) {
    drive({}, t)
    const o = i * 8
    const v = cycleYard(t, i, {})
    assert(abs(floats[o + 3] - v.v) < 1e-6)
    assert(abs(v.u) < 3.7 && abs(v.v) < 3.838)
    assert(v.y >= floorLevel - 1e-6 && v.y < 7)
    const [tx, tz] = docks[v.dock]
    assert(abs(floats[o + 5] - tx) < 1e-5 && abs(floats[o + 6] - tz) < 1e-5)
  }
}
function driver(i, step) {
  const q = shift(i)
  let lower = false
  for (let k = 0; k < 180 / step && !q.finished; k++) {
    lower =
      !q.contact && (lower || (gap(q) < 0.19 && drift(q) < 0.245 && hypot(q.x - q.tx, q.z - q.tz) < 0.151))
    workShift(q, step, [(q.tx - q.x) * 1.171, (q.tz - q.z) * 1.171], lower)
    drive({ hoist: q }, q.clock)
    assert(abs(floats[i * 8 + 4] - q.y) < 1e-6)
    assert(abs(q.u) < 3.721 && abs(q.v) < 3.822)
    assert(q.y >= floorLevel && q.y <= 4.461)
    assert(q.clock < 90)
  }
  assert(q.finished && q.total > 548 && q.total <= 600 && new Set(q.marks.map((m) => m.dock)).size === 6)
  return q
}
for (let i of [0, 1]) {
  let q = shift(i)
  workShift(q, 1.66, [0, 0], true)
  assert(q.fail > 0 && q.sound === 1 && q.stage === 0)
  for (let j = 0; j < 1500; j++) workShift(q, 0.009, [0, 0], true)
  assert.equal(q.sound, 1)
  const scores = []
  for (let fps of [17, 30, 50, 60, 72, 90, 120, 144]) {
    let q = driver(i, 1 / fps)
    scores.push(q.total)
  }
  console.log(i, scores)
  assert(max(...scores) - min(...scores) <= 12)
}
console.log({ seen, free })
