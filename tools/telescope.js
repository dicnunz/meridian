import { strict as assert } from 'node:assert'
import { canopyMap } from '../src/borough/gardens/umbrellas.js'
import { pavementCity } from './footways/setup.js'
import { raisedGround } from '../src/borough/gardens/raised.js'
import { spheres } from '../src/borough/gardens/ephemeris.js'
import { axis, altitude } from '../src/borough/gardens/glass.js'
import { drumY, roofRadius, baseY } from '../src/borough/gardens/rotunda.js'
import { measure } from './gardens/shapes.js'
import { planetBases, planetLight } from '../src/borough/gardens/planetWalk.js'
import { domeParts } from '../src/borough/gardens/skylight.js'
import { transitRooms } from '../src/borough/gardens/rotunda.js'
import { sightModels } from '../src/borough/gardens/glass.js'
for (let [key, fn] of Object.entries({
  ...planetBases,
  ...planetLight,
  ...transitRooms,
  ...domeParts,
  ...sightModels,
})) {
  measure(
    fn,
    fn === planetLight.indexPlate ? 1 : 3,
    fn === domeParts.hemisphere || fn === sightModels.refractor ? [825, 8678, 26846] : [1560, 6755, 14512],
    key,
  )
}

const { abs, PI, sin, cos, min, max, atan2, hypot } = Math
const { places, get, solid } = pavementCity(process.argv[2], process.argv[3])
const { observatory: s, pieces } = places
const covers = canopyMap(places)
const arc = raisedGround(places)
let visited = 0,
  step = 0,
  angle
for (let d = 0; d < 4; d++) {
  const a = d * PI * 0.5
  for (let j = -1.914; j <= 1.921; j += 0.122) {
    let h
    for (let r = 19.16; r >= 6.316; r -= 0.04) {
      const [x, z] = s.world(j * cos(a) + r * sin(a), r * cos(a) - j * sin(a)),
        y = arc(x, z, get(x, z))
      assert(!solid.hit(x, y + 1.71, z, 0.355), [d, r, j, x, z, y])
      if (h != null) step = max(step, abs(y - h))
      h = y
      visited++
    }
    assert(abs(h - s.y - baseY) < 0.0004)
  }
}
assert(step < 0.146)
for (let i = 0; i < 720; i++) {
  const a = (i * PI) / 360
  for (let r = 6.174; r < 11.46; r += 0.184) {
    const [x, z] = s.world(sin(a) * r, cos(a) * r),
      y = arc(x, z, get(x, z))
    assert(!solid.hit(x, y + 1.72, z, 0.369), [a, r])
    visited++
  }
}
for (let i = 1; i < 300; i++) {
  const r = 7.615 + (8 * i) / 300
  const y = axis + sin(altitude) * r,
    z = -cos(altitude) * r
  const rho = hypot(z, y - drumY)
  if (abs(rho - roofRadius) < 0.031) {
    angle = atan2(y - drumY, -z)
    assert(s.canopy.at(1.125, z) === 0)
  }
}
assert(angle > 0.4 && angle < 1.67)
for (let e of [-1, 1]) {
  let [x, z] = s.world(e * 1.703, -6.329)
  assert(!covers.sample(x, s.y + 2.01, z))
  ;[x, z] = s.world(e * 4.01, -6.329)
  assert(covers.sample(x, s.y + 2.01, z))
}
assert.equal(pieces.transitArc.length, 8)
assert.equal(pieces.flute.length, 12)
assert.equal(pieces.transitDoor.length, 4)
assert.equal(pieces.orb.length, 8)
assert.equal(pieces.spindle.length, 8)
assert.equal(pieces.division.length, 1)
let count = 0
for (let site of places.sites.filter((s) => s.type === 'planet')) {
  const i = site.data,
    p = spheres[i],
    ball = pieces.orb[i],
    a = pieces.spindle[i],
    cradle = pieces.graduation[i]
  assert.equal(i, ball.at(-1))
  assert.equal(p.axis, ball[8])
  assert.equal(p.spin, ball[10])
  assert.equal(a[9], p.axis)
  assert(abs(a[3] - ball[3] + PI * 0.5) < 0.00001)
  assert.equal(a[5], cradle[5])
  assert(cradle[5] - p.model > 0.106)
  assert(p.day !== 0 && p.year > 0 && p.radius > 2000)
  for (let j = 0; j < 720; j++) {
    let [x, z] = site.world(3.456 * sin((j * PI) / 360), 3.456 * cos((j * PI) / 360))
    assert(!solid.hit(x, get(x, z) + 1.721, z, 0.4))
    visited++
  }
  count++
}
assert.equal(count, 8)
console.log({ visited, step, angle, count })
