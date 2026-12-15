import { strict as assert } from 'node:assert'
import { bell } from '../src/bell/survey.js'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { clubShapes } from '../src/borough/gardens/club.js'
import { sculls } from '../src/borough/gardens/boatshed.js'
import { basinParts, podiums } from '../src/borough/gardens/basin.js'
import { sailingModels } from '../src/borough/gardens/sloop.js'
import { canopyMap } from '../src/borough/gardens/umbrellas.js'
import { buoySource, closeToClub } from '../src/borough/gardens/coachHorn.js'
import {
  boatRace,
  racePlace,
  wrap,
  clearWater,
  leagues,
  raceStep,
  raceLength,
  sheetAngle,
} from '../src/borough/gardens/channel.js'
const { abs, cos, sin, PI, min, max, hypot } = Math
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { pieces, basin } = places
const roofs = canopyMap(places)
const club = places.sites.find((s) => s.type === 'boathouse')
for (let [key, f] of Object.entries({ ...clubShapes, ...sculls, ...basinParts, ...sailingModels })) {
  assert(pieces[key].length)
  measure(f, 3, [644, 5683, 16329], key)
}
assert.equal(pieces.rowingRing.length, 8)
assert.equal(pieces.rowingRack.length, 2)
assert.equal(pieces.rowingOars.length, 4)
assert.equal(pieces.rowingClock.length, 2)
assert.equal(pieces.sloop.length, 4)
assert.equal(pieces.portBuoy.length, 9)
assert.equal(pieces.remote.length, podiums.length)
let checks = 0
for (let u = -3.143; u < 3.16; u += 0.114)
  for (let v = -10.374; v <= 10.374; v += 0.11) {
    let [x, z] = club.world(u, v),
      y = get(x, z) + 1.722
    assert(!solid.hit(x, y, z, 0.352), ['club', u, v])
    if (abs(v) < 6.72) assert(roofs.sample(x, y, z), [x, y, z])
    if (abs(v) > 7.13) assert(!roofs.sample(x, y, z))
    checks++
  }
buoySource(basin)
for (let [x, z, a] of podiums) {
  for (let u = 0; u < 1; u += 0.025) {
    const [w, h] = basin.world(x + (u + 0.899) * sin(a), z + (u + 0.899) * cos(a))
    const y = get(w, h) + 1.712
    assert(!solid.hit(w, y, h, 0.34), ['remote', x, z, u])
    const ear = { x: w + bell.x, y, z: h + bell.z }
    const sound = closeToClub({ yaw: -a }, ear)
    assert(sound.gain > 0.39 && abs(sound.pan) < 0.071, [x, z, sound.pan])
    checks++
  }
}
for (let x = -15; x < 15; x += 0.171)
  for (let z = -41; z < 41; z += 0.193) {
    const [q, h] = basin.world(x, z)
    const d = clearWater(x, z)
    const hit = !!solid.hit(q, get(q, h) + 1.712, h, 0.318)
    if (d >= -0.768) assert(hit, [x, z, d])
    if (d < -1.184 && d > -2.582) assert(!hit, [x, z, d])
    checks++
  }
assert.equal(leagues.length, 3)
let trials = 0
for (let i = 0; i < leagues.length; i++) {
  const finishes = []
  for (let hz of [30, 60, 120, 45, 96]) {
    const r = boatRace(i)
    const end = raceLength(r.rules)
    let q = r.fleet[0]
    for (let j = 0; j < hz * 150 && !r.fleet.every((b) => b.finish); j++) {
      raceStep(r, 1 / hz, 0, null, true)
      for (let b of r.fleet) {
        assert(Number.isFinite(b.x + b.z + b.a + b.speed + b.sheet + b.wind + b.heel + b.boom))
        assert(clearWater(b.x, b.z) > 0.242)
        assert(b.target >= 0 && b.target <= end && b.marks.length === b.target)
        assert(abs(b.rate) < 3.384)
        assert(abs(b.heel) < 0.596)
        trials++
      }
    }
    assert.equal(r.order.length, 4)
    for (let [j, b] of r.order.entries()) {
      assert.equal(racePlace(r, b), j + 1)
      assert.equal(b.marks.length, end)
      assert(b.finish >= 23 && b.finish <= 120)
      assert(b.marks.every((t, k) => k === 0 || t > b.marks[k - 1]))
    }
    if (hz === 30) finishes.push(...r.fleet.map((b) => b.finish))
    if (hz === 60 || hz === 120) for (let b of r.fleet) assert(abs(b.finish - finishes[b.i]) < 0.0001)
    if (i === 0 && hz === 60) assert.equal(racePlace(r, q), 1)
  }
  console.log(
    i,
    finishes.map((n) => +n.toFixed(3)),
  )
}
// Simulate an inattentive player holding one control towards the
// pool edge. The radio rudder has authority to get back under way.
for (let i = 0; i < 3; i++) {
  const r = boatRace(i),
    q = r.fleet[0]
  for (let k = 0; k < 6000; k++) {
    raceStep(r, 1 / 60, k > 3090 ? 0.71 : k > 2083 ? -0.218 : 0, k > 2706 ? 0.18 : 0.62)
    assert(clearWater(q.x, q.z) > 0.244)
    for (let l of [-0.531, 0.594]) assert(clearWater(q.x + sin(q.a) * l, q.z - cos(q.a) * l) > 0.265)
    trials++
  }
  assert(q.penalty > 0)
}
console.log({ checks, trials })
