import assert from 'node:assert/strict'
import { Vector3, Matrix4 } from 'three'
import { hikePose } from '../src/hiking.js'
import { stepAround } from '../src/sidestep.js'
import { mod, setHeightMap } from '../src/land.js'
import { liftFlight, startBalloon, rim, shuffle } from '../src/winch.js'

const { sin, cos, PI, hypot, max, min, abs } = Math
const joints = Array.from({ length: 15 }, () => new Matrix4())
const point = new Vector3(),
  a = new Vector3(),
  b = new Vector3()
let least = 1,
  maxReach = 0,
  floor = 1,
  high = 0,
  contact = 0,
  error = 0,
  minGap = 1
let maxSlide = 0,
  steps = 0,
  poses = 0,
  samples = 0
setHeightMap(new Uint8Array(2048 * 2048 * 4))
for (let view = 0; view < 32; view++) {
  for (let direction of [-1, 1]) {
    const h = (view * PI) / 16
    const p = { yaw: h, pitch: -1.37, storm: 0.65 }
    startBalloon(p, { line: 580, wind: 0.86, walk: -PI * 0.88 })
    const q = p.aerostat
    const old = [null, null]
    for (let i = 0; i < 1096; i++) {
      liftFlight(p, 1 / 120, 0, i < 1000 ? direction : 0, 0)
      hikePose(joints, { yaw: h, pitch: -1.45, vy: 0 }, i / 120)
      stepAround(joints, q, h)
      poses++
      const feet = []
      for (let k = 0; k < 2; k++) {
        const n = 3 + 3 * k,
          foot = joints[n + 2]
        a.setFromMatrixPosition(joints[n])
        b.setFromMatrixPosition(joints[n + 1])
        point.setFromMatrixPosition(foot)
        error = max(error, abs(a.distanceTo(b) - 0.437), abs(point.distanceTo(b) - 0.43))
        maxReach = max(maxReach, point.distanceTo(a))
        high = max(high, point.y)
        feet.push([point.x, point.z])
        const world = (v) => [
          rim * sin(q.walk) - cos(h) * v.x + sin(h) * v.z,
          -rim * cos(q.walk) - sin(h) * v.x - cos(h) * v.z,
        ]
        const now = world(point)
        const planted = q.walking > 0.99999 && mod(q.cycle + k * 0.5, 1) < 0.5
        if (planted) {
          if (old[k]) {
            maxSlide = max(maxSlide, hypot(now[0] - old[k][0], now[1] - old[k][1]))
            samples++
          }
          old[k] = now
        } else old[k] = null
        for (let end of [-0.061, 0.183])
          for (let edge of [-0.05, 0.05]) {
            point.set(edge, -0.087, end).applyMatrix4(foot)
            floor = min(floor, point.y)
            const radius = hypot(...world(point))
            least = min(least, 1.38 - radius)
            if (point.y < 0.004) contact = max(contact, radius)
          }
      }
      minGap = min(minGap, hypot(feet[1][0] - feet[0][0], feet[1][1] - feet[0][1]))
    }
    assert.equal(q.steps, Math.floor(((1000 * 1.29) / 120 / shuffle) * 2))
    steps += q.steps
  }
}
console.log({ poses, steps, error, maxReach, maxSlide, samples, minGap, least, floor, high, contact })
assert(error < 1e-7)
assert(floor >= 0)
assert(maxSlide < 0.00002)
assert(samples > 43000)
assert(minGap > 0.114)
assert(high > 0.15 && high < 0.195)
assert(least > 0.024 && contact < 1.273)
