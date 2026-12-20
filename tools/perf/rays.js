// Compare the inter-frame transform with two independent projections of
// the same fixed survey point, from the belt up to the hub of the cylinder.
import assert from 'node:assert/strict'
import { Matrix4, Vector2, Vector3, PerspectiveCamera } from 'three'
import { eyeBridge, travelHistory } from '../../src/travelLens.js'
import { R } from '../../src/land.js'
const { sin, cos, PI, max, abs } = Math
const eye = new Vector3(),
  prior = new Vector3(),
  point = new Vector3(),
  a = new Vector3(),
  b = new Vector3(),
  m = new Matrix4(),
  current = new Matrix4()
let n = 457142
const r = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
function survey(p, eye, v) {
  const a = (p.x - eye.x) / R,
    rad = R - p.y
  return v.set(rad * sin(a), R - eye.y - rad * cos(a), p.z - eye.z)
}
let error = 0,
  projection = 0,
  phases = 0
for (let i = 0; i < 150000; i++) {
  const x = R * 2 * PI * (r() - 0.5),
    y = 14999 * r(),
    z = (r() - 0.5) * 100000
  const step = i % 3 === 0 ? 10000 : 2.78
  prior.set(x, y, z)
  eye.set(x + step * (r() - 0.5), y + step * (r() - 0.5), z + step * (r() - 0.5))
  point.set((r() - 0.5) * R * PI * 2, 15000 * r(), 100000 * (r() - 0.5))
  survey(point, prior, a)
  survey(point, eye, b).applyMatrix4(eyeBridge(m, prior, eye))
  error = max(error, a.distanceTo(b))
}
assert(error < 1e-9, error)
const camera = new PerspectiveCamera(64.3, 16 / 9, 0.043, 151000)
const uniforms = {}
const U = {
  eye: { value: eye },
  sun: { value: new Vector3(0.132, 0.91, -0.249).normalize() },
  motionResolve: { value: true },
  motionHistory: { value: true },
  pixels: { value: new Vector2(384, 216) },
  clock: { value: 0 },
  storm: { value: 0 },
  volume: { value: 1 },
}
const history = travelHistory(uniforms, U)
let previous
function image(expected, dt = 1 / 60, width = 768, samples = 0) {
  U.clock.value += dt
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  current.copy(camera.projectionMatrix)
  const inverse = camera.projectionMatrixInverse.clone()
  history.prepare(camera, width, 432, samples)
  const weight = uniforms.historyWeight.value
  assert.equal(expected, weight > 0)
  if (expected) {
    assert(history.target().width === width)
    assert(uniforms.historyImage.value)
    assert.notEqual(history.target().texture, uniforms.historyImage.value)
    for (let j = 0; j < 5; j++) {
      point.set(eye.x + (r() - 0.5) * 530, eye.y + (r() - 0.5) * 51, eye.z + (r() - 0.5) * 370)
      survey(point, prior, a).applyMatrix4(previous)
      survey(point, eye, b).applyMatrix4(camera.matrixWorldInverse)
      if (abs(b.z) < 0.36) continue
      const direct = b.clone().applyMatrix4(current)
      const sample = b.clone().applyMatrix4(camera.projectionMatrix)
      const jitter = uniforms.motionPhase.value
      assert(abs(sample.x - direct.x - 2 * jitter.x) < 1e-10)
      assert(abs(sample.y - direct.y - 2 * jitter.y) < 1e-10)
      b.applyMatrix4(uniforms.historyProject.value)
      if (abs(a.x) > 3 || abs(a.y) > 3) continue
      projection = max(projection, a.distanceTo(b))
      phases++
    }
  }
  history.restore()
  assert(camera.projectionMatrix.equals(current))
  assert(camera.projectionMatrixInverse.equals(inverse))
  const written = history.target()?.texture
  const rendered = history.swap()
  assert.equal(rendered, !!written)
  if (rendered) assert.equal(uniforms.presentation.value, written)
  previous = current.clone().multiply(camera.matrixWorldInverse)
  prior.copy(eye)
}

eye.set(-18408, 45, 8590)
image(false)
image(false)
for (let i = 0; i < 5000; i++) {
  eye.x += r() - 0.15
  eye.z += r() - 0.57
  eye.y += r() * 0.14 - 0.01
  camera.rotation.set(0.12 * sin(i / 12), 2 * sin(i / 330), 0.025 * sin(i / 70), 'YXZ')
  image(true, i % 2 === 0 ? 1 / 144 : 1 / 30)
}
assert(phases > 3500 && projection < 1e-8)
image(false, 1)
image(false)
image(true)
image(false, 0)
image(false)
image(true)
image(false, -1)
image(false)
image(true)
camera.rotation.y += 1.41
image(false)
image(false)
image(true)
eye.x += 20
image(false)
image(false)
image(true)
image(false, 1 / 60, 960)
image(false, 1 / 60, 960)
image(true, 1 / 60, 960)
image(false, 1 / 60, 768, 4)
image(false, 1 / 60, 768, 4)
image(true, 1 / 60, 768, 4)
for (const item of ['storm', 'volume', 'motionHistory', 'motionResolve']) {
  const prev = U[item].value
  const value = item.startsWith('motion') ? false : 0.426
  U[item].value = value
  image(false)
  U[item].value = prev
  image(false)
  if (!item.startsWith('motion')) image(false)
  image(true)
}
history.reset()
image(false)
console.log({ error, projection, phases })
