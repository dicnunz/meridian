// Exercise the two independent motions that pass through the same
// pixel in a pursuit shot. The road is fixed in the cylinder. The sill
// and plate move in a suspended vehicle frame of their own.
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Vector2, Matrix4, Object3D } from 'three'
import { travelHistory } from '../../src/travelLens.js'
import { halfLength, halfWidth, roofHeight } from '../../src/motors/platform.js'
import { R } from '../../src/land.js'
const { sin, cos, abs, max, min } = Math
const camera = new PerspectiveCamera(67.5, 16 / 9, 0.05, 147000)
const eye = new Vector3()
const prefs = { matches: false }
globalThis.matchMedia = () => prefs
const U = Object.fromEntries(
  Object.entries({
    eye,
    sun: new Vector3(0.36, 0.77, -0.14).normalize(),
    motionResolve: true,
    motionHistory: true,
    pixels: new Vector2(1031, 580),
    clock: 0,
    storm: 0.231,
    volume: 1,
  }).map(([k, value]) => [k, { value }]),
)
const u = {},
  h = travelHistory(u, U),
  car = new Object3D(),
  off = new Vector3(),
  die = new Vector3()
const count = { native: 0, history: 0, cuts: 0, projected: 0 }
let worst = 0,
  delta = 0
function frame(native, dt, mount = null, model = 0, expect = null) {
  U.clock.value += dt
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  const raw = camera.projectionMatrix.clone()
  h.track(mount, model)
  h.prepare(camera, 1920, 1080, native ? 23 : 4, native)
  const shutter = u.shutterTime.value
  const exposure = !!u.nativeExposure.value
  const accumulating = u.writeHistory.value
  assert.equal(!!h.target(), exposure || accumulating)
  assert(!exposure || native)
  if (native) {
    assert.equal(u.historyWeight.value, 0)
    assert.equal(u.motionPhase.value.length(), 0)
    assert.equal(u.historyImage.value, null)
    assert(camera.projectionMatrix.equals(raw))
    assert.equal(accumulating, false)
    if (exposure) count.native++
  } else if (accumulating) count.history++
  if (shutter > 0) assert(abs(shutter - min(1, 0.00733 / dt)) < 1e-8)
  else count.cuts++
  if (expect != null) assert.equal(!!shutter, expect)
  if (prefs.matches) assert(!shutter)
  const target = h.target()
  h.restore()
  assert(camera.projectionMatrix.equals(raw))
  assert.equal(h.swap(), !!target)
  if (target) assert.equal(u.presentation.value, target.texture)
}
eye.set(12, 42, 31)
for (const dt of [1 / 12, 1 / 24, 1 / 30, 1 / 60, 1 / 90, 1 / 120, 1 / 144, 1 / 240]) {
  for (const native of [true, false]) {
    h.reset()
    frame(native, dt, null, 0, false)
    frame(native, dt, null, 0, false)
    camera.rotation.y += dt * 1.63
    frame(native, dt, null, 0, true)
    frame(native, dt, null, 0, false)
    prefs.matches = true
    camera.rotation.y -= dt * 1.63
    frame(native, dt, null, 0, false)
    prefs.matches = false
    eye.x += 18
    frame(native, dt, null, 0, false)
    frame(native, 0.091, null, 0, false)
    frame(native, 0, null, 0, false)
    camera.rotation.y += 1
    frame(native, dt, null, 0, false)
  }
}
function position(q) {
  const { bodyLean: a, bodyPitch: b, heaveLoad: y } = car.userData.load
  const rise = -a * q.x + b * q.z,
    scale = q.y - 0.443 + 0.5 * rise
  const v = new Vector3(
    q.x + a * scale,
    q.y + rise + y - 0.5 * (a * a + b * b) * (q.y - 0.443),
    q.z - b * scale,
  )
  v.applyQuaternion(car.quaternion).add(car.position)
  const angle = (v.x - eye.x) / R,
    r = R - v.y
  return v
    .set(r * sin(angle), R - eye.y - r * cos(angle), v.z - eye.z)
    .applyMatrix4(camera.matrixWorldInverse)
}
function project(v, m) {
  return v
    .clone()
    .applyMatrix4(m)
    .multiply(new Vector3(960, 540, 0))
}
for (let model = 0; model < 8; model++) {
  for (const native of [true, false]) {
    h.reset()
    const w = halfWidth(model),
      l = halfLength(model),
      height = roofHeight(model)
    let previous
    for (let j = 0; j < 480; j++) {
      const s = j / 60,
        t = s + 1.02 * model
      const yaw = 1.35 * sin(t * 0.49),
        lean = 0.063 * sin(1.37 * t),
        pitch = 0.056 * cos(t * 0.71)
      car.position.set(47019 + j * 0.29, model * 125, -33200 - j * 0.156)
      car.rotation.set(-0.086 * sin(t), Math.PI - yaw, 0.027 * cos(t), 'YXZ')
      car.userData.load = { bodyPitch: pitch, bodyLean: lean, heaveLoad: 0.026 * sin(t * 1.61) }
      eye.copy(car.position).add(off.set(-7 * sin(yaw), 2.194, 7 * cos(yaw)))
      camera.rotation.set(-0.157, -yaw, 0.015 * sin(t), 'YXZ')
      frame(native, 1 / 60, car, model)
      const P = []
      if (j >= 2) assert(u.dieSize.value.equals(die.set(w, height, l)))
      for (const point of [
        [-0.73, 0.42, -l],
        [0.71, 0.55, -l],
        [0, height, 0.015],
        [-w, 0.85, 1.56],
      ]) {
        const local = new Vector3(...point),
          view = position(local)
        P.push(project(view, camera.projectionMatrix))
        if (j < 2) continue
        const estimated = view.applyMatrix4(u.toCoachwork.value)
        delta = max(delta, estimated.distanceTo(local))
        const projected = project(estimated, u.fromCoachwork.value)
        worst = max(worst, projected.distanceTo(previous[P.length - 1]))
        count.projected++
      }
      previous = P
    }
    frame(native, 1 / 60, null, model)
    assert.equal(u.dieSize.value.length(), 0)
  }
}
assert(delta < 0.001)
assert(worst < 0.037)
console.log({ count, worstPixels: worst, metres: delta })

