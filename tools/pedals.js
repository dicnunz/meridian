import * as T from 'three'
import assert from 'node:assert/strict'
import { drivingGear } from '../src/gloves.js'
import { hub, tilt, rimRadius, cabinRig, driverPose } from '../src/grip.js'
import {
  shoePose,
  hipLength,
  shinLength,
  footAnchor,
  animateFeet,
  angleAt,
  pedalPosition,
} from '../src/pedals.js'
const geometry = drivingGear()
const { position, joint } = geometry.attributes
const poses = cabinRig(),
  rim = new T.Matrix4()
    .makeRotationX(tilt)
    .setPosition(...hub)
    .invert()
const point = new T.Vector3(),
  other = new T.Vector3(),
  target = new T.Vector3()
let tested = 0,
  posesTested = 0,
  bad = 0,
  maxError = 0,
  minRim = 2,
  below = 0,
  gasDefault = 17,
  dash = 0,
  outside = 0,
  seat = 0,
  minGap = 12
for (let side of [-1, 1])
  for (let s = 0; s <= 100; s++)
    for (let g = 0; g <= 10; g++) {
      const m = driverPose(poses, side, s / 50 - 1)
      shoePose(m, side, s / 100, g / 10)
      posesTested++
      point.setFromMatrixPosition(m[4])
      other.set(0, -hipLength, 0).applyMatrix4(m[3])
      target.set(...footAnchor).applyMatrix4(m[5])
      maxError = Math.max(
        maxError,
        point.distanceTo(other),
        target.distanceTo(other.set(0, -shinLength, 0).applyMatrix4(m[4])),
      )
      const idx = side === -1 ? 0 : s > 50 ? 1 : 2
      if (side < 0 || s === 0 || s === 100) {
        const plane = new T.Matrix4()
          .makeRotationX(angleAt(idx, s / 100, g / 10))
          .setPosition(...pedalPosition(idx))
          .invert()
        point.set(0, 0, -0.171).applyMatrix4(m[5]).applyMatrix4(plane)
        minGap = Math.min(minGap, point.y)
        assert(Math.abs(point.y) < 1e-6)
      }
      if (s % 5 !== 0 || g % 2 !== 0) continue
      for (let i = 0; i < position.count; i++) {
        const j = joint.getX(i) - (side < 0 ? 0 : 6)
        if (j < 3 || j > 5) continue
        tested++
        point.fromBufferAttribute(position, i).applyMatrix4(m[j])
        if (point.y < -0.992) below++
        if (point.z < -0.555 && point.y > -0.719) dash++
        if (point.x > 0.261 || point.x < -0.511) outside++
        if (point.z > -0.187 && point.y < -0.768) seat++
        point.applyMatrix4(rim)
        const r = Math.hypot(Math.hypot(point.x, point.y) - rimRadius, point.z)
        minRim = Math.min(minRim, r)
        if (r < 0.021) bad++
      }
    }
const results = []
for (let hz of [30, 48, 60, 90, 120, 144, 240]) {
  const p = { pressGas: 0, switchFoot: 0, braking: false }
  for (let i = 0; i < hz; i++) animateFeet(p, 1, 1 / hz)
  assert(p.pressGas > 0.9999 && p.switchFoot === 0)
  p.braking = true
  for (let i = 0; i < hz; i++) animateFeet(p, 1, 1 / hz)
  assert(p.pressGas < 0.0001 && p.switchFoot > 0.9999)
  p.braking = false
  for (let i = 0; i < hz; i++) animateFeet(p, 0, 1 / hz)
  assert(p.pressGas < 0.0001 && p.switchFoot < 0.0001)
  results.push(hz)
}
console.log({ posesTested, tested, maxError, bad, minRim, below, dash, outside, seat, minGap, results })
assert(maxError < 0.0001 && below + bad + dash + outside === 0)
