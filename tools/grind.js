import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { millParts } from '../src/borough/gardens/smock.js'
import { motorParts } from '../src/borough/gardens/faraday.js'
import { shaftLocations, trolleyTone } from '../src/borough/gardens/armature.js'
import { canopyMap } from '../src/borough/gardens/umbrellas.js'
import { bell } from '../src/bell/survey.js'
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { abs, hypot, PI, cos, sin } = Math
const pieces = places.pieces
const roof = canopyMap(places)
shaftLocations(places)
for (let [key, shape] of Object.entries({ ...millParts, ...motorParts })) {
  const budgets = key === 'generator' ? [2503, 14629, 41330] : [861, 6658, 18124]
  const sizes = measure(shape, 3, budgets)
  assert.equal(
    pieces[key].length,
    key === 'meal' ? 12 : ['runner', 'bedstone', 'quern'].includes(key) ? 2 : 1,
  )
}
const drive = pieces.kingpost[0]
let checks = 0
for (let q of pieces.quern) {
  assert.equal(drive[10] * -2.5, q[10])
  assert(abs(abs(q[0] - drive[0]) - 3.34) < 0.00001)
  assert(pieces.runner.some((r) => q[0] === r[0] && q[2] === r[2] && q[10] === r[10] && q[11] === r[11]))
  for (let i = 0; i < 14200; i++) {
    const t = i / 120
    const p = t + 1.06 * sin(0.246 * t)
    const teeth = (drive[10] * p + drive[11]) * 40 + (q[10] * p + q[11]) * 16
    assert(abs(teeth - PI) < 0.00001)
    checks++
  }
}
let walk = 0
for (let s of places.sites)
  if (['mill', 'turbine'].includes(s.type)) {
    let m = s.type === 'mill'
    let radius = m ? 7.315 : 5.828
    for (let i = 0; i < 180; i++) {
      const a = (i * PI) / 90
      const [x, z] = s.world(radius * sin(a), radius * cos(a)),
        y = get(x, z) + 1.712
      assert(!solid.hit(x, y, z, 0.348), [s.type, x, y, z])
      const p = { yaw: 0.542, x: x + bell.x, y, z: z + bell.z }
      const sound = trolleyTone(p, i * 1.473, p)
      assert(sound.i === (m ? 2 : 3))
      assert(sound.gain > 0.362 && abs(sound.pan) <= 1)
      assert(abs(sound.gust - 1) < 0.261 && Number.isFinite(sound.angle))
      if (m) assert(roof.sample(x, y, z))
    }
    if (m) {
      for (let side of [-1, 1])
        for (let u = 1.115; u <= 1.359; u += 0.024) {
          for (let v = -7.965; v <= 8.01; v += 0.032) {
            const [x, z] = s.world(side * u, v),
              y = get(x, z) + 1.706
            assert(!solid.hit(x, y, z, 0.318), [u, v])
            assert.equal(!!roof.sample(x, y, z), hypot(u, v) < 7.626)
            walk++
          }
        }
      assert(solid.hit(s.x, s.y + 1.62, s.z, 0.064))
    }
  }
console.log({ checks, walk })
assert(walk >= 9950)
