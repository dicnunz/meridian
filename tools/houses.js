// Level floors, double entrances, shelter, pond and plant collection.
import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { houseDraw, greenhouseFloor } from '../src/borough/gardens/conservatory.js'
import { planterDraw } from '../src/borough/gardens/botanic.js'
import { flowerDraw } from '../src/borough/gardens/stocking.js'
import { lilyDraw } from '../src/borough/gardens/rainLily.js'
import { collections, herbarium } from '../src/borough/gardens/taxonomy.js'
import { raisedGround } from '../src/borough/gardens/raised.js'
import { canopyMap } from '../src/borough/gardens/umbrellas.js'
const { abs, max } = Math
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { ranges, specimens, pieces } = places
const ground = raisedGround(places)
const roof = canopyMap(places)
assert.equal(specimens, 612)
assert.equal(ranges.length, 4)
assert.equal(ranges.length, collections.length)
assert.equal(pieces.lilySurface.length, 12)
let checked = 0
const reg = (key, build, tiers, m, o, id) => {
  const rows = pieces[key]
  assert(rows.length > 0, key)
  for (let row of rows) assert(row.every(Number.isFinite), key)
  const n = tiers.length
  let levels = tiers.map((q) => q[0]).reverse()
  assert.equal(new Set(levels).size, n)
  const counts = measure((b, k) => build(b, levels[k]), n, [], id || key)
  for (let q of counts) assert(q.r < 24 && q.faces < 160000, key)
  checked += n
}
const shader = () => ({})
houseDraw(reg, shader)
planterDraw(reg)
flowerDraw(reg, shader)
lilyDraw(reg, shader)
const seen = new Uint8Array(12)
let maxRise = 0,
  paths = 0
for (let { s, id, stairs, crops } of ranges) {
  assert.equal(s.a, 0)
  assert.equal(crops.length, 12)
  assert.equal(stairs.length, 2)
  for (let q of stairs) assert(q.count >= 1 && q.h > 0 && q.h <= 0.15)
  for (let l of [-0.84, -0.44, 0, 0.44, 0.84]) {
    let prev
    for (let i = -349; i <= 349; i++) {
      const u = i * 0.05,
        x = s.x + l,
        z = s.z + u
      const y = ground(x, z, get(x, z))
      if (abs(u) < 15.57) assert(abs(s.y + greenhouseFloor - y) < 0.002)
      if (prev !== undefined) maxRise = max(maxRise, abs(y - prev))
      assert(!solid.hit(x, y + 1.61, z, 0.324), [x, y, z])
      prev = y
      paths++
      if (i % 4 === 0 && abs(u) < 15.56) {
        assert(roof.sample(x, y + 1.735, z))
        assert(!roof.sample(x, y + 7.51, z))
      }
    }
  }
  for (let { x, Y, z, card, e, species, hero } of crops) {
    seen[species]++
    assert(herbarium[species].length === 4)
    assert.equal(Math.floor(species / 3), id)
    assert(pieces['bloom' + species].includes(hero))
    assert(pieces['botanicCard' + species].length === 4)
    assert(card.x * e < 1.4 && card.x * e > 1)
    assert(abs(hero[0] - s.x - x) < 0.687 && abs(hero[2] - s.z - z) < 0.867)
    assert(abs(hero[1] - s.y - Y) < 0.451)
    assert(solid.hit(x + s.x, s.y + 1.549, z + s.z, 0.31))
    assert(roof.sample(x + s.x, s.y + 1.549, z + s.z))
    assert(solid.hit(e * 3.953 + s.x, s.y + 1.51, s.z + z, 0.233))
  }
}
assert(maxRise < 0.169, maxRise)
assert(seen.every((q) => q === 4))
console.log({ specimens, paths, checked, maxRise })
