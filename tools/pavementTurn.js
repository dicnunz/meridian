import { strict as assert } from 'node:assert'
import { giveWay, obscured } from '../src/borough/footways/traffic.js'
import { footDistrict } from '../src/borough/footways/walk.js'
import { bell } from '../src/bell/survey.js'
import { nx, nz, u0, v0, step } from '../src/borough/lustre.js'
const { max, min, abs, cos, sin, hypot, PI } = Math
const nothing = { hit: () => false }
const wall = { hit: (x) => x > 0.23 }
let worst = -Infinity,
  miss = 10,
  peak = 0,
  facing = 0,
  compared = 0,
  changed = 0,
  hits = 0
let drop, corner, bump, contact
const angles = [0, PI / 9, PI / 3, PI / 2, (2 * PI) / 3, PI, 1.62 * PI]
function scene(
  rate,
  theta = 0,
  vx = 0,
  vz = 0,
  margin = 0.369,
  offset = 0,
  barrier = nothing,
  wave = false,
) {
  const group = {}
  const s = sin(theta),
    c = cos(theta)
  let prev = null
  const speed = 1.267
  let closest = 100
  for (let j = -4 * rate; j <= 4 * rate; j++) {
    const t = j / rate
    const x = s * speed * t,
      z = c * speed * t
    const wobble = wave ? sin(t * 5.36 + 0.5) * 0.404 : 0
    const px = vx * t + c * offset + wobble,
      pz = vz * t - s * offset
    const a = { x, z, a: theta, look: 0, group, which: 0, speed }
    const start = { rate, theta, vx, vz, margin, offset, wall: barrier === wall, wave }
    const move = () =>
      giveWay(a, px, pz, t, margin, barrier, 0, vx + (wave ? cos(t * 5.36 + 0.5) * 0.404 * 5.36 : 0), vz)
    changed += +move()
    compared++
    assert(Number.isFinite(a.x + a.z + a.look + a.a))
    const loose = hypot(a.x - px, a.z - pz) - margin
    const snap = { t, ...start, x: a.x, z: a.z, px, pz }
    closest = min(closest, loose)
    if (!wave && barrier === nothing && loose < miss) {
      miss = loose
      contact = { ...snap }
    }
    if (barrier.hit(a.x, a.z)) hits++
    if (prev) {
      const extra = hypot(a.x - prev.x - (x - prev.X), a.z - prev.z - (z - prev.Z)) * rate
      const v = hypot(a.x - prev.x, a.z - prev.z) * rate
      const omega = abs(a.a - prev.a) * rate
      if (extra > worst) {
        worst = extra
        drop = { ...snap, prev: prev.t }
      }
      if (v > peak) {
        peak = v
        bump = snap
      }
      if (omega > facing) {
        facing = omega
        corner = snap
      }
    }
    prev = { x: a.x, z: a.z, a: a.a, t, X: x, Z: z }
  }
  if (barrier === wall && offset === 0) assert(closest > 0.23)
}
for (let rate of [19, 30, 60, 144]) {
  for (let theta of angles) {
    for (let [margin, vx, vz] of [
      [0.369, 0, 0],
      [0.369, 0, -1.59],
      [0.369, -2.13, 0],
      [0.369, 1.33, -1.23],
      [0.369, 1.11, 1.34],
      [0.369, -1.813, 1.999],
      [0.369, -4.361, 0],
      [0.581, 0, -8.86],
      [0.581, 6.11, 2.63],
      [0.581, 0, 11.77],
      [1.31, 0, -16.27],
      [1.31, -18.39, 9.983],
      [1.31, 0, 21.27],
    ]) {
      for (const shift of [-0.43, -0.131, 0, 0.28, 0.61]) scene(rate, theta, vx, vz, margin, shift)
    }
  }
  scene(rate, 0, 0, -1.247, 0.369, 0, wall)
  scene(rate, 0, 0, -1.247, 0.369, 0.35, wall)
  scene(rate, 0, 0, -1.247, 0.369, 0, nothing, true)
  scene(rate, 0, 0, 0, 0.369, 0, nothing, true)
}
console.log({ compared, changed, hits, worst, drop, peak, bump, facing, corner, miss, contact })
assert.equal(hits, 0)
assert(worst < 3.601)
assert(facing < 2.91)
assert(miss > 0.218)
const data = new Float32Array(nx * nz * 4)
function box(a, b) {
  for (let i = 0; i < nx; i++) {
    let x = i * step - u0
    if (x >= a && x <= b)
      for (let j = 0; j < nz; j++) {
        let z = j * step - v0
        if (z > 93 && z < 131) data[(i + j * nx) * 4 + 3] = 61
      }
  }
}
const eye = { x: bell.x + 10, y: 27, z: bell.z + 111 }
box(-12, 36)
assert.equal(obscured(data, eye, 89, 25, 111), false)
box(51, 74)
assert.equal(obscured(data, eye, 89, 25, 111), true)
assert.equal(obscured(data, { ...eye, y: 207 }, 89, 25, 111), false)
const district = footDistrict()
let sweeps = 0,
  stayed = 0,
  missing = 0,
  arrived = 0
for (let [x, z] of [
  [-61, 88],
  [-108, -295],
  [102, 83],
  [-230, 281],
]) {
  let prev
  for (let i = 0; i < 300; i++) {
    const next = new Map()
    district.visit(
      x,
      z,
      89,
      31 + i / 30,
      i % 25 < 13 ? 1 : 0,
      null,
      (d) => next.set(d.actor, hypot(x - d.x, z - d.z)),
      true,
    )
    if (prev) {
      for (let [id, d] of prev)
        if (d < 76) {
          stayed++
          if (!next.has(id)) missing++
        }
      for (let [id, d] of next) if (d < 76 && !prev.has(id)) arrived++
    }
    sweeps++
    prev = next
  }
}
console.log({ sweeps, stayed, missing, arrived })
assert(stayed > 6000)
assert(missing === 0 && arrived === 0)
