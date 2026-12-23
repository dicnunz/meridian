// A rear camera is shared between three mirrors. Verify the last
// capture can be addressed from the current driver's view of a fixed
// point on the belt, including at the seam and on a changing grade.
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Vector2, Vector3, Vector4 } from 'three'
import { rearAngle, backingGlass } from '../../src/motors/cabin/mirror.js'
import { R } from '../../src/land.js'

const { sin, cos, PI, max, abs, round } = Math
const glass = backingGlass(),
  camera = new PerspectiveCamera(rearAngle, 640 / 144, 0.18, 151000)
const eye = new Vector3(),
  previous = new Vector3(),
  old = new Matrix4()
const ray = new Vector4(),
  world = new Vector3(),
  base = new Vector3()
const expected = new Vector2(),
  turned = new Vector2(),
  adjusted = new Vector2(),
  fixed = new Vector2()
const target = new Vector3(),
  origin = new Vector4()
let time = 0,
  worst = 0,
  priorMean = 0,
  worstTurn = 0,
  worstFinal = 0,
  total = 0,
  updated = 0,
  received = 0
const heading = (t) => 0.149 + 1.174 * sin(t * 0.25)
const grade = (t) => 0.144 * sin(t * 0.513)
const setView = (d) => {
  camera.rotation.set(-d.pitch + 0.016, -d.heading + PI, 0, 'YXZ')
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
function clock(driver, hz, fast = true) {
  const paint = glass.prepare(eye, driver, time, fast)
  setView(driver)
  if (paint) {
    glass.capture(camera)
    previous.copy(eye)
    old.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    assert.equal(glass.guide.z, 0)
    updated++
  } else {
    assert.equal(glass.guide.z, 1)
    received++
  }
  time += 1 / hz
  return paint
}
function sample(x, y, z) {
  const m = glass.plane.elements
  ray.set(x / glass.guide.x, y / glass.guide.y, -1, 0)
  // Locate the fixed point in the previous eye's coordinate frame by
  // composing two rotations around the axis and subtracting in world.
  world.set(ray.x * z, ray.y * z, -z).applyMatrix4(camera.matrixWorld)
  const t = eye.x / R,
    u = previous.x / R
  const wx = world.x * cos(t) + (R - eye.y - world.y) * sin(t)
  const wy = -world.x * sin(t) + (R - eye.y - world.y) * cos(t)
  base.set(
    wx * cos(u) - wy * sin(u),
    R - previous.y - wx * sin(u) - wy * cos(u),
    world.z + eye.z - previous.z,
  )
  target.copy(base).applyMatrix4(cameraPrevious)
  base.applyMatrix4(old)
  expected.set(base.x * 0.5, base.y * 0.5)
  origin.fromArray(m, 12)
  ray.applyMatrix4(glass.plane)
  const d = -target.z
  const t0 = (d - origin.w) / ray.w
  turned.set(ray.x, ray.y).multiplyScalar(0.5 / ray.w)
  adjusted.set(((ray.x * t0 + origin.x) * 0.5) / d, ((ray.y * t0 + origin.y) * 0.5) / d)
  worst = max(worst, adjusted.distanceTo(expected))
  const q = round((1.000001192093 - 0.18 / d) * 16777215) / 16777215
  const raw = 0.18 / max(0.00000119, 1.000001192093 - q)
  const start = (raw - origin.w) / ray.w
  fixed.set(((ray.x * start + origin.x) * 0.5) / raw, ((ray.y * start + origin.y) * 0.5) / raw)
  worstFinal = max(worstFinal, fixed.distanceTo(expected))
  worstTurn = max(worstTurn, turned.distanceTo(expected))
  priorMean += turned.distanceTo(expected)
  total++
}
const cameraPrevious = new Matrix4()
for (const hz of [18, 30, 48, 60, 75, 90, 120, 240]) {
  eye.set(R * PI - 1.174, 132.38, -14118)
  glass.prepare(eye, null, 0, true)
  for (let i = 0; i < hz * 41; i++) {
    const t = i / hz
    const d = { heading: heading(t), pitch: grade(t) }
    const step = (22 + 14 * sin(0.391 * t)) / hz
    eye.x += step * sin(d.heading)
    if (eye.x > R * PI) eye.x -= R * 2 * PI
    eye.y += step * sin(d.pitch)
    eye.z -= step * cos(d.heading)
    if (clock(d, hz)) cameraPrevious.copy(camera.matrixWorldInverse)
    else {
      sample(-0.076, 0.085, 6.713)
      sample(0.317, -0.228, 17.73)
      sample(-0.284, -0.017, 96)
      sample(0.029, 0.21, 226.113)
    }
  }
  const d = { heading: 1, pitch: 0 }
  assert(clock(d, hz))
  assert(clock(d, hz, false))
  eye.z += 3
  assert(clock(d, hz))
  time -= 2
  assert(clock(d, hz))
  d.heading -= 0.176
  assert(clock(d, hz))
}
const d = { heading: 0, pitch: 0 }
for (let [t, hour, storm, capture] of [
  [1, 14.24, 0, true],
  [1.018, 14.241, 0, false],
  [1.043, 19.75, 0, true],
  [1.059, 19.751, 0.54, true],
  [1.064, 19.752, 0.52, false],
  [1.059, 19.751, 0.54, true],
  [1.059, 19.751, 0.54, true],
]) {
  assert.equal(glass.prepare(eye, d, t, true, hour, storm), capture)
  if (capture) {
    setView(d)
    glass.capture(camera)
  }
}
console.log({ total, updated, received, worst, worstFinal, worstTurn, priorMean: priorMean / total })
assert(total > 40000 && worst < 1e-9 && worstFinal < 1e-5)
