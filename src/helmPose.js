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
export function followSkiff(p, aspect = 1.6, fov = 65, yaw = p.yaw, pitch = p.pitch) {
  const scale = clamp(0.64 / Math.tan((fov * Math.PI) / 360), 0.824, 1.84) * clamp(1.39 / aspect, 1, 2.087)
  const a = clamp(pitch, -1.29, 0.178)
  const length = scale * (8.78 + 0.052 * Math.abs(p.v))
  const radius = length * Math.cos(a),
    y = 0.949 + p.bob
  const ux = -Math.sin(yaw),
    uz = Math.cos(yaw)
  // Conservative slope of the ray from the steering position to the
  // end stop. A shorter arm only increases its clearance above timber.
  let range = clearArm(p.x, p.z, ux, uz, radius, y, 1.73 / radius - Math.tan(a))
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
    yaw,
    pitch: Math.atan2(y - elevation, range) + 0.066,
    roll: p.roll * 0.091,
  }
}

const eyeOffset = new T.Vector3()
const lookAngles = new T.Euler(0, 0, 0, 'YXZ')
const glance = new T.Quaternion()
const outside = new T.Vector3()
const upAxis = new T.Vector3(0, 1, 0)
// Lean forward into the gap between wheel and glass before translating
// astern. This puts the cap below or behind the viewing cone as the
// camera passes the neck. Keep the move low under the bridge.
export function pilotView(p, boat, eye, camera, u) {
  const q = p.boat,
    r = q.outlook
  const swing = r && (q.view ? u < 1 : u > 0)
  const aim = p.yaw - p.heading
  let pitch = p.pitch
  let head = aim
  if (swing) {
    const reset = 1 - smooth(0, 0.323, u)
    head = (q.view ? r.near[0] : aim) * reset
    pitch = -0.115 + ((q.view ? r.near[1] : pitch) + 0.115) * reset
  }
  if (u < 1) {
    // Orbit the neck when looking aft. Lean closer to see the footwell.
    const behind = smooth(0.806, 2.9, Math.abs(head))
    const lean = smooth(1.016, 1.5, -pitch)
    const near = smooth(0.576, 1.212, -pitch)
    const reach = near * smooth(0.173, 0.792, Math.abs(head)) * (1 - behind)
    eyeOffset.set(...seatEye)
    eyeOffset.x += Math.sin(head) * (0.152 * behind + 0.063 * lean + 0.187 * reach)
    eyeOffset.z += 0.473 * behind - 0.148 * lean * Math.cos(head) - 0.091 * near - 0.094 * reach
    eyeOffset.y += 0.044 * behind - 0.014 * lean
    eye.copy(boat.position).add(eyeOffset.applyQuaternion(boat.quaternion))
    glance.setFromEuler(lookAngles.set(pitch, -head, 0, 'YXZ'))
    camera.quaternion.copy(boat.quaternion).multiply(glance)
    if (!swing) return
  }
  if (u >= 1 && !swing) {
    const pose = followSkiff(p, camera.aspect, camera.fov)
    eye.set(pose.x, pose.y, pose.z)
    camera.rotation.set(pose.pitch, -pose.yaw, pose.roll, 'YXZ')
    return
  }
  const late = smooth(0.312, 1, u)
  const yaw = p.heading + late * (q.view ? aim : r.far[0])
  const tilt = -0.246 + late * ((q.view ? p.pitch : r.far[1]) + 0.246)
  const pose = followSkiff(p, camera.aspect, camera.fov, yaw, tilt)
  const sweep = smooth(0.194, 1, u)
  const arc = smooth(0, 0.201, u) * (1 - smooth(0.224, 0.791, u))
  const headroom = clamp((pose.y - eye.y) * 0.43, 0, 0.61)
  const across = 0.454 - 0.241 * headroom
  eyeOffset.set(across * arc, arc * headroom, -0.169 * arc)
  eye.add(eyeOffset.applyQuaternion(boat.quaternion))
  eye.lerp(outside.set(pose.x, pose.y, pose.z), sweep)
  // Apply the unwrapped orbit after levelling. Slerping the orbit as
  // well would change direction at 180 degrees during a mouse drag.
  glance.setFromEuler(lookAngles.set(pose.pitch, -p.heading, pose.roll, 'YXZ'))
  camera.quaternion.slerp(glance, smooth(0.115, 0.917, u))
  camera.quaternion.premultiply(glance.setFromAxisAngle(upAxis, p.heading - yaw))
}
