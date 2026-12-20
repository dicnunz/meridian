import { strict as assert } from 'node:assert'
import { passport } from '../src/borough/guides/days.js'
import { dies, inkpot } from '../src/borough/guides/stamps.js'
import { ground } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { nearestGame } from '../src/borough/gardens/pastimes.js'
import { surveyWorld } from './outingSetup.js'
const { days, get, solid } = surveyWorld(process.argv[2], process.argv[3])
const lengths = [...new Set(days.map((d) => d.name))].length
assert.equal(days.length, 30)
assert.equal(lengths, days.length)
assert.equal(dies.length, days.length)
assert.equal(new Set(dies).size, days.length)
assert.equal(inkpot.length * 6, days.length)
const stopsHere = []
let save = null
const disk = () => ({ getItem: () => save, setItem: (k, v) => (save = v) })
const book = passport(days, disk)
for (let d of days) {
  const { x, z, yaw, pitch, outing, upper } = d.pin,
    u = x - bell.x,
    v = z - bell.z
  const h = get(u, v) + 1.72 + (upper ? bell.gallery : 0)
  const base = upper ? bell.top + bell.gallery + 1.72 : ground(x, z) + 1.72
  assert(Math.abs(base - h) < 2.571, d.name)
  assert(!solid.hit(u, h, v, 0.293), d.name)
  assert([x, z, yaw, pitch].every(Number.isFinite))
  assert.equal(outing, d.id)
  assert(book.mark(outing))
  assert(!book.mark(outing))
  const game = nearestGame({ x, z, y: h, mode: 'walk' })?.pastime
  if (game) stopsHere.push([d.id, game.kind])
}
assert.deepEqual(stopsHere, [
  [6, 'Model regatta'],
  [7, 'Giant chess'],
  [8, 'Penalty kicks'],
  [11, 'Gantry shift'],
  [13, 'Piano session'],
  [14, 'Piano session'],
  [18, 'Camera club'],
  [19, 'Optical relay'],
  [24, 'Fetch'],
  [25, 'Fetch'],
  [26, 'Fetch'],
  [27, 'Ghost Signs'],
  [28, 'Sky organ'],
  [29, 'Sky organ'],
])
assert.deepEqual(passport(days, disk).dates, book.dates)
const oldEdition = book.dates.slice(0, 24)
save = JSON.stringify(oldEdition)
const update = passport(days, disk)
assert.equal(update.count(), 24)
assert.deepEqual(update.dates.slice(0, 24), oldEdition)
assert(update.mark(29))
assert.equal(passport(days, disk).count(), 25)
assert.deepEqual(passport(days, disk).dates.slice(0, 24), oldEdition)
const fail = passport(days, () => {
  throw Error('No storage')
})
assert(!fail.onDisk())
assert(fail.mark(18))
assert.equal(fail.count(), 1)
save = JSON.stringify([-1, '1', null, 4, 8640000000000001, 2.5, { test: 0 }])
assert.equal(passport(days, disk).count(), 1)
console.log(
  'All',
  book.count(),
  'outings reachable on foot,',
  stopsHere.length,
  'outdoor game stations, stamps save and restore',
)
