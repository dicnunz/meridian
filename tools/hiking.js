import fs from 'node:fs'
import * as T from 'three'
import assert from 'node:assert/strict'
import { canHike, hikePose, faceTrail, advanceHiker, trailCamera, trailCycle } from '../src/hiking.js'
import { C, X, Z, wrap, floor, setHeightMap, hash } from '../src/land.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))

const origin = new T.Vector3()
const joints = Array.from({ length: 15 }, () => new T.Matrix4())
let poses = 0,
  wallTests = 0,
  minHeight = 5,
  maxHeight = 0,
  minY = 5,
  clearance = 5,
  range = 0,
  maxShift = 0
const p = {
  mode: 'walk',
  yaw: 0,
  pitch: -0.17,
  zoom: 1,
  footView: true,
  x: 0,
  y: 1.72,
  z: 0,
  bob: 0,
  now: 0,
  vy: 0,
}
assert(canHike(p))
for (let key of ['pod', 'wet', 'deck', 'lift', 'climb', 'spill', 'cafeSeat', 'derby', 'scope'])
  assert(!canHike({ ...p, [key]: true }))
for (let speed of [0, 0.381, 1.5, 2.71, 3.45, 6.22, 7.8]) {
  const last = Array.from({ length: 15 }, () => new T.Vector3())
  const h = faceTrail(p)
  h.speed = speed
  let n = 281
  for (let j = 0; j <= n; j++) {
    h.gait = j / n
    hikePose(joints, p, ((j / n) * trailCycle(speed)) / Math.max(0.5, speed), () => 0)
    poses++
    for (let i = 0; i < 15; i++) {
      const bone = joints[i]
      assert(Math.abs(bone.determinant() - 1) < 0.0000001)
      origin.setFromMatrixPosition(bone)
      if (j) maxShift = Math.max(maxShift, origin.distanceTo(last[i]))
      last[i].copy(origin)
    }
    const height = last[2].y + 0.267
    maxHeight = Math.max(maxHeight, height)
    minHeight = Math.min(minHeight, height)
    let low = 5
    for (let i of [3, 6]) {
      assert(Math.abs(last[i].distanceTo(last[i + 1]) - 0.437) < 1e-6)
      assert(Math.abs(last[i + 1].distanceTo(last[i + 2]) - 0.43) < 1e-6)
      assert(last[i + 1].z >= Math.min(last[i].z, last[i + 2].z) - 0.001)
      for (let z of [-0.061, 0.183])
        low = Math.min(low, origin.set(0, -0.087, z).applyMatrix4(joints[i + 2]).y)
    }
    for (let i of [9, 12]) {
      assert(Math.abs(last[i].distanceTo(last[i + 1]) - 0.303) < 1e-6)
      assert(Math.abs(last[i + 1].distanceTo(last[i + 2]) - 0.259) < 1e-6)
    }
    minY = Math.min(minY, low)
  }
  if (!speed) continue
  p.x = C / 2 - 0.003
  p.impact = 0
  faceTrail(p)
  for (let j = 0; j < 600; j++) {
    const old = p.x
    p.x = wrap(p.x + speed / 60)
    advanceHiker(p, old, 0, 1 / 60)
  }
  assert(Math.abs(p.impact - (20 * speed) / trailCycle(speed)) < 1.001)
  assert(Math.abs(p.hiker.heading - Math.PI / 2) < 0.0001)
  for (let j = 0; j < 60; j++) advanceHiker(p, p.x, 0, 1 / 60)
  assert(p.hiker.speed < 0.0001)
}
const open = () => false
for (let j = -31; j <= 31; j++)
  for (let k = -32; k < 32; k++) {
    const x = k * X + 478 * hash(k, j, 889),
      z = j * Z + 734 * hash(k, j, 24)
    let y = floor(x, z) + 1.72
    if (y < 2) continue
    Object.assign(p, {
      x,
      y,
      z,
      pitch: -1.31 + 1.643 * hash(k, j, 91),
      yaw: hash(k, j, 731) * 6.284,
      walkRig: null,
    })
    const view = trailCamera(p, 44 + 38 * hash(k, j, 228), 0.45 + 2.1 * hash(k, j, 8), open)
    if (!view) continue
    assert(Object.values(view).every(Number.isFinite))
    clearance = Math.min(clearance, view.y - floor(view.x, view.z))
    range = Math.max(range, Math.hypot(view.x - x, view.z - z, view.y - y))
    p.walkRig = null
    p.pitch = -0.16
    p.yaw = 0
    const wall = (x, y, testZ, r) => testZ + r > z + 0.8
    assert.equal(trailCamera(p, 67, 1.6, wall), null)
    const railing = (x, y, testZ, r) => testZ + r > z + 2.44
    p.walkRig = null
    const near = trailCamera(p, 67, 1.6, railing)
    if (near) assert(near.z + 0.18 < z + 2.44)
    wallTests++
  }
console.log({ poses, minHeight, maxHeight, maxShift, minY, wallTests, clearance, range })
assert(clearance >= 0.148 && range < 6.8)
assert(minHeight > 1.52 && maxHeight < 1.826 && maxShift < 0.08 && minY > -0.038)
