import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { hikePose, faceTrail } from '../src/hiking.js'
import { bell } from '../src/bell/survey.js'
import { action } from '../src/bell/actions.js'
import { lounge, guestSeat } from '../src/bell/market/seating.js'
import { tasting, menu, counterSample } from '../src/bell/market/taste.js'
import { serve } from '../src/bell/market/serving.js'
import { hallPt, counters } from '../src/bell/market/address.js'
import { takeSeat, sitting, standUp } from '../src/roastery.js'
let p = { mode: 'walk', vy: 0, now: 37, pitch: 0 }
const m = Array.from({ length: 15 }, () => new Matrix4())
function approach(fit, x, z, h = 1.72) {
  let [a, b, c, t] = hallPt(fit, x, h, z)
  Object.assign(p, { x: a + bell.x, y: b + bell.top, z: c + bell.z, yaw: -t, pitch: -0.264 })
  faceTrail(p)
}
let maxStep = 0,
  maxBite = 0,
  frames = 0
let scratch = new Vector3(),
  end = new Vector3()
for (let k = 0; k < 8; k++) {
  if (k < 4) {
    approach(counters.luna, -3.149 + 0.809 * k, 3.471)
    p.pitch = -0.582
    assert.equal(counterSample(p), k)
    approach(counters.luna, -0.722 - 0.809 * k, 3.471)
  } else approach(counters.orchard, -1.179 + 0.598 * (k - 4), 1.673)
  assert.equal(counterSample(p), k)
  assert.equal(counterSample({ ...p, mode: 'bike' }), -1)
  assert.equal(counterSample({ ...p, y: p.y + 6.24 }), -1)
  const label = action(p)
  assert.equal(label.label, 'Try ' + menu[k][0].toLowerCase())
  label.use()
  assert.equal(p.tasting.kind, k)
  const a = p.now
  let previous, point
  for (let i = 0; i < 375; i++) {
    const now = (p.now = a + i * 0.01)
    if (i === 155) {
      const bite = action(p)
      assert.equal(bite.label, 'Taste ' + menu[k][0].toLowerCase())
      bite.use()
      assert.equal(action(p), null)
    }
    if (!tasting(p, now)) {
      assert(i >= 155 + 184)
      continue
    }
    frames++
    p.hiker.speed = [0, 1.5, 4, 7.6][k % 4]
    p.hiker.gait += 0.01 * p.hiker.speed * 0.506
    p.hiker.heading = k * 0.834
    hikePose(m, p, now)
    const s = serve(m, p, now, k % 2)
    for (let [j, dist] of [
      [9, 0.303],
      [10, 0.259],
      [12, 0.303],
      [13, 0.259],
    ]) {
      let d = scratch.setFromMatrixPosition(m[j]).distanceTo(end.setFromMatrixPosition(m[j + 1]))
      assert(Math.abs(d - dist) < 1e-5, [d, j, now])
    }
    if (previous) maxStep = Math.max(maxStep, scratch.copy(s.dish).distanceTo(previous))
    previous = s.dish
    if (s.food && point) maxBite = Math.max(maxBite, scratch.copy(s.food).distanceTo(point))
    if (i < 155 + 51) {
      let d = scratch.copy(s.food).distanceTo(s.dish)
      assert(Math.abs(d - 0.0127) < 1e-5)
    }
    point = s.food
  }
  assert(!p.tasting)
  assert.equal(p.savours, (2 << k) - 1)
}
assert(maxStep < 0.051, maxStep)
assert(maxBite < 0.064, maxBite)
let seats = 0
for (let chair of lounge) {
  if (chair.reserved) continue
  approach(counters.luna, 0.083, 2.955)
  action(p).use()
  approach(chair.fit, 0, chair.spot.kind === 'bench' ? 0.891 : -0.493)
  assert(guestSeat(p))
  assert(!action(p))
  assert(takeSeat(p))
  p.now += 1.21
  sitting(p, 1.21)
  assert(p.cafeSeat.spot.court)
  assert(tasting(p, p.now))
  assert(action(p).label.startsWith('Taste'))
  action(p).use()
  standUp(p)
  assert(!tasting(p, (p.now += 2.11)))
  seats++
}
approach(counters.luna, 0.083, 2.955)
action(p).use()
p.z += 104
assert(!tasting(p, p.now))
assert(!p.tasting)
console.log({ frames, maxStep, maxBite, seats, flavours: p.savours })
