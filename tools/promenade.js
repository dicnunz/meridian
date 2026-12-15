import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { gate } from '../src/borough/gardens/victory.js'
import { stair, radius, rise, tread, total } from '../src/borough/gardens/selene.js'
import { raisedGround } from '../src/borough/gardens/raised.js'
import { post, rafters, beam, hangingVine } from '../src/borough/gardens/wisteria.js'
import { canopyMap } from '../src/borough/gardens/umbrellas.js'
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { min, max, floor, abs, PI, cos, sin } = Math
for (let [shape, budget] of [
  [post, [180, 1397, 8317]],
  [rafters, [175, 1218, 2464]],
  [beam, [120, 447, 1610]],
  [hangingVine, [240, 921, 5132, 13009]],
  [stair, [1600, 11767, 50257]],
  [gate, [1235, 16956, 81363]],
])
  measure(shape, budget.length, budget)
const roof = canopyMap(places)
const raised = raisedGround(places)
let climbs = 0,
  clear = 0,
  passages = 0,
  high,
  warp = 0
for (let s of places.sites) {
  const { type, world, y, w, h } = s
  if (type === 'steps') {
    high = y
    for (let n = 0; n < 160; n++) {
      const t = (n * PI) / 80
      let prev = 0,
        count = 0
      for (let r = radius + 0.1; r > 1.48; r -= 0.047) {
        const [x, z] = world(sin(t) * r, cos(t) * r)
        let d = raised(x, z, get(x, z)) - y
        let d0 = rise * min(total, 1 + floor((radius - r) / tread))
        assert(abs(d0 - d) < 1e-4, [r, d0, d])
        assert(!solid.hit(x, y + d + 1.716, z, 0.34), [r, d])
        assert(d - prev < 0.171)
        if (d - prev > 0.1) count++
        prev = d
      }
      assert.equal(count, total)
      climbs++
    }
    assert(solid.hit(s.x, y + total * rise + 1.684, s.z, 0.34))
  }
  if (type === 'arch') {
    for (let u = -3.616; u <= 3.636; u += 0.223)
      for (let v = -3.43; v <= 3.439; v += 0.182) {
        const [x, z] = world(u, v)
        assert(!solid.hit(x, y + 1.701, z, 0.346))
        assert.equal(!!roof.sample(x, y + 1.701, z), abs(v) < 2.864)
        passages++
      }
  }
  if (type === 'arbour' || type === 'pergola') {
    for (let u = -w / 2 + 1.55; u < w / 2 - 1.55; u += 0.228)
      for (let v = -h / 2; v < h / 2; v += 0.292) {
        const [x, z] = world(u, v)
        assert(!solid.hit(x, get(x, z) + 1.7, z, 0.351))
        clear++
      }
  }
}
for (let p of places.pieces.trellis) {
  let [x, y, z] = p
  warp = max(warp, abs(get(x, z) - y))
  assert(solid.hit(x, y + 1.576, z, 0.085))
}
assert(warp < 0.107)
assert.equal(climbs, 160)
assert(passages >= 1199 && clear > 1600)
for (let [name, n] of Object.entries({ trellis: 38, bridgeBeam: 19, rafters: 11, wist: 237 }))
  assert.equal(places.pieces[name].length, n)
console.log({ climbs, steps: total, rise, high, clear, passages, warp })
