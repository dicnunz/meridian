import { strict as assert } from 'node:assert'
import { passport } from '../src/borough/guides/days.js'
import { dies } from '../src/borough/guides/stamps.js'
import { ground } from '../src/land.js'
import { pavementCity } from './footways/setup.js'
import { bell } from '../src/bell/survey.js'
import { surveyDays } from '../src/borough/guides/town.js'
import { inviteToPlay } from '../src/borough/gardens/warwick.js'
import { sitIn } from '../src/borough/gardens/invite.js'
import { rigging } from '../src/borough/gardens/loadmaster.js'
import { playStation, nearestGame } from '../src/borough/gardens/pastimes.js'
import { podiums } from '../src/borough/gardens/basin.js'
function sailHere(p) {
  playStation(
    p.basin,
    0,
    podiums[0][1] + 1.627,
    'Race sailboats',
    'Model regatta',
    'Rowing Basin',
    () => {},
    0,
    { range: 2.791 },
  )
}
import { fixtures } from '../src/borough/gardens/shootout.js'
import { setMarket } from '../src/borough/gardens/picnic.js'
import { goalEnd } from '../src/borough/gardens/penalty.js'
import { opticsAt } from '../src/borough/gardens/relay.js'
import { naturalists } from '../src/borough/gardens/macro.js'
import { shopList } from '../src/borough/stores/directory.js'
import { directoryOfHouses } from '../src/borough/suites/census.js'
import { platforms } from '../src/borough/line.js'
import { step } from '../src/borough/axis.js'
const { places, solid, doors, stock, work, get } = pavementCity(process.argv[2], process.argv[3])
for (let init of [inviteToPlay, sitIn, rigging, sailHere, opticsAt, naturalists, setMarket]) init(places)
fixtures({ ends: [goalEnd(places.pitch, -1), goalEnd(places.pitch, 1)] })
const directory = shopList({ ...work, doors })
const rooms = directoryOfHouses(stock, directory)
const stops = platforms.map((stop) => {
  let [x, z] = step(stop.p, stop.v, -8.028, 2.459)
  return { x: bell.x + x, z: bell.z + z, yaw: 0, pitch: 0 }
})
const days = surveyDays({ service: { directory, rooms }, stops, courts: places.fairfield })
const lengths = [...new Set(days.map((d) => d.name))].length
assert.equal(days.length, 24)
assert.equal(lengths, days.length)
assert.equal(dies.length, days.length)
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
])
assert.deepEqual(passport(days, disk).dates, book.dates)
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
