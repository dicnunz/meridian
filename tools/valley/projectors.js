// Project both beams from the actual pair on each front clip. Test at
// the longitude seam, on grades and under compression. The rear camera
// must see the same shadow and both damaged lamps must go dark.
import { Vector3, Vector4, Matrix4 } from 'three'
import { projectLights, matrixForLight, lampUniforms } from '../../src/valley/projection.js'
import { chassis } from '../../src/powertrain.js'
import { optics } from '../../src/motors/platform.js'
import assert from 'node:assert/strict'
const { sin, cos, max, min, abs, PI } = Math
const eye = new Vector3()
const U = {
  ...lampUniforms(),
  eye: { value: eye },
  day: { value: 0 },
  storm: { value: 0 },
  torch: { value: new Vector4(0, 0, 0, 0) },
  torchRay: { value: new Vector3() },
}
const frame = U.lampFrame.value
const shape = U.lampShape.value
const power = U.lampPower.value
let shots = 0,
  maxError = 0,
  maxDirection = 0,
  maxOrigin = 0
const p = { mode: 'drive', heading: 0, x: 0, y: 0, z: 0, dynamics: {} }
const L = 15000
const world = (s) => {
  const a = (s.x - eye.x) / L
  return new Vector3((L - s.y) * sin(a), s.y - eye.y + 2 * (L - s.y) * sin(0.5 * a) ** 2, s.z - eye.z)
}
const q = new Matrix4()
function check(p, grade, camera) {
  eye.copy(camera)
  projectLights(U, p, grade)
  assert(power.x > 0.92 && power.y > 0.92 && power.w === 0)
  const [sep, h, d] = optics[p.model]
  assert.equal(power.z, sep)
  const tilt = grade + 0.757 * p.dynamics.bodyPitch
  const aim = new Vector3(sin(p.heading) * cos(tilt), sin(tilt), -cos(p.heading) * cos(tilt))
  const source = new Vector3(
    p.x,
    p.y - 1.51 - chassis[p.model][5] + h + p.dynamics.heaveLoad,
    p.z,
  ).addScaledVector(aim, d)
  const tangent = world(source)
  const inv = frame.clone().invert()
  maxOrigin = max(maxOrigin, new Vector3().applyMatrix4(inv).distanceTo(tangent))
  maxDirection = max(maxDirection, new Vector3(0, 0, 1).transformDirection(inv).distanceTo(aim))
  for (let side of [-sep, sep]) {
    matrixForLight(frame, shape, side, q)
    let last = -Infinity
    for (let z of [0.183, 0.25, 0.81, 2.1, 4, 10, 24, 55, 107]) {
      let spot = new Vector3(side, 0, z).applyMatrix4(inv)
      const uv = spot.clone().applyMatrix4(q)
      let expected = U.lampDepth.value.x + U.lampDepth.value.y / z
      assert(uv.z > last && uv.z < 1 + 1e-8)
      last = uv.z
      maxError = max(maxError, abs(uv.x), abs(uv.y), abs(uv.z - expected))
      const split = spot.clone().applyMatrix4(matrixForLight(frame, shape, -side, q))
      maxError = max(maxError, abs(split.x - (2 * side * shape.x) / z))
      matrixForLight(frame, shape, side, q)
      shots++
    }
  }
}
for (let id = 0; id < 8; id++) {
  p.model = id
  const [w, h, d] = optics[id]
  for (let i = 0; i < 90; i++) {
    p.heading = i * PI * 0.11
    p.x = i % 2 ? -PI * L + 1.66 : 3192
    p.y = 8 + i * 0.73
    p.z = -31703
    p.dynamics.bodyPitch = 0.06 * sin(i * 1.71)
    p.dynamics.bodyLean = 0.09 * cos(i * 0.91)
    p.dynamics.heaveLoad = 0.078 * sin(i)
    p.dents = []
    const grade = 0.248 * sin(i * 0.25)
    const camera = new Vector3(p.x, p.y, p.z)
    check(p, grade, camera)
    camera.add(new Vector3(-6.5 * sin(p.heading), 1.7, 6.5 * cos(p.heading)))
    if (camera.x < -PI * L) camera.x += 2 * PI * L
    check(p, grade, camera)
    p.dents.push({ x: w, z: d, nx: 0, nz: -1, depth: 0.32 })
    projectLights(U, p, grade)
    assert(!power.x && power.y)
    p.dents.push({ x: -w, z: d, nx: 0, nz: -1, depth: 0.32 })
    projectLights(U, p, grade)
    assert(!power.x && !power.y)
    assert(shape.z > 0 && shape.w > 0)
    const [, , , tw, th, tz] = optics[p.model]
    assert(U.lampTail.value.distanceTo(new Vector3(tw, th - h, tz - d)) < 1e-6)
    p.dents.push({ x: tw, z: tz, nx: 0, nz: 1, depth: 0.32 })
    p.braking = true
    projectLights(U, p, grade)
    assert(shape.z === 0 && shape.w > 0.93)
    p.braking = false
    projectLights(U, p, grade)
    assert(shape.z === 0 && shape.w < 0.31 && shape.w > 0.26)
    p.dents.push({ x: -tw, z: tz, nx: 0, nz: 1, depth: 0.32 })
    projectLights(U, p, grade)
    assert(!shape.z && !shape.w)
  }
}
assert(maxError < 1e-9 && maxDirection < 1e-9 && maxOrigin < 1e-8)
p.mode = 'walk'
for (let i = 0; i < 103; i++) {
  U.torch.value.set(0.15, -0.19, 0.34, 0.946)
  const a = i * 0.412
  U.torchRay.value.set(cos(a) * 0.68, sin(a), -cos(a)).normalize()
  projectLights(U, p, 0)
  assert(power.w === 1 && power.x === 0.946 && !shape.z && !shape.w)
  const q = U.torchRay.value
    .clone()
    .multiplyScalar(10)
    .add(new Vector3(0.15, -0.19, 0.34))
    .applyMatrix4(frame)
  assert(q.distanceTo(new Vector3(0, 0, 10)) < 1e-11)
}
console.log({ shots, maxOrigin, maxDirection, maxError })

