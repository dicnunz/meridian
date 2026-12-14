import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { obstruction } from '../src/borough/enclosure.js'
import { Panels } from '../src/borough/panel.js'
import { raise } from '../src/borough/builders.js'
import { setbacks, topRing, floorRing, sunRoom } from '../src/borough/tier.js'
import { area, bounds } from '../src/borough/axis.js'
import { interior } from '../src/borough/surveyor.js'
import { sundialCentre } from '../src/borough/crowns.js'
setHeightMap(readFileSync(process.argv[2]))
const { blocks, stock } = titles()
for (let block of blocks) skin(block)
obstruction(stock)
const towers = stock.filter((b) => ['tower', 'wedge'].includes(b.type))
const base = new Panels(140000),
  trim = new Panels(140000),
  high = new Panels(180000)
let count = 0,
  steps = 0,
  record = -Infinity
for (let b of towers) {
  let ring = b.ring,
    last = 0
  for (let [stop, next] of setbacks(b)) {
    assert(stop > last, [b.lot, last, stop, next])
    if (next) {
      const q = floorRing(b, next)
      for (let p of q) assert(interior(ring, p, 0.002), [b.lot, stop, next, p])
      assert(area(q) < area(ring))
      ring = q
      steps++
    }
    last = stop
  }
  assert.equal(last, b.levels - 1)
  assert.deepEqual(ring, topRing(b))
  raise(base, trim, b, high)
  assert.deepEqual(b.crown, ring)
  assert(b.spire > b.top, [b.lot, b.spire])
  record = Math.max(record, b.spire)
  if (sunRoom(b))
    console.log(
      'Public terrace',
      b.spire,
      b.top,
      b.base,
      b.c,
      sundialCentre(b),
      bounds(ring),
      bounds(b.ring),
    )
  for (let p of b.groves) {
    assert(p[1] > b.base + b.lobby && p[1] < b.top + 0.47)
    assert(p[7] > 0 && p[7] < 12)
    assert(p.every(Number.isFinite))
    count++
  }
}
console.log('Pinnacles', towers.length, 'Terraces', steps, 'Greenery', count, 'Signal', record)
console.log('Triangles on towers only', base.m / 3, trim.m / 3, high.m / 3)
assert(towers.length === 47 && steps > 57)
assert(count > 640 && record > 240 && record < 252)
assert(base.m / 3 < 160000 && high.m / 3 < 186000)
