import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { nearest } from '../src/borough/axis.js'
import { railLocation } from '../src/borough/line.js'
import { bankAt } from '../src/borough/gardens/grove.js'
import { publicPlaces, publicSeat } from '../src/borough/cornershop.js'
import { bell } from '../src/bell/survey.js'
const { parks, get, kit, solid } = pavementCity(process.argv[2], process.argv[3])
const { abs, min, max, round } = Math
publicPlaces(kit)
const count = {},
  bySquare = {}
let clear = Infinity,
  margin = Infinity,
  bank = Infinity,
  height = 0,
  visitors = 0,
  exercised = 0
let entries = 0
const identity = new Set()
for (let { p, roots, items } of parks.plots) {
  bySquare[p.id] = roots.length
  assert(roots.length > 0)
  for (let t of roots.concat(items)) {
    const [x, z] = t.p
    clear = min(clear, railLocation(t.p).d)
    margin = min(margin, nearest(p.limit, [t.x, t.z]).d)
    count[t.type] = (count[t.type] || 0) + 1
    assert(t.solid && t.row && t.row.length === 12 && t.row.every(Number.isFinite))
    assert(solid.hit(x, t.h + 1.53, z, 0.138))
    height = max(height, abs(t.h - get(x, z, -500)))
    if (t.radius) bank = min(bank, bankAt(parks.mask, p, t.x, t.z) - t.radius)
    if (!t.entry) continue
    entries++
    assert(!solid.hit(t.entry[0], t.h + 1.5, t.entry[1], 0.52))
    if (t.type === 'bench') {
      assert(!identity.has(t.id))
      identity.add(t.id)
      const q = { x: bell.x + t.entry[0], z: bell.z + t.entry[1], y: t.h + 1.691, mode: 'walk', yaw: -t.a }
      const match = publicSeat(q)
      assert.equal(match?.spot.street, t.id, 'A bench is inaccessible from the walk')
      exercised++
      if (t.row[10] < 0.289) visitors++
    }
  }
}
console.log({ count, bySquare, clear, margin, bank, height, entries, visitors, exercised })
assert(clear > 8.476 && margin > 3.2 && bank > 0.387)
assert(height < 0.004 && count.lamp >= 400 && exercised >= 288)
assert(count.tree > 1450 && count.palm >= 20)
