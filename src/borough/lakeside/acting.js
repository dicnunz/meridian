import { Euler, Matrix4, Vector3, Quaternion } from 'three'
import { clamp, delta } from '../axis.js'
import { solve } from '../../joints.js'
import { smooth, mix } from '../../land.js'
import { drivingMechanism, part } from './carriage.js'
import { knobAt } from './controls.js'
import { durationAt } from './conductor.js'

const { PI, sin, cos, abs, atan2, sqrt, min, max } = Math
const rot = new Euler(),
  axis = new Quaternion(),
  spin = new Vector3(0, 1, 0)
const start = new Vector3(),
  end = new Vector3(),
  pole = new Vector3(),
  offset = new Vector3()
const palm = new Matrix4(),
  relaxed = new Quaternion(),
  bend = new Quaternion()
const feet = [new Vector3(), new Vector3()]
const m = []
m[part.power] = new Matrix4()
m[part.lever] = new Matrix4()
const half = PI * 0.5
function position(m, x, y, z, a = 0, b = 0, c = 0) {
  return m.makeRotationFromEuler(rot.set(a, b, c, 'YXZ')).setPosition(x, y, z)
}
function waist(b, y, x, z, lean, turn, twist, tilt, gaze, tip) {
  position(b[1], x, y, z, 0, turn * 0.231, twist * 0.237)
  position(b[0], x, y, 0.008 + z, lean, turn, twist)
  start.set(0, 0.56, 0.022).applyMatrix4(b[0])
  position(b[2], start.x, start.y, start.z, tilt, gaze, tip)
}
function leg(b, k, x, y, z, yaw, heel) {
  const s = 2 * k - 1,
    i = 3 + 3 * k
  start.set(0.094 * s, 0, 0).applyMatrix4(b[1])
  pole.set(0.066 * s + sin(yaw) * 0.287, 0.0, 1)
  const foot = solve(b, i, 0.437, 0.43, start, end.set(x, y, z), pole)
  position(b[i + 2], foot.x, foot.y, foot.z, heel, yaw)
}
function hand(b, k, v, poleX, lean = -1.369, yaw = 0, tip = 0) {
  const t = 9 + 3 * k,
    side = 2 * k - 1
  start.set(0.19 * side, 0.431, 0.008).applyMatrix4(b[0])
  pole.set(side * poleX, -0.91, -0.716)
  const p = solve(b, t, 0.307, 0.26, start, v, pole)
  position(b[t + 2], p.x, p.y, p.z, lean, yaw, tip)
  return p
}
const rightCentre = new Vector3(0.066, -0.079, 0.003)
const leftCentre = new Vector3(-0.071, -0.078, 0.003)
export function wheelPose(ob, d, t) {
  const { event: e, frame: f, face: id } = d
  const b = ob.userData.joints,
    scale = ob.scale
  const gate = e.dwell ? smooth(0.121, 1.338, durationAt(e)) * smooth(0.41, 1.631, e.departure) : 0
  const check = e.dwell ? smooth(0.0, 0.688, durationAt(e)) * smooth(0.644, 1.37, e.departure) : 0
  const sweep = sin(0.797 * t + id) * 0.071
  const glance = smooth(0.893, 0.992, sin(0.289 * t + id)) * (1 - gate)
  const wave = 0.0064 * sin(1.821 * t + id)
  const pitch = 0.051 + wave + f.braking * 0.027
  const balance = 0.021 * f.swing + 0.018 * gate
  const turn = -0.339 * gate
  const look = sweep * (1 - check) - 0.127 * f.bend - 0.937 * gate - 0.114 * check
  waist(
    b,
    0.891 + wave * 0.396,
    0.004 + balance,
    0,
    pitch,
    turn,
    balance,
    pitch + 0.251 * glance + 0.078 * gate,
    look,
    -0.031 * gate,
  )
  for (let k = 0; k < 2; k++) {
    const side = 2 * k - 1
    leg(b, k, 0.139 * side, 0.089, side * 0.119, side * 0.091, 0)
  }
  const lever = drivingMechanism(m, e, f)
  for (let k = 0; k < 2; k++) {
    const power = k === 1
    const side = power ? 1 : -1
    const [x, y, z] = knobAt(m, power)
    // The curl is modelled around an ellipsoid in the palm frame.
    // Move its centre with the working lever, then solve the elbow
    // from that wrist. Both palms can pivot without letting go.
    const reach = atan2(x - d.x - 0.19 * side, z - d.z)
    const a = 0.369 * reach + (power ? 0.14 * lever : -0.037)
    palm.makeRotationY(a)
    palm.multiply(
      b[11 + 3 * k].makeRotationFromEuler(
        rot.set(-half - 0.103, -side * (half - 0.061), 0.019 * side, 'XYZ'),
      ),
    )
    offset.copy(power ? leftCentre : rightCentre).applyMatrix4(palm)
    end
      .set(x - d.x, y - d.base + (power ? 0.024 : 0), z - d.z)
      .divide(scale)
      .sub(offset)
    const wrist = hand(b, k, end, 0.616)
    b[11 + 3 * k].copy(palm).setPosition(wrist)
  }
  d.instrument = glance
  d.platformLook = gate
}
export function centreOfGrip(ob, k, target) {
  return target
    .copy(k ? leftCentre : rightCentre)
    .applyMatrix4(ob.userData.joints[11 + k * 3])
    .multiply(ob.scale)
}

