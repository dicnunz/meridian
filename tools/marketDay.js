import { strict as assert } from 'node:assert'
import { measure } from './gardens/shapes.js'
import { clockTower, hands } from '../src/borough/gardens/horloge.js'
import { hanging, asters, preserves } from '../src/borough/gardens/sundries.js'
import { canopy, kiosk, checkout } from '../src/borough/gardens/kiosk.js'
import { packFair } from '../src/borough/gardens/packing.js'
import { pitches, names } from '../src/borough/gardens/fair.js'
import { pavementCity } from './footways/setup.js'
const { parks, places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { abs, hypot, max, min } = Math
import { unpack, propNames } from '../src/packed.js'
import { marketModels } from '../src/market.js'
import { readFileSync } from 'node:fs'
const stock = Object.fromEntries([...marketModels, ...propNames].map((n, i) => [n, null]))
for (let [labels, file] of [
  [marketModels, 'market'],
  [propNames, 'props'],
])
  unpack(Uint8Array.from(readFileSync('assets/' + file + '.dat')), labels).forEach(
    (g, i) => (stock[labels[i]] = g),
  )
measure(clockTower, 3, [390, 7441, 17000])
measure(hands, 2, [80, 440])
measure(hanging, 3, [110, 680, 3680])
measure(asters, 3, [140, 601, 2300])
measure(preserves, 3, [45, 555, 1370])
for (let b of [canopy, kiosk]) measure(b, 3, [380, 2030, 4700])
measure(checkout, 3, [60, 68, 809])
let log = []
let packet = packFair(places.booths, (n) => stock[n], log)
const tallies = Object.fromEntries(Object.entries(places.pieces).map(([k, v]) => [k, v.length]))
console.log(tallies, {
  scans: log.length,
  heaps: packet.heaps.length,
  close: log.filter((x) => x.near).length,
})
let bad = 0,
  displayed = new Set()
for (let s of places.booths) {
  let [x, z] = s.clerk
  assert(solid.hit(x, s.h + 1.617, z, 0.232))
  for (let c of s.crates) {
    displayed.add(c.item)
    const [x, z] = s.pose(c.u, c.v)
    assert(solid.hit(x, s.h + 1.567, z, 0.244))
    for (let v of [2.2, 2.88]) {
      const p = s.pose(c.u, v)
      if (solid.hit(p[0], s.h + 1.574, p[1], 0.347)) bad++
    }
  }
}
console.log({
  bad,
  items: displayed.size,
  names: names.length,
  pitches: new Set(places.booths.map((s) => s.pitch)),
})

assert.equal(displayed.size, names.length)
assert.equal(places.booths.length, 36)
assert.equal(tallies.hands, 4)
assert.equal(tallies.crate, 144)
assert.equal(tallies.asters, 36)
assert.equal(new Set(places.booths.map((s) => s.pitch)).size, pitches.length)
assert.equal(bad, 0)
assert.equal(packet.order, log.length)
assert(packet.order > 4700 && packet.heaps.length === 57)
for (let { row, u, y, v, fit, scale, name, stand, near } of log) {
  assert(row.length === 12 && row.every(Number.isFinite))
  const s = places.booths[stand]
  const [handX, handZ] = s.hand([row[0], row[2]])
  assert(hypot(handX - u, handZ - v) < 1e-4)
  assert(abs(u) < 1.676 && abs(v) < 1.61)
  assert(abs(y + s.h - row[1]) < 1e-4)
  if (v < 0) {
    assert(y + fit[1] * scale < 2.483)
    if (y < 1.3) assert(y + fit[1] * scale < 1.389, name)
  } else {
    assert(y + fit[1] * scale < 1.522, name)
    if (near) assert(abs(v - 1.091) < 0.35)
  }
}
