import * as T from 'three'
import { clamp, mix, smooth } from '../land.js'
import { lawn } from './toss.js'
import { limbs } from './points.js'
const { cos, sin, PI } = Math
const stroke = new T.Vector3(),
  palm = new T.Vector3(),
  mouth = new T.Vector3()
const elbow = new T.Vector3(),
  wrist = new T.Vector3(),
  shoulder = new T.Vector3()
const axis = new T.Vector3(),
  anchor = new T.Vector3(),
  point = new T.Vector3()
const local = new T.Vector3(),
  finger = new T.Vector3()
const rest = new T.Vector3(0, -1, 0),
  quat = new T.Quaternion(),
  turn = new T.Euler()
const up = new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0))
const rise = new T.Matrix4(),
  orient = new T.Matrix4()
function bone(m, from, to) {
  axis.subVectors(to, from).normalize()
  m.makeRotationFromQuaternion(quat.setFromUnitVectors(rest, axis)).setPosition(from)
}
// The handler uses the traveller's actual hand, cuff and chosen jacket.
// Compute contact after posing the dog so a stroke and a lifted paw keep
// their point of contact even when the animal tilts or rolls its head.
export function presentHand(m, body, arm, toy, treat) {
  const { s, d, phase, stick, reach, press, free, age: t } = m
  const { c, s: b } = s
  const gate = lawn(s, 0, s.gate)
  anchor.set(gate.x, s.field(gate.x, gate.z), gate.z)
  const active = press > 0.003 || reach > 0.002
  const j = body.userData.joints
  const place = (p, k, x, y, z) => {
    p.set(x, y, z)
      .applyMatrix4(j[k])
      .multiplyScalar(d.size)
      .applyQuaternion(body.quaternion)
      .add(body.position)
  }
  function fromWorld(to, p) {
    const dx = p.x - anchor.x,
      dz = p.z - anchor.z
    return to.set(dx * c - dz * b, p.y - anchor.y, dz * c + dx * b)
  }
  function toWorld(to, p) {
    const x = p.x,
      z = p.z
    to.set(x * c + z * b, p.y, z * c - x * b).add(anchor)
  }
  const serve = phase === 'aim' || phase === 'wind'
  const give = phase === 'give'
  place(mouth, 3, 0, 0.602, 0.561)
  if (arm && active) {
    arm.visible = true
    arm.position.copy(anchor)
    arm.rotation.y = s.a
    const h = arm.userData.joints
    let grip = 0.076,
      roll = 0,
      yaw = 0.373,
      tip = -0.077
    // Lightly cup a ball or biscuit. The palm starts below the view.
    const swing = phase === 'run' ? 1 : m.throw
    palm.set(0.272, -0.133, -0.213)
    finger.set(0.024, -0.091, 0)
    if (serve || phase === 'run') {
      const yo = m.up
      const release = smooth(0.191, 1, swing)
      const high = 0.487 + 0.918 * yo
      const span = mix(-0.324, -0.397, release)
      palm.set(0.296 + 0.142 * sin(swing * PI), mix(high, 1.221, release), span + 0.074 * sin(swing * PI))
      palm.y += 0.117 * sin(swing * PI)
      finger.set(0.0536, -0.0874, 0)
      grip = 0.774 - 0.485 * release
      roll = -0.286 * (1 - release)
      tip = 0.319 * release
      if (phase === 'run') {
        palm.z -= 0.258 * smooth(0, 0.341, t)
        palm.y -= 0.164 * smooth(0, 0.34, t)
        grip *= 1 - smooth(0, 0.153, t)
        tip += 0.727 * smooth(0, 0.281, t)
      }
    } else if (give) {
      fromWorld(stroke, mouth)
      // Take the ball under the chin and let it roll into the palm.
      palm.set(0.294, 0.473, -0.346).lerp(stroke, reach)
      palm.y -= 0.016 * (1 - m.hand) * reach
      finger.set(0.0544, -0.094, 0.001)
      grip = 0.111 + 0.642 * m.hand
      yaw = 0.188
    } else if (phase === 'paw') {
      const p = limbs[1][3]
      place(stroke, 21, p[0], 0.014, p[2] + 0.024)
      fromWorld(stroke, stroke)
      // Keep the hand waiting until the paw comes up.
      stroke.y = Math.max(0.224 * d.size, stroke.y) - 0.014
      stroke.z = Math.max(-0.662 * d.size, stroke.z)
      palm.set(0.317, 0.182, -0.34).lerp(stroke, reach)
      finger.set(0.0196, -0.079, 0)
      yaw = 0.24
      grip = 0.173
    } else if (phase === 'pet') {
      const wag = m.pet * (0.5 + 0.5 * sin(8.461 * t))
      place(stroke, 3, 0.037 - 0.018 * wag, 0.766 + 0.004 * sin(t * 5.619), 0.421 - 0.091 * wag)
      fromWorld(stroke, stroke)
      palm.set(0.361, 0.801, -0.419).lerp(stroke, reach)
      palm.y += 0.163 * sin(reach * PI)
      finger.set(0.018, -0.089, -0.008)
      yaw = 0.384
      tip = 0.093 + 0.112 * wag
      roll = PI - 0.228
      grip = 0.144 + 0.068 * wag
    } else if (phase === 'treat') {
      place(stroke, 4, 0, 0.604, 0.582)
      fromWorld(stroke, stroke)
      stroke.z += 0.058
      stroke.y -= 0.019
      palm.set(0.293, 0.416, -0.331).lerp(stroke, reach)
      finger.set(0.022, -0.091, 0)
      tip = 0.066
      grip = 0.173
    }
    // Fold behind the camera as the hand leaves the shot.
    palm.x += 0.219 * (1 - press)
    palm.y -= 0.721 * (1 - press)
    palm.z += 0.126 * (1 - press)
    rise.makeRotationFromEuler(turn.set(tip, yaw, roll, 'YXZ'))
    orient.multiplyMatrices(rise, up)
    wrist.copy(palm).sub(local.copy(finger).applyMatrix4(orient))
    h[11].copy(orient).setPosition(wrist)
    elbow.set(0.117, -0.111, 0.205).normalize().multiplyScalar(0.259).add(wrist)
    shoulder.set(0.077, 0.062, 0.273).normalize().multiplyScalar(0.303).add(elbow)
    bone(h[10], elbow, wrist)
    bone(h[9], shoulder, elbow)
    h.grasp = grip
    toWorld(point, palm)
    if (phase === 'treat' && t < 1.264) {
      const nibble = smooth(0.914, 1.273, t)
      treat.visible = true
      treat.position.copy(point)
      treat.position.y += 0.006
      treat.position.lerp(mouth, nibble)
      treat.rotation.set(-PI * 0.5, s.a + 0.278, 0.146, 'YXZ')
      treat.scale.setScalar(1 - 0.82 * nibble)
    }
  }
  if (serve && active) {
    toy.position.copy(point)
    toy.visible = true
    toy.rotation.set(m.time, 0.361, s.a)
  }
  if (free || stick > 0.001) {
    toy.visible = true
    toy.position.set(m.ball.x, m.ball.y, m.ball.z).lerp(mouth, stick)
    if (give && active) toy.position.lerp(point, m.hand)
    toy.rotation.set(m.ball.spin * 0.563, s.a + m.ball.spin * 0.127, m.ball.spin * 0.793)
  }
  if (give) {
    toy.visible = active || m.hand < 0.99
  }
}