function footprint(d, t, scale) {
  const w = scale.x,
    h = scale.y
  const relaxed = 1 - smooth(0.05, 0.918, d.speed)
  let y = 0.909 + 0.036 * relaxed + 0.003 * sin(2.017 * t + d.face)
  const walk = d.walk
  const rest = d.sit
  const down = d.cushion ?? (d.platform ? 0.476 : 0.422)
  const centre = down / h + 0.095
  const legLength = 0.865
  const stasis = (d.h ?? d.face) * 0.579
  const left = 0.046 * sin(1.4 * stasis)
  const ca = cos(d.a),
    sa = sin(d.a)
  let wave = 0
  for (let k = 0; k < 2; k++) {
    const side = 2 * k - 1
    const f = feet[k]
    if (walk && d.feet) {
      const pt = d.feet[k]
      const dx = pt.x - d.x,
        dz = pt.z - d.z
      f.x = (dx * ca - dz * sa) / w
      f.z = (dx * sa + dz * ca) / w
      f.y = (pt.floor - d.base) / h + 0.089 + pt.lift * 0.109
      f.yaw = delta(pt.a - d.a)
      f.heel = pt.heel
      wave += f.z * side * (1 - rest) * 0.953
    } else {
      const vary = d.type === 'stay' ? 1 : 0
      f.x = side * (0.096 + vary * 0.018 * sin(stasis - side))
      f.z = rest * (0.422 + vary * (left + 0.049 * side * cos(stasis))) + 0.011 * side * (1 - rest)
      f.y = 0.089
      f.heel = 0
      f.yaw = side * (0.073 + vary * 0.094)
    }
    // Do not allow a fully extended supporting leg to stretch at
    // the two steeper landings. The pelvis yields to the footfall.
    const x = f.x - side * 0.094
    const ytop = f.y + sqrt(max(0.0, legLength ** 2 - x * x - f.z * f.z))
    y = min(y, ytop)
  }
  y = min(y, mix(0.947, centre, rest))
  const weight = clamp(d.speed / 1.3)
  const drift = 0.012 * sin(t * 0.671 + d.face)
  const balance = walk ? clamp(wave, -0.68, 0.68) : 0
  return { y, weight, balance, drift, rest }
}
// The signed x-axis is the back of each hand. Start with the bound
// volume, roll both palms round the fore edge, then find each elbow.
// Keep everything in the actor's frame so that the paper inherits the
// same scale, including a change of breadth between two readers.
export const pageWidth = (fold) => (fold ? 0.152 : 0.126)
function pageHold(ob, d, t, k, nod, wave, swing) {
  const b = ob.userData.joints,
    side = k * 2 - 1
  const fold = d.task === 'fold'
  const sheet = (ob.userData.paper ??= new Matrix4())
  if (k === 0) {
    const aim = (fold ? 0.413 : 0.589) + 0.034 * sin(0.942 * t + d.face)
    position(
      sheet,
      0.012 * sin(0.472 * t + d.face),
      (fold ? 0.911 : 0.874) + 0.014 * wave,
      (fold ? 0.398 : 0.44) + 0.019 * nod,
      aim,
      0.041 + 0.059 * nod,
      0.049 + 0.037 * wave - 0.32 * swing,
    )
  }
  const touch = fold ? 0.797 : 0.77
  const co = cos(touch),
    si = sin(touch)
  // Hand coordinates x toward the fingers' pads, y along the
  // page. z in the rolled hand complex runs from pinky to thumb.
  const w = pageWidth(fold)
  const x = side * ((fold ? 1.183 : 1.055) * w + 0.083 * co + 0.023 * si)
  const y = fold ? -0.036 + side * 0.009 : -0.039 + side * 0.002
  const z = (fold ? 0.0067 + 0.0038 * side : -0.0022) - 0.083 * si + 0.023 * co
  palm.set(si, side * co, 0, 0, 0, 0, 1, 0, side * co, -si, 0, 0, 0, 0, 0, 1)
  // The wrists hang below the points of purchase. Pivot about the
  // local page normal there. This preserves the pinch, while keeping
  // the line from elbow to knuckles, even at the thicker binding.
  const tip = fold ? 0.528 : 0.566
  const normal = fold ? 0.41 : 0.324
  const pivot = (fold ? 0.175 : 0.126) * side
  const bound = fold ? 0.009 : -0.001
  pole.set(side * normal, 0, 1).normalize()
  axis.setFromAxisAngle(pole, -side * tip)
  start.set(pivot, y, bound)
  offset.set(x, y, z).sub(start).applyQuaternion(axis).add(start)
  const tuck = fold ? 0.006 : 0.0034
  offset.x -= side * tuck
  offset.z += normal * tuck
  offset.y -= fold ? 0.043 : 0.046
  offset.applyMatrix4(sheet)
  palm.premultiply(b[11 + k * 3].makeRotationFromQuaternion(axis)).premultiply(sheet)
  const point = hand(b, k, offset, 0.976)
  b[11 + k * 3].copy(palm).setPosition(point)
  b.grasp = fold ? 5 : 4
}
export function passengerPose(ob, d, t) {
  const b = ob.userData.joints
  const { y, weight, balance, drift, rest } = footprint(d, t, ob.scale)
  const { face: id, frame, task } = d
  const tide = sin(0.721 * t + id),
    wave = sin(t * 1.631 + id * 1.25)
  const tilt = sin(t * 2.13 + id * 0.151)
  const nod = sin(t * 0.322 + id * 0.91)
  const reading = Number(task === 'read' || task === 'fold')
  const words = task === 'chat' ? smooth(0.136, 0.851, sin(t * 0.71 + d.pair * 0.177) * d.reply) : 0
  const turn = clamp((d.offset || 0) * 0.688, -0.661, 0.661)
  const up = 1 - rest,
    rising = 4 * rest * up
  const swing = d.platform ? 0 : frame.swing
  const brake = d.platform ? 0 : frame.braking
  const toward = sin(d.a),
    forward = cos(d.a)
  const acceleration = 0.019 * brake * forward - 0.21 * swing * toward
  const lean =
    0.042 +
    rest * (0.053 + 0.023 * nod) +
    0.271 * rising +
    0.049 * weight +
    acceleration +
    0.052 * reading +
    0.004 * tilt
  const direction = 0.051 * tide + turn + 0.182 * balance
  const twist = -drift + (0.021 * brake * toward + 0.197 * swing * forward)
  const watch = smooth(0.281, 0.861, nod)
  const turnHead = reading
    ? -0.04 + 0.017 * wave
    : task === 'chat'
      ? 0.068 * tide
      : rest * (0.113 * tide + 0.678 * watch * (id % 2 ? 1 : -1))
  const pitch = reading
    ? 0.529 + 0.046 * tide
    : (d.walk ? 0.172 * weight : 0.04) + 0.028 * tilt + 0.059 * words * wave + 0.143 * rising
  const gaze = direction + turn * 0.539 + turnHead + 0.064 * wave
  waist(b, y, drift * 0.463 + 0.014 * balance, 0.0, lean, direction, twist, pitch, gaze, 0.024 * tilt)
  for (let k = 0; k < 2; k++) {
    const side = 2 * k - 1
    const f = feet[k]
    leg(b, k, f.x, f.y, f.z, f.yaw, f.heel)
    // At rest the hands settle separately on the lap. One shoulder
    // rolls forward in conversation, the other hand stays planted.
    const lead = d.reply === side
    const gesture = words * (lead ? 0.713 + 0.286 * wave : 0.113)
    if (reading) {
      pageHold(ob, d, t, k, nod, wave, swing)
    } else {
      const shoulder = 0.232 + side * 0.033 * balance
      const cross = mix(shoulder, 0.14 + 0.016 * tide - 0.027 * gesture, rest)
      const elbow = mix(
        y - 0.119 + 0.068 * abs(balance),
        y + 0.119 + 0.021 * k + 0.171 * gesture + 0.005 * wave,
        rest,
      )
      const ahead = mix(0.067 - 0.391 * balance * side, 0.237 + 0.037 * k + 0.153 * gesture, rest)
      end.set(side * cross, elbow, ahead)
      const a = mix(-0.268 + 0.66 * balance * side, -1.389 - 0.381 * gesture, rest)
      const palmPoint = hand(
        b,
        k,
        end,
        0.163 + 0.618 * rest,
        a,
        side * mix(-0.091, -0.563, rest),
        side * (0.079 + 0.479 * rest),
      )
      const palmWeight = rest * (1 - gesture * 0.711)
      if (palmWeight > 0.001) {
        const M = b[11 + 3 * k]
        relaxed.setFromRotationMatrix(M)
        bend
          .setFromAxisAngle(spin, -side * (0.294 + 0.17 * k))
          .multiply(axis.setFromEuler(rot.set(-half, -side * 1.281, 0, 'XYZ')))
        M.makeRotationFromQuaternion(relaxed.slerp(bend, palmWeight)).setPosition(palmPoint)
      }
      b.grasp = 3.298 - 0.041 * rest
    }
  }
}
export function riderExpression(ob, d, t) {
  const { look, face } = ob.userData
  if (d.type === 'motorman') {
    look.x = 0.116 * sin(t * 0.742 + d.face) - 0.119 * d.platformLook
    look.y = d.instrument * -0.326 - 0.106 * d.platformLook
    look.z = 0.964
  } else if (d.task === 'chat') {
    const h = smooth(0.136, 0.851, sin(t * 0.71 + d.pair * 0.177) * d.reply)
    face.y = 0.183 + 0.277 * h
    face.z = 0.451 * h * smooth(-0.368, 0.711, sin(t * 16.8 + d.face) + 0.721 * sin(t * 24.29 + d.face * 3))
  } else if (d.task === 'read' || d.task === 'fold') {
    const run = t * 0.531 + d.face
    look.x = 0.133 * sin(t * 4.1) + 0.361 * ((run % 1) - 0.5)
    look.y = -0.183
    look.z = 0.748
  }
}
// Rigidly attach the whole pose to the banking carriage without losing
// the heading established at the instant a person turned to talk.
export function attachRider(ob, d) {
  const extra = delta(ob.rotation.y - d.frame.angle)
  axis.setFromAxisAngle(spin, extra)
  ob.quaternion.setFromRotationMatrix(d.frame.matrix).multiply(axis)
}

