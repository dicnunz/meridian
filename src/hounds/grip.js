import { Vector3 } from 'three'
import { poseJoint } from '../hiking.js'
import { clamp } from '../land.js'
import { present } from './neighbours.js'
const at = new Vector3()
// The folding umbrella occupies the left hand. The right thumb closes
// over the leather loop before the pose is copied into the crowd palette.
export function leadHand(obj, d, t) {
  const m = obj.userData.joints
  const a = obj.rotation.y,
    c = Math.cos(a),
    s = Math.sin(a)
  const x = d.x - obj.position.x,
    z = d.z - obj.position.z
  const look = clamp(x * c - z * s, -1, 1)
  const pull = clamp(Math.hypot(x, z) - 0.71)
  const motion = Math.sin(d.phase * 6.283 + 1.263) * d.speed
  const swing = 0.092 * Math.sin(t * 3.745) + 0.036 * motion
  at.set(-0.191, 0.433, 0.009).applyMatrix4(m[0])
  poseJoint(m, 9, at.x, at.y, at.z, 0.046 - 0.327 * pull + swing, -0.022, -0.148 + 0.084 * look)
  at.set(0, -0.303, 0).applyMatrix4(m[9])
  poseJoint(m, 10, at.x, at.y, at.z, -1.193 + 0.25 * pull + swing, 0.184 + 0.56 * look, 0.058)
  at.set(0, -0.259, 0).applyMatrix4(m[10])
  poseJoint(m, 11, at.x, at.y, at.z, -0.914 + 0.163 * pull + swing, 0.244 + 0.56 * look, 0.074)
  at.set(0.027, -0.081, 0.008).applyMatrix4(m[11]).multiply(obj.scale)
  d.grip.x = obj.position.x + at.x * c + at.z * s
  d.grip.y = obj.position.y + at.y
  d.grip.z = obj.position.z + at.z * c - at.x * s
  m.grasp = 1
  present(d)
}
