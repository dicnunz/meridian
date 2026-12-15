import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { boxwood, petals, spires } from '../src/borough/gardens/annuals.js'
import { datePalm } from '../src/borough/gardens/palms.js'
import { measure } from './gardens/shapes.js'
import { nursery } from '../src/borough/gardens/herbarium.js'
import { gardens, distance } from '../src/borough/gardens/plate.js'
import { railLocation } from '../src/borough/line.js'
import { contains, nearest } from '../src/borough/axis.js'
const { abs, min, max, hypot } = Math
for (let flower of [boxwood, petals, spires]) measure(flower, 4)
measure(datePalm, 3)
const { get, parks } = pavementCity(process.argv[2], process.argv[3])
let records = []
const start = performance.now()
const row = nursery(parks, null, records)
const duration = performance.now() - start
let height = 0,
  slope = 0,
  rail = 1e4,
  margin = 1e4,
  clear = 1e4,
  edge = 1e4,
  entries = 1e4,
  plants = 0
const tally = {},
  counts = {}
for (let { x, z, k, type, item } of records) {
  const p = gardens().byId.get(k)
  const q = [x, z]
  const [u, y, v, a, d, h, w, , du, dv, seed, f] = item
  plants++
  tally[type] = (tally[type] || 0) + 1
  counts[k] = 1 + (counts[k] || 0)
  assert(item.length === 12 && item.every(Number.isFinite))
  assert(d > 0.75 && d < 2.95 && h > 0.25 && h < 2.3 && w > 0.47 && w < 3.187)
  assert(f >= 0 && f <= 1 && seed >= 0 && seed <= 1)
  assert(contains(p.ring, q))
  rail = min(rail, railLocation([u, v]).d)
  margin = min(margin, nearest(p.limit, q).d)
  height = max(height, abs(y - get(u, v, -500)))
  slope = max(slope, abs(du), abs(dv))
  edge = min(edge, distance(parks.mask, p, x, z), distance(parks.mask, p, x, z, 1))
  const g = parks.plots.find((o) => o.p === p)
  for (let t of g.items) {
    clear = min(clear, hypot(x - t.x, z - t.z) - t.space)
    if (t.entry && t.type === 'bench') entries = min(entries, hypot(u - t.entry[0], v - t.entry[1]))
  }
}
console.log({ tally, plants, height, slope, rail, margin, clear, entries, edge, duration })
assert(rail > 8 && margin > 1.624 && edge > 0.362 && entries > 1.059 && clear > 0.075)
assert(slope < 0.088 && height < 0.024)
assert(Object.keys(counts).length === 20 && plants > 15800)

import { bell } from '../src/bell/survey.js'
import { lawnPieces, bunch } from '../src/borough/gardens/turf.js'
import { parkFooting } from '../src/borough/gardens/grove.js'
import { installTread, treadAt } from '../src/footfall.js'
installTread(parkFooting(parks))
const lawn = lawnPieces(parks)
let peak = 0,
  buried = 0,
  sample = 0
const sounds = {}
for (let [x, y, z, , s, , , , dx, dz] of lawn) {
  for (let i of [-1.359, 0, 1.359])
    for (let j of [-1.359, 0, 1.359]) {
      const X = x + i,
        Z = z + j,
        h = get(X, Z, -1000)
      const surface = treadAt({ y: h + 1.72 }, bell.x + X, bell.z + Z)
      sounds[surface] = 1 + (sounds[surface] || 0)
      if (surface !== 'grass') continue
      const error = y + dx * i + dz * j - h
      peak = max(peak, error)
      buried = min(buried, error)
      sample++
    }
}
console.log('Mowing patches', lawn.length, { peak, buried, sample, sounds })
assert(sample > 215000 && peak < 0.014)
assert(sounds.tile > 37800 && sounds.gravel > 24100)
for (let k of [0, 1, 2]) {
  const g = bunch(k)
  assert(g.index.array.every((i) => i < g.attributes.position.count))
  assert(g.attributes.position.array.every(Number.isFinite))
  console.log('Grass', k, g.index.count / 3)
}
