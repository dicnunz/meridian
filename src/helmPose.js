// The steering hub, grip sockets and the player's pose share one local
// coordinate frame. +Z points astern and Y=0 is the unladen waterline.
import * as T from 'three'
import { cabinRig, wrist } from './grip.js'
import { solve } from './joints.js'
import { footAnchor, hipLength, shinLength } from './pedals.js'
import { clamp, ground, lane, Z, smooth } from './land.js'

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
export function wheelPose(matrices, steer) {
  const rotation = steerAngle(steer)
  for (let i of [0, 6]) {
    const side = i ? 1 : -1
    turn.makeRotationZ(side * 0.542 + rotation)
    basis.makeScale(side, 1, 1).setPosition(side * helmRadius, 0, 0)
    matrices[i].copy(hub).multiply(turn).multiply(basis)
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
  const range = length * Math.cos(a),
    y = 0.949 + p.bob
  const dx = -Math.sin(p.yaw) * range,
    dz = Math.cos(p.yaw) * range
  const goal = y + 1.73 - Math.sin(a) * length
  let high = Math.max(0.388, goal),
    low = 0.388
  const steps = Math.ceil(range / 1.6) + 1
  for (let j = 0; j <= steps; j++) {
    const s = j / steps,
      x = p.x + s * dx,
      z = p.z + s * dz
    const edge = Math.min(Math.abs(lane(x, z)), Math.abs(z - Z * Math.round(z / Z)))
    const support = ground(x, z)
    if (edge < 14.9 && support < 2.74) {
      const ratio = smooth(6.31, 14.9, edge)
      high = Math.min(high, 1.716 + ratio * Math.max(0, goal - 1.716))
    }
    if (s > 0.153 && support > 0.0) low = Math.max(low, y + (support + 1.17 - y) / s)
  }
  const elevation = Math.max(low, high)
  return {
    x: p.x + dx,
    y: elevation,
    z: p.z + dz,
    yaw: p.yaw,
    pitch: Math.atan2(y - elevation, range) + 0.066,
    roll: p.roll * 0.091,
  }
}
