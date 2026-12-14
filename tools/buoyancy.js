// Verify periodic waves, motion in chop, and the CPU/mesh sampling error.
import assert from 'node:assert/strict'
import { C, rng } from '../src/land.js'
import { stormLevel, lakeAt, support, floatHull, windForce } from '../src/swell.js'
let rng0 = rng(99171),
  height = 0,
  gradient = 0,
  roll = 0,
  pitch = 0,
  seam = 0,
  derivative = 0
function sample(x, z, t, storm) {
  const a = x - 2 * Math.floor(x / 2),
    b = z - 2 * Math.floor(z / 2)
  const dx = a * 0.5,
    dz = b * 0.5
  const at = (u, v) => lakeAt(x - a + u * 2, z - b + v * 2, t, storm).height
  if (dx + dz <= 1) return at(0, 0) * (1 - dx - dz) + at(1, 0) * dx + at(0, 1) * dz
  return at(1, 1) * (dx + dz - 1) + at(0, 1) * (1 - dx) + at(1, 0) * (1 - dz)
}
const summary = []
const state = { boat: { pitch: 0 }, roll: 0, bob: 0 }
for (let weather = 0; weather < 6; weather++) {
  const storm = stormLevel(weather)
  let square = 0,
    worst = 0,
    wave = 0,
    total = 0
  for (let k = 0; k < 12006; k++) {
    const x = (rng0() - 0.5) * C,
      z = (rng0() - 0.5) * 1e5,
      t = rng0() * 86000
    const a = lakeAt(x, z, t, storm)
    const b = lakeAt(x + C, z, t, storm)
    height = Math.max(height, Math.abs(a.height))
    gradient = Math.max(gradient, Math.hypot(a.dx, a.dz))
    seam = Math.max(seam, Math.abs(a.height - b.height), Math.abs(a.dx - b.dx), Math.abs(a.dz - b.dz))
    const epsilon = 0.001
    const kx = (lakeAt(x + epsilon, z, t, storm).height - lakeAt(x - epsilon, z, t, storm).height) / 0.002
    const kz = (lakeAt(x, z + epsilon, t, storm).height - lakeAt(x, z - epsilon, t, storm).height) / 0.002
    derivative = Math.max(derivative, Math.abs(kx - a.dx), Math.abs(kz - a.dz))
    const m = support(x, z, t, t, storm)
    roll = Math.max(roll, Math.abs(m.heel))
    pitch = Math.max(pitch, Math.abs(m.pitch))
    let diff = sample(x, z, t, storm) - a.height
    worst = Math.max(worst, Math.abs(diff))
    square += diff * diff
    wave += a.height * a.height
    assert.equal(Math.abs(lakeAt(x, z, t, storm, 0).height), 0)
    total++
  }
  const rms = Math.sqrt(square / total)
  assert(rms < 0.018)
  summary.push({
    weather,
    wind: +windForce(storm).toFixed(2),
    rms: +Math.sqrt(wave / total).toFixed(5),
    error: +rms.toFixed(5),
    worst: +worst.toFixed(4),
  })
}
console.table(summary)
for (let k = 0; k < 240 * 60; k++) {
  const t = k / 60
  const heading = 0.25 * t
  const speed = 18 + 6.5 * Math.sin(0.61 * t)
  const steer = Math.cos(t * 0.35) * 0.65
  Object.assign(state, {
    now: t,
    storm: 0.862,
    x: -21376 + speed * 4 * Math.cos(heading),
    z: 29722 + speed * 4 * Math.sin(heading),
    heading,
    v: speed,
  })
  const last = { roll: state.roll, bob: state.bob, pitch: state.boat.pitch }
  floatHull(state, steer, 1 / 60)
  assert(Math.abs(last.bob - state.bob) < 0.033)
  assert(Math.abs(last.pitch - state.boat.pitch) < 0.018)
  assert(Math.abs(last.roll - state.roll) < 0.016)
  assert(Math.abs(state.roll) < 0.203)
}
console.log({ height, gradient, roll, pitch, seam, derivative })
assert(seam < 1e-10 && derivative < 1e-7)
assert(roll < 0.12 && pitch < 0.1 && height < 0.268 && gradient < 0.14)
