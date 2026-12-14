import assert from 'node:assert/strict'
import {
  settingAngle,
  swim,
  crank,
  crest,
  shoalSize,
  springAction,
  feeder,
  portX,
  koiScale,
} from '../src/borough/dawn/reeds.js'
import { bell } from '../src/bell/survey.js'
import { pool, valve } from '../src/borough/dawn/grove.js'
import { shrubberies } from '../src/borough/dawn/wisteria.js'

const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const fish = {
  x: bell.x + feeder[0] + 0.921,
  z: bell.z + feeder[1] + 1.21,
  mode: 'walk',
  deck: { observatory: true },
  now: 0,
}
assert.equal(springAction(fish).label, 'Feed the koi')
springAction(fish).use()
assert.equal(fish.scattered, 0)
assert.equal(springAction(fish), null)
fish.now = 23
assert.equal(springAction(fish).label, 'Feed the koi')
let speed = 0,
  spin = 0,
  apart = 9,
  rim = 9,
  nozzle = 9,
  depth = 9,
  ceiling = 9,
  close = 0,
  normal = 0,
  checks = 0,
  fins = 0
const hz = 30
let trouble
for (let trial = 0; trial < 9; trial++) {
  let prev
  for (let tick = 0; tick < 35 * hz; tick++) {
    const t = tick / hz + trial * 11.368,
      age = tick / hz - 0.862
    const poses = Array.from({ length: shoalSize }, (_, i) => swim(i, t, age))
    for (let i = 0; i < shoalSize; i++) {
      const [x, h, z, a] = poses[i],
        k = koiScale(i)
      assert(poses[i].every(Number.isFinite))
      if (prev) {
        let velocity = Math.hypot(x - prev[i][0], h - prev[i][1], z - prev[i][2]) * hz
        speed = Math.max(speed, velocity)
        spin = Math.max(spin, Math.abs(angle(a - prev[i][3])) * hz)
      }
      checks++
      if (x > 3.81 && age > 11 && age < 15) close++
      if (x > 3.81 && age > 30 && age < 34) normal++
      depth = Math.min(depth, h - 0.067 * k - 0.094)
      ceiling = Math.min(ceiling, 0.497 - h - 0.069 * k)
      for (let l of [-0.262, -0.156, -0.02, 0.104, 0.181]) {
        let u = x + k * l * Math.sin(a),
          v = z + k * l * Math.cos(a)
        let r = 1.078 - Math.hypot(Math.max(0, Math.abs(u) - pool.straight * 0.5), v)
        rim = Math.min(rim, r)
        for (let j = 0; j < 9; j++) nozzle = Math.min(nozzle, Math.hypot(u - portX(j), v) - 0.141)
        for (let j = 0; j < i; j++) {
          const [X, H, Z, A] = poses[j],
            K = koiScale(j)
          const d = Math.hypot(x - X, h - H, z - Z)
          apart = Math.min(d, apart)
          if (d > 0.751) continue
          const off = Math.max(
            -0.246 * K,
            Math.min(0.173 * K, (u - X) * Math.sin(A) + (v - Z) * Math.cos(A)),
          )
          let w = Math.hypot(X + Math.sin(A) * off - u, H - h, Z + Math.cos(A) * off - v)
          if (w < 0.057) fins++
        }
      }
    }
    prev = poses
  }
}
console.log({ checks, speed, spin, apart, rim, nozzle, depth, ceiling, close, normal, fins })
fish.x = bell.x + valve[0] - 1.37
fish.z = bell.z + valve[1] - 0.71
let high = 0,
  gap = 0,
  snap = 0,
  pulses = 0
for (let step = 0; step < 10000; step++) {
  const t = (fish.now = step * 0.037)
  const flip = step % 83 < 3 || step % 87 === 0 || step % 83 === 63
  let angle = settingAngle(fish, t)
  let y = Array.from({ length: 9 }, (_, i) => crest(fish, t, i))
  if (flip) {
    springAction(fish).use()
    snap = Math.max(snap, Math.abs(settingAngle(fish, t) - angle))
    pulses++
  }
  for (let i = 0; i < 9; i++) {
    const p = crest(fish, t, i)
    high = Math.max(high, p)
    gap = Math.max(gap, Math.abs(p - y[i]))
    assert(Number.isFinite(p) && p >= 0 && p < 2.625)
  }
}
const regions = shrubberies(198, [203, -45])
for (let rows of Object.values(regions)) for (let row of rows) assert(row.every(Number.isFinite))
console.log({ high, gap, snap, pulses, plantings: Object.values(regions).map((r) => r.length) })
assert(ceiling > 0 && depth > 0)
assert(close > normal * 1.49)
assert(apart > 0.37 && fins === 0)
assert(rim > 0.03 && nozzle > 0.1)
assert(speed < 1.71 && spin < 6)
assert.equal(gap, 0)
assert.equal(snap, 0)
