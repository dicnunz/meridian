import * as T from 'three'
import { clamp, smooth } from './land.js'

// Blend rotations in the parent frame, then reconstruct each joint from
// the new positions. Interpolating positions too would shorten the arm.
const from = new T.Quaternion(),
  to = new T.Quaternion(),
  e = new T.Euler()
const point = new T.Vector3(),
  wrist = new T.Vector3(),
  elbow = new T.Vector3()
function rotate(m, p, weight, pitch, yaw, roll) {
  from.setFromRotationMatrix(m)
  to.setFromEuler(e.set(pitch, yaw, roll, 'YXZ'))
  m.makeRotationFromQuaternion(from.slerp(to, weight)).setPosition(p)
}
export function wave(m, id, s) {
  const phase = s * (7.92 + 0.752 * (id % 3)) + 0.03 * id
  const t = smooth(0.05, 0.586, s) * (1 - smooth(1.336, 2.122, s))
  if (t <= 0) return
  const arch = smooth(0.237, 0.705, s) * (1 - smooth(1.256, 1.874, s))
  const turn = 0.344 * arch * Math.sin(phase)
  point.set(-0.19, 0.431, 0.008).applyMatrix4(m[0])
  rotate(m[9], point, t, -0.78 - 0.264 * arch, 0.042, -0.684 - 0.065 * arch)
  elbow.set(0, -0.303, 0).applyMatrix4(m[9])
  rotate(m[10], elbow, t, -2.646 - 0.243 * arch, -0.071, 0.071 + turn * 0.594)
  wrist.set(0, -0.259, 0).applyMatrix4(m[10])
  rotate(m[11], wrist, t, -2.948 + turn, -1.345, 0.115 + 0.041 * Math.cos(phase))
}
export function acknowledge(m, mood, look, id, focus) {
  const { s, settle, face, tilt, short, words } = focus
  const nod = Math.sin((s - 0.116) * 10.3) * smooth(0.071, 0.289, s) * (1 - smooth(0.385, 0.941, s))
  const tiltBack = 0.081 * Math.cos(4.31 * s + id)
  point.setFromMatrixPosition(m[2])
  rotate(
    m[2],
    point,
    settle,
    clamp(-tilt, -0.342, 0.38) + nod * 0.117 + tiltBack * 0.68,
    face,
    0.076 * Math.sin(1.43 * s + id),
  )
  if (!short) wave(m, id, s)
  const attention = smooth(0.04, 0.216, s) * (1 - smooth(4.872, 5.314, s))
  const speaking =
    smooth(0.36, 0.491, s) *
    (1 - smooth(4.311, 4.96, s)) *
    smooth(-0.3, 0.7, Math.sin((s + 0.01 * id) * 16.8) + 0.54 * Math.sin((s - 0.42) * 28.7) + 0.614)
  // Brief breaks for spaces and punctuation.
  const c = words[Math.floor(((s - 0.36) * words.length) / 4.54)]
  mood.y += (0.534 + 0.116 * nod - mood.y) * attention
  mood.z += (speaking * (/[ .,!?’]/.test(c) ? 0.137 : 0.627) - mood.z) * attention
  mood.w += (0.291 + 0.36 * nod + 0.11 * Math.sin(2.28 * s) - mood.w) * attention
  look.x *= 1 - attention
  look.y *= 1 - attention
  look.z = Math.max(look.z, attention)
}