// An independent inverse for each reserved-depth convention. Carry
// the driver's head through a braking turn while the car translates.
const cabin = new Object3D()
cabin.userData.cabin = true
const cm = new Matrix4(),
  dials = []
let disparity = 0,
  maxDepth = 0,
  n = 0
for (const format of ['compact', 'reverse', 'log']) {
  for (const model of [0, 1, 2, 3, 4, 5, 6, 7]) {
    h.reset()
    dials.length = 0
    for (let step = 0; step < 181; step++) {
      const angle = step * 0.00364,
        steer = sin(step * 0.047),
        pitch = -0.035 * cos(step * 0.018)
      eye.set(425 + step * 0.31, 37, 1310 - step * 0.199)
      cabin.rotation.set(pitch, -angle, 0.013 * steer, 'YXZ')
      cabin.position
        .set(-0.028 * steer, 0.006 * cos(step * 0.16), 0.034 * sin(step * 0.073))
        .applyQuaternion(cabin.quaternion)
      camera.rotation.set(pitch - 0.196, -angle + 0.212 * sin(step * 0.033), 0.029 * steer, 'YXZ')
      frame(false, 1 / 60, cabin, model)
      if (step > 1) assert(u.dieSize.value.x < 0)
      cabin.updateMatrix()
      cm.multiplyMatrices(camera.matrixWorldInverse, cabin.matrix)
      for (const [i, q] of [
        [-0.133, -0.298, -0.692],
        [0.614, -0.351, -0.791],
        [0.093, -0.211, -2.43],
        [0.071, 0.127, -0.465],
      ].entries()) {
        const view = off.set(...q).applyMatrix4(cm)
        const z = -view.z
        const out = project(view, camera.projectionMatrix)
        if (step > 1) {
          const unorm = (v) => Math.round(v * 16777215) / 16777215
          const unpacked =
            format === 'compact'
              ? 0.18 / (1.000001192093 - unorm(0.231 - 0.0105 / z))
              : format === 'reverse'
                ? 0.061 / Math.fround(0.416 + 0.0151 / z)
                : 2 ** (unorm(Math.log2(1 + z * 0.036) * 0.0581575) / 0.0581575) - 1
          assert(unpacked > 0 && unpacked < 0.42)
          const measured =
            format === 'compact'
              ? (0.0105 * unpacked) / (0.18 - 0.769001192093 * unpacked)
              : format === 'reverse'
                ? (0.0151 * unpacked) / (0.061 - 0.416 * unpacked)
                : unpacked / 0.036
          maxDepth = max(maxDepth, abs(z - measured))
          const local = view.multiplyScalar(measured / z).applyMatrix4(u.toCoachwork.value)
          const result = project(local, u.fromCoachwork.value)
          disparity = max(disparity, result.distanceTo(dials[i]))
          n++
        }
        dials[i] = out
      }
    }
  }
}
console.log({ cabin: n, disparity, maxDepth })
assert(disparity < 0.01 && maxDepth < 0.00004)
