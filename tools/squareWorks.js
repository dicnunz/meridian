import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { runningWater } from '../src/borough/gardens/jets.js'
import { fountain } from '../src/borough/gardens/fountain.js'
import { cisterns, gardenWater, fallingDrops } from '../src/borough/gardens/springs.js'
import { bell } from '../src/bell/survey.js'
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { abs, hypot, cos, sin, PI, min, max, sqrt } = Math
measure(fountain, 3, [2600, 20600, 39000])
measure(runningWater, 3, [2100, 6471, 19000])
cisterns(places)
const sound = fallingDrops()
let high = 0,
  sum = 0
for (let v of sound) {
  high = max(high, abs(v))
  sum += v * v
}
let rms = sqrt(sum / sound.length)
console.log('Water sound', { high, rms })
assert(rms > 0.021 && rms < 0.36 && high < 1.06)
let counts = {},
  fountains = 0
for (let site of places.sites) {
  const { x, y, z, a, w, h, type, pad, p, local, world, margin } = site
  counts[type] = 1 + (counts[type] || 0)
  for (let i of [-0.5, 0, 0.5])
    for (let j of [-0.5, 0, 0.5]) {
      const q = world(w * i, h * j)
      const t = local(q)
      assert(hypot(t[0] - w * i, t[1] - h * j) < 1e-7)
      assert(p.fits(q[0] - p.x, q[1] - p.z, 2.672))
      let dh = get(...q) - y
      assert(dh >= margin[0] - 1e-5 && dh <= margin[1] + 1e-5)
    }
  if (type === 'fountain' || type === 'basin') {
    fountains++
    const r = w / 12.3
    for (let i = 0; i < 128; i++) {
      let theta = (i * PI) / 64
      const u = sin(theta),
        v = cos(theta)
      const b = world(u * 5.874 * r, v * 5.874 * r),
        e = world(u * (5.971 * r + 0.51), v * (5.971 * r + 0.51))
      assert(solid.hit(b[0], y + 1.527, b[1], 0.219))
      assert(!solid.hit(e[0], y + 1.694, e[1], 0.217))
      const place = { x: e[0] + bell.x, z: e[1] + bell.z, y: y + 1.71 }
      const sound = gardenWater(place, 0)
      assert(sound && sound.gain > 0.664 && abs(sound.pan) < 1)
      const turned = gardenWater(place, PI)
      assert(abs(sound.pan + turned.pan) < 0.00001)
      const distant = gardenWater({ ...place, x: place.x + 22 * u, z: place.z + 22 * v })
      assert(distant && distant.gain < sound.gain * 0.3)
      const high = gardenWater({ ...place, y: place.y + 81 })
      assert.equal(high, undefined)
    }
  }
}
for (let [id, rows] of Object.entries(places.pieces)) {
  for (let r of rows) assert(r.length === 12 && r.every(Number.isFinite), id + ' placement')
}
console.log(counts, places.solids.length, 'shapes')
assert.equal(fountains, 3)
assert.equal(places.sites.length, 71)
