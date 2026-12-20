// Validate every endpoint of the fast-moving sunlight shadow, including
// the ankle and wrist offsets. The reference builds the transforms with
// world-space vectors and intersects a sloping plane directly.
import assert from 'node:assert/strict'
import { Vector3, Matrix4, Object3D, Plane, Ray } from 'three'
import { stride } from '../../src/borough/footways/gait.js'
import { shadowFrame, projectWalker } from '../../src/bell/silhouette.js'
import { R } from '../../src/land.js'

const rand = (() => {
  let seed = 93917
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
})()
const actor = new Object3D()
const joints = (actor.userData.joints = Array.from({ length: 15 }, () => new Matrix4()))
const frame = shadowFrame()
const origin = new Vector3()
const pitch = new Vector3(1, 0, 0),
  up = new Vector3(0, 1, 0),
  axis = new Vector3(0, 0, 1)
const V = (x, y, z) => new Vector3(x, y, z)
function probe(point, j) {
  // Don't use the tangent-plane formula from the renderer here.
  const links = [1, 0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 2]
  const offsets = {
    1: [0.372, 0.008],
    2: [0.132, 0.023],
    5: [-0.037, 0.052],
    8: [-0.037, 0.052],
    11: [-0.071, 0],
    14: [-0.071, 0],
    15: [-0.012, 0],
  }
  const [y, z] = offsets[j] || [0, 0]
  return point
    .set(0, y, z)
    .applyMatrix4(joints[links[j]])
    .multiply(actor.scale)
    .applyQuaternion(actor.quaternion)
}
let worst = 0,
  under = 0,
  above = 0,
  dim = 0,
  full = 0,
  points = 0
const n = Number(process.argv[2]) || 3248
for (let i = 0; i < n; i++) {
  const eye = V(rand() * R, 1717 * rand(), -32561 + rand() * 9170)
  actor.position.copy(eye).add(V((rand() - 0.5) * 104, -rand() * 3, (rand() - 0.5) * 104))
  actor.rotation.y = rand() * Math.PI * 2
  const t = (actor.position.x - eye.x) / R
  const slope = i % 5 ? { u: (rand() - 0.5) * 0.415, v: (rand() - 0.5) * 0.386 } : null
  const dx = slope?.u || 0,
    dz = slope?.v || 0
  const size = 0.916 + rand() * 0.246
  const width = size * (0.813 + rand() * 0.326)
  actor.scale.set(width, size, width)
  stride(joints, i % 24, rand() * 26, rand() * 1.73, 0.77 * (rand() - 0.5), slope, width / size)
  const sun = V(0, 0, 1)
    .applyAxisAngle(pitch, -(1.804 * rand() - 0.218))
    .applyAxisAngle(up, rand() * Math.PI * 2)
  const light = sun.clone().applyAxisAngle(axis, -t)
  const normal = V(-dx, 1, -dz).applyQuaternion(actor.quaternion)
  const den = light.dot(normal)
  const expected =
    den > 0.117 && Math.abs(dx) + Math.abs(dz) <= 0.408 && Math.hypot(light.z, light.x) >= 0.02
  const visible = projectWalker(frame, actor, slope, sun, eye)
  assert.equal(visible, expected)
  if (!visible) {
    under++
    continue
  }
  above++
  if (den < 0.28) dim++
  else full++
  assert(frame.intensity > 0 && frame.intensity <= 1)
  const ground = new Plane().setFromNormalAndCoplanarPoint(normal.normalize(), origin)
  const vx = new Vector3().fromArray(frame.across)
  const vy = new Vector3().fromArray(frame.up)
  vx.x *= 1 - actor.position.y / R
  vy.x *= 1 - actor.position.y / R
  for (let j = 0; j < 16; j++) {
    const joint = probe(new Vector3(), j)
    const ray = new Ray(joint.clone().addScaledVector(light, 3), light.clone().negate())
    const wanted = ray.intersectPlane(ground, new Vector3())
    assert(wanted)
    const x = frame.points[2 * j],
      y = frame.points[2 * j + 1]
    const point = vx.clone().multiplyScalar(x).addScaledVector(vy, y)
    const error = wanted.distanceTo(point)
    worst = Math.max(worst, error)
    assert(error < 0.0000021, 'projection ' + i + ' ' + j + ' ' + error)
    const [cx, cy, w, h] = frame.region
    assert(Math.abs(x - cx) + 0.17 * frame.size < w && Math.abs(y - cy) + 0.17 * frame.size < h)
    points++
  }
}
assert(under && above && dim && full)
console.log(JSON.stringify({ n, above, under, dim, full, points, worst }))
