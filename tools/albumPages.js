import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { flightOf } from '../src/borough/gardens/lepidoptera.js'
import { papillon } from '../src/borough/gardens/papillon.js'
import { macroPose, naturalists } from '../src/borough/gardens/macro.js'
import { readRegister, blankRegister, tally, catalogue } from '../src/borough/gardens/pressed.js'
import { stationList, nearestGame } from '../src/borough/gardens/pastimes.js'
import { bell } from '../src/bell/survey.js'
const { hypot, abs, min, max } = Math
const { places, solid } = pavementCity(process.argv[2], process.argv[3])
const { ranges, pieces } = places
measure(papillon, 3, [146, 1650, 11028])
naturalists(places)
assert.equal(pieces.glassWings.length, 48)
assert.equal(stationList().length, 48)
let tests = 0,
  peak = 0,
  rise = 0,
  low = Infinity,
  busiest = 0
for (let { id, crops, s } of ranges)
  for (let bed of crops) {
    const { perch, species, index } = bed
    const { x, y, z, row } = perch
    assert(pieces.glassWings.includes(row))
    assert.equal(row[8], id)
    assert(row.every(Number.isFinite))
    const q = stationList()[12 * id + index]
    assert.equal(q.bed, bed)
    const p = { mode: 'walk', x: q.at.x, z: q.at.z, y: s.y + 2.065 }
    assert.equal(nearestGame(p)?.pastime, q)
    assert(!solid.hit(q.x - bell.x, p.y, q.z - bell.z, 0.342))
    for (let i = 0; i < 620; i++) {
      const t = 1 + i * 0.0566,
        f = flightOf(perch, t)
      const h = f.y - s.y
      low = min(low, h)
      peak = max(peak, h)
      rise = max(rise, f.y - y)
      assert.equal(!!(f.air >= 0 && f.air <= 1), true)
      assert(h > 0.81 && h < s.canopy.at(f.x - s.x - bell.x, f.z - s.z - bell.z) - 0.125)
      const after = flightOf(perch, t + 0.004)
      const speed = hypot(after.x - f.x, after.y - f.y, after.z - f.z) / 0.004
      busiest = max(busiest, speed)
      for (let aspect of [0.4762, 1.62]) {
        const pose = macroPose(perch, t, { az: 0.19, el: 0.839, zoom: 2.55 }, 1, aspect)
        assert(pose.d >= 0.244 && pose.d <= 0.695)
        assert(pose.fov >= 17 && pose.fov <= 104)
        assert(abs(pose.d - hypot(pose.x - f.x, pose.y - f.y - 0.006, pose.z - f.z)) < 0.000001)
        assert.equal(pose.air, f.air > 0.23)
        tests++
      }
    }
  }
assert(busiest < 1.51)
const map = new Map()
const album = blankRegister()
const photo = 'data:image/jpeg;base64,cGhvdG8='
const store = (k, v) => map.set(k, v)
for (let j = 0; j < 12; j++) {
  const update = catalogue(album, j, photo, j % 2 === 0, store)
  assert(update.written && update.fresh && update.total === j + 1)
  assert.equal(update.visits, Math.floor(j / 2) + 1)
}
assert.deepEqual(
  album,
  readRegister((k) => map.get(k)),
)
assert(!tally(album).master)
for (let j = 0; j < 12; j++) {
  const u = catalogue(album, j, photo, true, store)
  assert(!u.fresh && u.written && u.total === 12)
  assert.equal(u.newFlight, j % 2 === 1)
}
assert(tally(album).master)
const failure = catalogue(album, 0, photo, false, () => {
  throw Error('Storage disabled')
})
assert(!failure.written && failure.master)
const broken = readRegister(() => JSON.stringify({ photo: 'javascript:alert(1)' }))
assert.deepEqual(broken, blankRegister())
assert.deepEqual(
  readRegister(() => {
    throw Error('Storage disabled')
  }),
  blankRegister(),
)
console.log({ tests, peak, rise, low, busiest, recorded: map.size })
