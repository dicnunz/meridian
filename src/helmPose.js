// The steering hub, grip sockets and the player's pose share one local
// coordinate frame. +Z points astern and Y=0 is the unladen waterline.
import * as T from 'three'
import { swivelAt, swivelTurn, throttleGrip } from './valley/keel/pattern.js'
import { cabinRig, wrist } from './grip.js'
import { solve } from './joints.js'
import { footAnchor, hipLength, shinLength } from './pedals.js'
import { clearArm } from './valley/keel/abutments.js'
import { clamp, ground, roadGap, smooth } from './land.js'

export const helmHub = [-0.265, 1.196, -0.272],
  helmTilt = -0.438,
  helmRadius = 0.202
export const seatEye = [helmHub[0], 1.687, 0.105]
export const steerAngle = (s) => -0.772 * s
const hub = new T.Matrix4().makeRotationX(helmTilt).setPosition(...helmHub)
const turn = new T.Matrix4(),
  basis = new T.Matrix4()
const target = new T.Vector3(),
  shoulder = new T.Vector3(),
  pole = new T.Vector3()
const x = helmHub[0]

export function deckRig() {
  const bones = [...cabinRig(), ...cabinRig(), new T.Matrix4().makeTranslation(...seatEye)]
  for (let i of [0, 6]) {
    const side = i ? 1 : -1
    bones[i + 5].makeRotationY(-0.086 * side).setPosition(x + side * 0.18, 0.336, -0.134)
    shoulder.set(x + side * 0.119, 0.987, 0.238)
    target.set(...footAnchor).applyMatrix4(bones[i + 5])
    pole.set(0.24 * side, 0.748, -0.85)
    solve(bones, i + 3, hipLength, shinLength, shoulder, target, pole)
  }
  return bones
}
// Unit grip describes the closed hand at the actual centre of the
// brass and timber handles. Both palms clear the controls before
// their respective elbows fall to the resting position.
const shaft = new T.Vector3()
export function leverCentre(gas, p) {
  return p
    .set(...throttleGrip)
    .applyMatrix4(turn.makeRotationX(swivelTurn(gas)))
    .add(shaft.set(...swivelAt))
}
export function palmOpen(progress) {
  return 1 - smooth(0.739, 1, progress)
}
function drawBack(m, side, t) {
  if (t >= 1) return
  const q = m.elements
  t = smooth(0, 0.737, t)
  const leave = 1 - t,
    arc = t * leave * 4,
    open = palmOpen(t)
  if (side < 0) {
    q[12] -= 0.019 * leave + 0.067 * arc + 0.026 * open
    q[13] += 0.034 * open - 0.292 * smooth(0.347, 1, leave)
    q[14] += 0.319 * leave + 0.094 * arc
    m.multiply(turn.makeRotationX(-0.712 * leave))
  } else {
    q[12] -= 0.098 * leave
    q[13] += 0.063 * open + 0.116 * arc + 0.021 * leave
    q[14] += 0.14 * leave + 0.031 * arc
    m.multiply(turn.makeRotationX(-0.378 * leave))
  }
}
export function wheelPose(matrices, steer, gas, left = 1, right = 1) {
  const rotation = steerAngle(steer)
  for (let i of [0, 6]) {
    const side = i ? 1 : -1
    if (i && gas != null) {
      leverCentre(gas, target)
      turn.makeRotationX(-0.178 - 0.123 * gas)
      basis.makeRotationZ(Math.PI / 2)
      matrices[i].copy(turn).multiply(basis).setPosition(target)
    } else {
      turn.makeRotationZ(side * 0.542 + rotation)
      basis.makeScale(side, 1, 1).setPosition(side * helmRadius, 0, 0)
      matrices[i].copy(hub).multiply(turn).multiply(basis)
    }
    drawBack(matrices[i], side, i ? right : left)
    target.set(...wrist).applyMatrix4(matrices[i])
    shoulder.set(x + side * 0.221, 1.461, 0.163)
    const d = shoulder.distanceTo(target)
    if (d > 0.619) shoulder.lerp(target, 1 - 0.619 / d)
    pole.set(0.378 * side, -0.936, 0.194)
    solve(matrices, i + 1, 0.319, 0.31, shoulder, target, pole)
  }
}
// Keep the camera on the water side of a causeway's concrete deck.
// The arc blends down on the approach, so it never cuts up through it.
export function followSkiff(p, aspect = 1.6, fov = 65) {
  const scale = clamp(0.64 / Math.tan((fov * Math.PI) / 360), 0.824, 1.84) * clamp(1.39 / aspect, 1, 2.087)
  const a = clamp(p.pitch, -1.29, 0.178)
  const length = scale * (8.78 + 0.052 * Math.abs(p.v))
  const radius = length * Math.cos(a),
    y = 0.949 + p.bob
  const ux = -Math.sin(p.yaw),
    uz = Math.cos(p.yaw)
  let range = clearArm(p.x, p.z, ux, uz, radius)
  const dx = ux * range,
    dz = uz * range
  const goal = y + 1.73 - Math.sin(a) * length * (range / radius)
  let high = Math.max(0.388, goal),
    low = 0.388
  const steps = Math.ceil(range / 1.38) + 1
  let lastClear = range,
    ceiling = Infinity
  for (let j = 0; j <= steps; j++) {
    const s = j / steps,
      x = p.x + s * dx,
      z = p.z + s * dz
    const edge = roadGap(x, z)
    const support = ground(x, z)
    if (edge < 14.9 && support < 2.74) {
      const ratio = smooth(6.31, 14.9, edge)
      ceiling = Math.min(ceiling, 1.716 + ratio * Math.max(0, Math.max(goal, 3.11) - 1.716))
      high = Math.min(high, 1.716 + ratio * Math.max(0, goal - 1.716))
    }
    if (s > 0.153 && support > 0.0) {
      // A viewing ray passes through the bank before it can clear
      // the slab. Pull the eye onto the water side of the obstruction.
      if (lastClear === range) {
        let a = 0,
          b = s
        for (let i = 0; i < 7; i++) {
          const m = (a + b) * 0.5
          if (ground(p.x + m * dx, p.z + m * dz) > 0.0) b = m
          else a = m
        }
        lastClear = range * Math.max(0.05, a - 0.079 / range)
      }
      low = Math.max(low, y + (support + 1.17 - y) / s)
    }
  }
  if (low > ceiling) {
    range = lastClear
    low = 0.388
  }
  const elevation = Math.max(low, high, 0.41 + 1.243 * (1 - smooth(1.29, 4.58, range)))
  return {
    x: p.x + range * ux,
    y: elevation,
    z: p.z + range * uz,
    yaw: p.yaw,
    pitch: Math.atan2(y - elevation, range) + 0.066,
    roll: p.roll * 0.091,
  }
}
