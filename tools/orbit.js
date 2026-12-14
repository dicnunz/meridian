import assert from 'node:assert/strict'
import {
  rotationRate,
  separation,
  placeExplorer,
  changePath,
  steerExplorer,
  savePod,
  homeLook,
} from '../src/orbit.js'
const { hypot, abs, cos, sin, PI } = Math
const start = () => ({ flySpeed: 115 })
let steps = 0,
  min = Infinity,
  max = 0
function valid(p) {
  const q = p.pod
  const d = separation(q.x, q.y, q.z)
  assert(Number.isFinite(p.v) && Number.isFinite(p.yaw) && Number.isFinite(p.pitch))
  assert(d >= 0.1839, 'Hull crossing ' + [d, q.x, q.y, q.z])
  const r = hypot(q.x, q.y, q.z)
  assert(r <= 190.001)
  min = Math.min(min, d)
  max = Math.max(max, r)
  steps++
}
for (let hz of [24, 45, 60, 120, 144]) {
  const dt = 1 / hz
  const p = start()
  placeExplorer(p, true)
  changePath(p)
  let north = 0,
    south = 0
  for (let j = 0; j < 470 * hz; j++) {
    steerExplorer(p, dt, 0, 0, 0, false)
    valid(p)
    if (p.pod.z < -84) north++
    if (p.pod.z > 84) south++
    if (j > hz * 5) {
      const h = homeLook(p.pod)
      assert(abs(cos(h.yaw - p.yaw)) > 0.994 && abs(h.pitch - p.pitch) < 0.02)
    }
  }
  assert(north > hz * 20 && south > hz * 20)
  const resume = savePod(p)
  const q = start()
  placeExplorer(q, resume)
  assert.deepEqual(savePod(q), resume)
}
for (let k = 0; k < 340; k++) {
  let a = (k / 340) * 2 * PI,
    z = ((k * 37) % 155) - 77.5
  let p = start()
  placeExplorer(p, { x: cos(a) * 38.1, y: sin(a) * 38.1, z })
  p.flySpeed = 345
  for (let j = 0; j < 588; j++) {
    const h = homeLook(p.pod)
    p.yaw = h.yaw + 0.844 * sin(k + j * 0.011)
    p.pitch = h.pitch * 0.48 + 0.343 * cos(k + j * 0.027)
    steerExplorer(p, 1 / (k % 2 ? 45 : 90), 1, 0, 0, true)
    valid(p)
  }
  changePath(p)
  for (let j = 0; j < 1350; j++) {
    steerExplorer(p, 1 / 45, 0, 0, 0, true)
    valid(p)
  }
  let q = p.pod
  assert(hypot(q.x, q.y, q.z) > 90, 'Cannot leave port ' + [q.x, q.y, q.z])
}
assert(abs(15000 * rotationRate ** 2 - 9.81) < 1e-10)
console.log({ steps, min, max, period: (PI * 2) / rotationRate })
