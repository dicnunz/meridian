// Exercise both real grip and release poses with the skin deformation
// used by the shader. Measure the hand and all finger pads against
// the starboard lever and the radial cross-section of the wheel.
import { Vector3, Matrix4 } from 'three'
import assert from 'node:assert/strict'
import { drivingGear } from '../../../src/gloves.js'
import { wrist } from '../../../src/grip.js'
import {
  helmTilt,
  helmHub,
  helmRadius,
  deckRig,
  wheelPose,
  palmOpen,
  leverCentre,
  steerAngle,
} from '../../../src/helmPose.js'
import { swivelAt, swivelTurn, throttleGrip } from '../../../src/valley/keel/pattern.js'

const { PI, hypot, max, min, abs, cos, sin, atan2 } = Math
const a = drivingGear(true).attributes
const hub = new Matrix4().makeRotationX(helmTilt).setPosition(...helmHub)
const axle = hub.clone().invert()
const lever = new Matrix4(),
  grip = new Matrix4()
const rig = deckRig()
const v = new Vector3(),
  p = new Vector3(),
  q = new Vector3()
const f = new Vector3(),
  c = new Vector3(),
  b = new Vector3()
const raw = a.position.array,
  flex = a.flex.array
assert(raw.every(Number.isFinite) && flex.every(Number.isFinite) && a.flex.count === a.position.count)
const left = [],
  right = []
for (let j = 0; j < a.joint.count; j++) {
  if (a.joint.getX(j) === 0) left.push(j)
  if (a.joint.getX(j) === 6) right.push(j)
}
const minDist = {},
  steps = {}
let ik = 0,
  hubGap = 0,
  total = 0,
  samples = 0
function check(tag, d, j, data) {
  if (minDist[tag] == null || d < minDist[tag]) {
    minDist[tag] = d
    steps[tag] = [j, a.kind.getX(j), ...data]
  }
}
function sample(steer, gas, t) {
  total++
  wheelPose(rig, steer, gas, t, t)
  lever.makeRotationX(swivelTurn(gas)).setPosition(...swivelAt)
  grip
    .makeTranslation(...throttleGrip)
    .premultiply(lever)
    .invert()
  const at = leverCentre(gas, c)
  const alpha = steerAngle(steer)
  for (let i of [0, 6]) {
    v.set(...wrist).applyMatrix4(rig[i])
    b.set(0, -0.31, 0).applyMatrix4(rig[i + 2])
    p.set(0, -0.319, 0).applyMatrix4(rig[i + 1])
    q.setFromMatrixPosition(rig[i + 2])
    ik = max(ik, v.distanceTo(b), p.distanceTo(q))
    if (t === 1) {
      f.setFromMatrixPosition(rig[i])
      if (i) hubGap = max(hubGap, at.distanceTo(f))
      else {
        f.applyMatrix4(axle)
        hubGap = max(hubGap, hypot(f.z, hypot(f.x, f.y) - helmRadius))
      }
    }
    const data = [t, steer, gas]
    const blank = palmOpen(t),
      step = t < 1 ? 'leaving' : 'holding'
    for (const j of i ? right : left) {
      samples++
      v.set(
        raw[3 * j] + blank * flex[j * 4],
        raw[3 * j + 1],
        raw[3 * j + 2] + blank * flex[j * 4 + 1],
      ).applyMatrix4(rig[i])
      q.copy(v).applyMatrix4(axle)
      const phase = atan2(q.y, q.x) - alpha
      const r = 0.016 + 0.00117 * cos(14 * phase) + 0.000206 * cos(phase * 21)
      const ring = hypot(hypot(q.x, q.y) - helmRadius, q.z) - r
      check((i ? 'across' : 'rim') + step, ring, j, data)
      q.copy(v).applyMatrix4(grip)
      const w = abs(q.x),
        block = w > 0.056 ? 0.022 : 0.01865
      const leverRadius = hypot(q.y, q.z) - block
      const clearance = max(leverRadius, q.x - 0.095, -q.x - 0.075)
      check((i ? 'lever' : 'through') + step, clearance, j, data)
      const stem = max(-q.y - 0.212, q.y, hypot(q.x + throttleGrip[0], q.z) - 0.018)
      check('stem' + step, stem, j, data)
      const dx = abs(v.x - 0.32) - 0.245
      const y = v.y - 1.112,
        z = v.z + 0.437
      const dv = abs(y - 0.367 * z) / 1.065 - 0.165,
        dw = (z + 0.367 * y) / 1.065 - 0.014
      check('chart', max(dx, dv, dw), j, data)
      check('under', v.y - 0.833, j, data)
    }
  }
}
for (let i = 0; i <= 400; i++) {
  const t = i / 400,
    k = 2 * t - 1
  sample(k, k, 1)
  sample(-k, k, 1)
  sample(0, 0, t)
}
console.log({ total, samples, ik, hubGap, minDist, steps })
assert(ik < 1e-7 && hubGap < 1e-7)
for (const stage of ['holding', 'leaving']) {
  assert(minDist['rim' + stage] > -0.0005 && minDist['lever' + stage] > -0.0005)
  assert(minDist['stem' + stage] > 0.017)
  assert(minDist['across' + stage] > 0.14 && minDist['through' + stage] > 0.29)
}
assert(minDist.chart > 0.046 && minDist.under > 0.08)
