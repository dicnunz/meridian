import * as T from 'three'
import assert from 'node:assert/strict'
import { drivingGear } from '../src/gloves.js'
import { hub, tilt, rimRadius, cabinRig, driverPose, wrist } from '../src/grip.js'
const geometry = drivingGear()
const { position, joint, normal } = geometry.attributes
assert.equal(position.count, normal.count)
assert.equal(position.count, joint.count)
assert(position.count > 5000)
assert(Math.max(...geometry.index.array) < position.count)
for (let attr of Object.values(geometry.attributes)) assert(attr.array.every(Number.isFinite))
const poses = cabinRig(),
  rim = new T.Matrix4()
    .makeRotationX(tilt)
    .setPosition(...hub)
    .invert()
const centre = new T.Vector3(),
  w = new T.Vector3(),
  target = new T.Vector3(),
  elbow = new T.Vector3()
const point = new T.Vector3(),
  n = new T.Vector3()
let maxError = 0,
  reach = 0,
  posesTested = 0,
  lowest = 5,
  inside = 0,
  points = 0,
  normals = 0
for (let i = 0; i < position.count; i++) {
  n.fromBufferAttribute(normal, i)
  if (Math.abs(n.length() - 1) > 0.01) normals++
}
assert.equal(normals, 0)
for (let hand of [-1, 1])
  for (let k = -1000; k <= 1000; k++) {
    const m = driverPose(poses, hand, k / 1000)
    posesTested++
    centre.setFromMatrixPosition(m[0]).applyMatrix4(rim)
    assert(Math.abs(centre.length() - rimRadius) < 0.0001 && Math.abs(centre.z) < 0.0001)
    w.set(...wrist).applyMatrix4(m[0])
    elbow.setFromMatrixPosition(m[2])
    target.set(0, -0.319, 0).applyMatrix4(m[1])
    assert(target.distanceTo(elbow) < 0.0001)
    target.set(0, -0.31, 0).applyMatrix4(m[2])
    maxError = Math.max(maxError, w.distanceTo(target))
    reach = Math.max(reach, w.distanceTo(centre.setFromMatrixPosition(m[1])))
    assert(w.x * hand > -0.145)
    if (k % 50 === 0)
      for (let i = 0; i < position.count; i++) {
        if (Math.floor(joint.getX(i) / 6) !== (hand === -1 ? 0 : 1)) continue
        const segment = joint.getX(i) % 6
        if (segment > 2) continue
        point.fromBufferAttribute(position, i).applyMatrix4(m[segment])
        lowest = Math.min(lowest, point.length())
        points++
        if (segment === 0) continue
        point.applyMatrix4(rim)
        const gap = Math.hypot(Math.hypot(point.x, point.y) - rimRadius, point.z)
        if (gap < 0.016) inside++
      }
  }
console.log({ points, posesTested, maxError, reach, lowest, inside })
assert(maxError < 0.0002 && lowest > 0.135 && inside === 0)