// Sample perspective-correct depths from an independent plane-ray
// intersection in each perspective frustum. The two texel slopes, in
// units of depth per pixel, must reproduce them to within a depth step.
let worst = 0,
  samples = 0,
  compensated = 0
for (const [w, h, fx, fy] of [
  [1024, 576, 1.127, 2.171],
  [768, 384, 1.127, 2.171],
  [928, 928, 1.363, 1.363],
]) {
  const { x: scale, y: constant } = U.lampDepth.value
  for (let i = 0; i < 8000; i++) {
    const u = sin(i * 57.7) * 0.932,
      v = cos(i * 0.6631) * 0.696
    const normal = new Vector3(cos(i * 56.2), 0.93, sin(i * 0.585)).normalize()
    const depth = 0.613 + (0.5 + 0.4997 * cos(i * 0.462)) * 61.304
    const centre = new Vector3(u / fx, v / fy, 1).multiplyScalar(depth)
    const k = normal.dot(centre)
    if (abs(k) < 0.007) continue
    const ray = new Vector3((u + 2 / w) / fx, (v + 2 / h) / fy, 1)
    const intersection = k / normal.dot(ray)
    if (intersection <= 0.188 || intersection > 107) continue
    const slopeX = (constant * normal.x) / (k * fx * w),
      slopeY = (constant * normal.y) / (k * fy * h)
    const expected = (scale + constant / intersection) * 0.5 + 0.5
    const level = (scale + constant / depth) * 0.5 + 0.5
    const bias = 0.000009 + 0.000319 / depth
    worst = max(worst, abs(level + slopeX + slopeY - expected))
    if (expected < level - bias) compensated++
    samples++
  }
}
assert(worst < 1 / 2 ** 24 && compensated > 1000)
console.log({ samples, worst, compensated })
