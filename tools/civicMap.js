import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { directoryOfHouses } from '../src/borough/suites/census.js'
import { shopList } from '../src/borough/stores/directory.js'
import {
  registerSurvey,
  boroughSheet,
  hitShop,
  containsParcel,
  livery,
} from '../src/borough/guides/paper.js'
import { projected } from '../src/borough/guides/engraving.js'
import { bell } from '../src/bell/survey.js'
const { parks, places, stock, doors, work } = pavementCity(process.argv[2], process.argv[3])
const directory = shopList({ ...work, doors }),
  rooms = directoryOfHouses(stock, directory)
registerSurvey(stock, parks, { directory, rooms }, places.fairfield, [])
const sheet = boroughSheet()
assert.equal(sheet.lots.length, 156)
assert.equal(sheet.roads.length, 370)
assert.equal(sheet.open.length, 939)
assert.equal(sheet.suites.length, 12)
assert.equal(sheet.courts.length, 2)
assert.equal(sheet.zones.length, 22)
assert.equal(sheet.buildings.length, 2291)
assert.equal(
  sheet.lots.reduce((v, l) => v + l.blocks.length, 0),
  2291,
)
assert.equal(
  sheet.lots.reduce((v, l) => v + l.forest.length, 0),
  1592,
)
assert.equal(sheet.map.size, 2291)
for (const b of sheet.buildings) {
  assert(containsParcel(b.roof, ...b.b), b.id)
  assert.equal(hitShop(...b.b), b.entry || null)
  if (b.entry) {
    assert.equal(b.entry.shopId, b.id)
    assert(livery[b.entry.trade])
  }
}
for (let r of sheet.roads) {
  assert(r.c.every(Number.isFinite))
  assert(Number.isFinite(r.theta))
  assert(r.points.length >= 2)
  for (let c of r.bridges) assert(c.p.every(Number.isFinite) && Number.isFinite(c.theta))
}
const w = 1228,
  h = 1303
for (const z of [8, 37, 51, 128, 256, 384, 512, 1024]) {
  const px = (x) => (0.5 + ((x - bell.x) * z) / (Math.PI * 30000)) * w
  const py = (v) => (0.5 + ((v - bell.z) * z) / 100000) * h
  const sheet = projected(px, py, z, w, h)
  assert(Math.abs(sheet.v) < 1e-7)
  assert(Math.abs(sheet.u) < 1e-7)
  assert(Math.abs(sheet.s - (z * w) / (Math.PI * 30000)) < 1e-6)
  assert.equal(sheet.active, z > 8)
}
console.log(
  'Street sheet ·',
  sheet.roads.length,
  'streets ·',
  sheet.lots.length,
  'lots ·',
  sheet.zones.length,
  'greens ·',
  sheet.open.length,
  'shop pins and footprint hits',
)
