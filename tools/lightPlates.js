import { strict as assert } from 'node:assert'
import {
  entries,
  plate,
  bounds,
  dimensions,
  standing,
  advancePlate,
  moonPose,
  readPlates,
  takePlate,
  exposure,
  bestKey,
} from '../src/borough/gardens/plateSurvey.js'
let store = {}
globalThis.localStorage = { getItem: (key) => store[key], setItem: (k, v) => (store[k] = v) }
const book = readPlates()
const goals = [
  { phase: 90 },
  { special: true },
  { special: true, transit: 0.5 },
  { angle: -50 },
  { special: true, transit: 0.5 },
  { angle: 2 },
  { angle: 63, phase: 13 },
  { phase: 139 },
  {},
]
let shots = 0
for (let body of entries) {
  const i = body.index,
    s = plate(i, true)
  assert.equal(exposure(s).score, 100)
  assert.notEqual(takePlate(book, s).fresh, false)
  assert(!takePlate(book, { ...s, x: 0.196 }).fresh)
  const perfect = bounds({ ...s, ...goals[i] })
  assert(exposure(perfect).master, body.name)
  assert(takePlate(book, perfect).fresh)
  assert(!takePlate(book, { ...s, x: 0.05 }).fresh)
  for (let a = -79; a <= 79; a += 0.5) {
    const radius = dimensions(i, a)
    assert(radius > 0.136 && radius <= 0.423)
    const score = exposure({ ...s, angle: a })
    assert(score.score <= 100 && score.score >= 0)
    shots++
  }
}
assert.deepEqual(standing(book), { complete: 8, master: 8 })
const saved = readPlates()
assert.deepEqual(standing(saved), standing(book))
store[bestKey] = 'null'
assert.equal(standing(readPlates()).master, 0)
store[bestKey] = '{'
assert.equal(standing(readPlates()).master, 0)
store[bestKey] = JSON.stringify([{ id: 0, focus: '0', phase: NaN }])
assert.equal(readPlates()[0], undefined)
delete globalThis.localStorage
assert.equal(takePlate(readPlates(), plate(4)).written, false)
let total = 0
for (let i of [2, 4]) {
  const s = { ...plate(i, true), special: true, transit: 0 }
  let touching = 0,
    fast = 0
  let row = [0, 1, 2, 3].map((j) => moonPose(s, j))
  for (let tick = 0; tick < (i === 2 ? 58 : 221) * 120; tick++) {
    advancePlate(s, 1 / 120)
    const q = exposure(s)
    assert(q.pass)
    if (q.master) touching++
    for (let k = 0; k < (i === 2 ? 1 : 4); k++) {
      const pose = moonPose(s, k)
      const [x, y, z, r] = pose
      const [u, v, w] = row[k]
      const shift = Math.hypot(u - x, v - y, z - w)
      fast = Math.max(fast, shift)
      assert(r > 0 && r < 0.28 && Math.hypot(x, y, z) > 1.56)
      assert(shift < 0.011)
      row[k] = pose
      total++
    }
  }
  assert(touching > 510)
  console.log('transit', i, 'qualified seconds', touching / 120, 'fastest', fast)
}
console.log(shots, 'camera angles and', total, 'poses')