// The motor coach shares the motorman's uniform and gloves. Its wheel
// sits in a tilted plane. Resolve the contact on that plane, then solve
// each arm to its own grip instead of rotating a whole arm at the hand.
const wheelAxis = new Vector3(0, -0.507, 0.862).normalize()
export function highwaySeat(ob, d, t) {
  const { frame: f, face: id } = d
  const b = ob.userData.joints
  const sweep = f.turn
  const glance = smooth(0.927, 0.997, sin(0.373 * t + id))
  const mirror = smooth(0.893, 0.99, sin(0.31 * t + id * 0.63))
  const a = 0.074 + 0.014 * sin(t * 1.71 + id) + 0.027 * f.braking
  const balance = 0.136 * f.swing
  const pitch = a + 0.169 * glance
  const look = 0.043 * sin(0.57 * t + id) + 0.465 * sweep + 0.336 * mirror
  waist(b, 0.502 / ob.scale.y + 0.092, 0.0, 0.0, a, sweep * 0.17, balance, pitch, look, -0.026 * mirror)
  for (let k = 0; k < 2; k++) {
    let side = 2 * k - 1
    leg(b, k, side * 0.137, 0.11, 0.428 + side * 0.019, side * 0.081, -0.09 + f.braking * 0.199)
    const alpha = sweep + side * 0.279
    const x = side * 0.203 * cos(alpha)
    const h = side * 0.203 * sin(alpha)
    const y = 1.984 + h * 0.862,
      z = 5.419 + h * 0.507
    palm.makeRotationFromEuler(rot.set(-half - 0.077, -side * (half - 0.036), 0.057, 'XYZ'))
    palm.premultiply(b[11 + 3 * k].makeRotationAxis(wheelAxis, alpha))
    offset.copy(k ? leftCentre : rightCentre).applyMatrix4(palm)
    end
      .set(x, y - d.base, z - d.z)
      .divide(ob.scale)
      .sub(offset)
    hand(b, k, end, 0.467)
    const wrist = b[11 + 3 * k]
    start.setFromMatrixPosition(wrist)
    wrist.copy(palm).setPosition(start)
  }
  d.instrument = glance
  d.platformLook = mirror
}
