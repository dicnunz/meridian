// Positions are in the local body frame, +Z forwards. Arm chains are
// solved to either side of the object, then all three are transformed by
// the same shoulder and root motion. The hand may lag the torso on turns.
import { Euler, Quaternion, Vector3, Matrix4 } from 'three'
import { poseJoint } from '../hiking.js'
import { solve } from '../joints.js'
import { smooth, mix } from '../land.js'
const { sin, cos, max } = Math
const root = new Vector3(),
  target = new Vector3(),
  pole = new Vector3(),
  palm = new Vector3()
const focus = new Vector3()
const normal = new Vector3(),
  edge = new Vector3(),
  sideways = new Vector3(),
  origin = new Vector3(),
  offsets = new Vector3()
const pageRotation = new Quaternion(),
  basis = new Matrix4()
const spin = new Euler(),
  q = new Quaternion(),
  rest = new Quaternion()
function reach(j, side, x, y, z, a, b, c, k = 1) {
  const index = side < 0 ? 9 : 12
  root.set(0.191 * side, 0.432, 0.008).applyMatrix4(j[0])
  target.set(x, y, z)
  const m = j[index + 2]
  if (k < 1) {
    palm.setFromMatrixPosition(m)
    target.lerp(palm, 1 - k)
    rest.setFromRotationMatrix(m)
  }
  const v = solve(j, index, 0.303, 0.259, root, target, pole.set(side * 0.368, -1, -0.202))
  poseJoint(j, index + 2, v.x, v.y, v.z, a, b, c)
  if (k < 1) {
    q.setFromRotationMatrix(m)
    m.makeRotationFromQuaternion(rest.slerp(q, k)).setPosition(v)
  }
  return v
}
function look(j, a, b, t) {
  const m = j[2]
  target.setFromMatrixPosition(m)
  rest.setFromRotationMatrix(m)
  q.setFromEuler(spin.set(a, b, 0, 'YXZ'))
  m.makeRotationFromQuaternion(rest.slerp(q, t)).setPosition(target)
}
function carry(out, x, y, z, yaw = 0, pitch = 0, roll = 0) {
  out.x = x
  out.y = y
  out.z = z
  out.yaw = yaw
  out.pitch = pitch
  out.roll = roll
  return out
}
export function handwork(out, kind, j, w, h, t, pace = 0, waiting = 0, seated = false, staff = false) {
  const wave = sin(t * 2.114),
    rock = cos(t * 0.87),
    breathe = sin(t * 2.531)
  const shoulder = j[0].elements
  const hip = shoulder[13]
  const moving = smooth(0.1, 1.44, pace)
  const head = sin(t * 0.511)
  if (kind === 'satchel') {
    // Put buckles at the seam and follow the body through each step.
    spin.setFromRotationMatrix(j[0], 'YXZ')
    const origin = root.set(0, 0.006, 0.003).applyMatrix4(j[0])
    return carry(
      out,
      origin.x * w,
      origin.y * h,
      origin.z * w,
      spin.y,
      spin.x + 0.027 * moving * wave,
      spin.z,
    )
  }
  if (kind === 'luggage' || kind === 'provisions') {
    const lean = kind === 'luggage'
    const s = lean ? -1 : 1
    const swing = sin(t * 5.831 + 0.742) * moving
    reach(
      j,
      s,
      s * (lean ? 0.346 : 0.331) + 0.011 * wave,
      hip - 0.092 + 0.021 * swing,
      -0.086 + 0.079 * swing,
      -0.048,
      s * 0.147,
      -s * 0.184,
    )
    const part = s < 0 ? j[11] : j[14]
    j.grasp = -s
    const hand = palm.set(-s * 0.036, -0.088, -0.009).applyMatrix4(part)
    return carry(
      out,
      hand.x * w,
      hand.y * h,
      hand.z * w,
      0.026 * wave,
      -0.061 * swing - 0.034 * rock,
      s * 0.071 + 0.019 * wave,
    )
  }
  if (kind === 'drink') {
    const sip = smooth(0.823, 0.991, cos(0.548 * t)) * (0.971 - 0.587 * moving)
    const lower = seated ? 0.316 : staff ? 0.219 : 0.173
    const y = max(seated ? 0.897 / h : 0.0, hip + mix(lower, 0.653, sip) + 0.009 * breathe)
    const x = mix(-0.204, -0.012, sip) + 0.006 * wave
    const z = mix(0.429, 0.233, sip) - 0.016 * rock
    // A cylindrical hold. Put the cup centre 47 mm in from the
    // palm, with its rim between forefinger and thumb.
    const pitch = -1.584 - sip * 0.568 + 0.031 * wave
    const yaw = 0.146 + 0.079 * rock
    const roll = -0.041
    spin.set(pitch, yaw, roll, 'YXZ')
    palm.set(0.047, -0.086, 0.002).applyEuler(spin)
    const wrist = reach(j, -1, x - palm.x, y - palm.y, z - palm.z, pitch, yaw, roll)
    focus.copy(wrist).add(palm)
    if (staff) {
      const fold = 0.5 + 0.5 * wave
      reach(
        j,
        1,
        0.179 + 0.06 * head,
        hip + 0.136 + 0.028 * fold,
        0.278 + 0.097 * fold,
        -1.317,
        -0.79,
        0.191,
      )
    }
    look(j, 0.103 - 0.185 * sip, -0.107, 0.616 * sip)
    j.grasp = 1
    return carry(
      out,
      focus.x * w,
      focus.y * h,
      focus.z * w,
      -0.054 * rock,
      sip * -0.644 - 0.02 + 0.026 * wave,
    )
  }
  if (kind === 'device') {
    const raise = seated ? 1 : 0.32 + 0.68 * max(waiting, smooth(-0.286, 0.764, head))
    const x = -0.098 + 0.012 * wave,
      y = hip + 0.102 + 0.277 * raise + 0.007 * wave,
      z = 0.366 - 0.044 * raise
    const r = reach(j, -1, x - 0.064, y - 0.042, z - 0.073, -1.778, 0.267, -0.036)
    focus.copy(r).add(target.set(0.063, 0.043, 0.073))
    const tap = sin(t * 4.11) * 0.023
    reach(
      j,
      1,
      focus.x + 0.088,
      focus.y - 0.069 + tap,
      focus.z - 0.067 + 0.004 * sin(t * 12.3),
      -1.361,
      -0.631,
      0.217,
      smooth(0.49, 0.917, raise),
    )
    look(j, 0.515 - 0.185 * raise, -0.192, raise)
    j.grasp = 0.64
    return carry(
      out,
      focus.x * w,
      focus.y * h,
      focus.z * w,
      -0.113,
      0.364 + 0.179 * (1 - raise),
      -0.05 + 0.019 * rock,
    )
  }
  const leaflet = kind === 'ticket',
    book = kind === 'paperback'
  const width = leaflet ? 0.062 : book ? 0.112 : 0.182
  const up = smooth(-0.27, 0.917, head)
  let y = hip + (leaflet ? 0.239 : book ? 0.267 : 0.316) + 0.089 * up + 0.006 * breathe
  if (seated) y = max(y, (leaflet ? 0.884 : book ? 0.918 : 0.949) / h + 0.046 * up)
  const z = (seated ? 0.399 : 0.425) - 0.037 * up + 0.011 * rock
  const x = 0.013 * wave,
    tilt = leaflet ? 0.677 : book ? 0.882 - 0.217 * up : 0.671 - 0.114 * up
  const yaw = 0.064 * rock,
    roll = 0.031 * wave
  pageRotation.setFromEuler(spin.set(tilt, yaw, roll, 'YXZ'))
  origin.set(x * w, y * h, z * w)
  for (let side of [-1, 1]) {
    const angle = leaflet ? 0.609 : book ? 0.761 : 0.671
    const a = sin(angle),
      b = cos(angle)
    // The thumb goes behind the leaf. The remaining fingers curl
    // around the edge and rest on the printed side.
    normal.set(a, 0, side * b).applyQuaternion(pageRotation)
    sideways.set(side * b, 0, -a).applyQuaternion(pageRotation)
    edge.set(0, 1, 0).applyQuaternion(pageRotation)
    spin.setFromRotationMatrix(basis.makeBasis(normal, sideways, edge), 'YXZ')
    const leaf = leaflet ? 0 : book ? -0.039 : -0.028
    const low = leaflet ? -0.009 : book ? -0.032 : -0.057
    target
      .set(side * width, low, leaf + 0.025)
      .applyQuaternion(pageRotation)
      .add(origin)
    offsets.set(-side * 0.013, -0.081, 0.0).applyEuler(spin)
    reach(
      j,
      side,
      target.x / w - offsets.x,
      target.y / h - offsets.y,
      target.z / w - offsets.z,
      spin.x,
      spin.y,
      spin.z,
    )
  }
  const scan = sin(t * 3.37) * 0.069 + (leaflet ? -0.046 : 0.136) * sin(t * 0.734)
  look(j, 0.407 - 0.13 * up, scan, 0.796 - 0.337 * smooth(0.853, 0.99, rock))
  return carry(out, origin.x, origin.y, origin.z, yaw, tilt, roll)
}

// Before handing over a bag, a shopper indicates a tray with their free
// hand. Solve from the breathing shoulder to the actual palm, and blend
// into the ordinary walking pose at either end of the stop.
export function browsing(person, kind, t, wait, side) {
  if (!person || person.userData.inConversation || kind === 'device' || wait < 0.01) return
  const j = person.userData.joints
  const rhythm = 0.683 * t + side * 0.283
  const motion = smooth(0.13, 0.86, cos(rhythm))
  const turn = sin(t * 0.589)
  const s = kind === 'provisions' ? -1 : kind === 'drink' ? 1 : side
  if (motion > 0.001) {
    const rise = sin(t * 2.614)
    reach(
      j,
      s,
      s * (0.17 + 0.065 * turn),
      1.114 + 0.049 * rise,
      0.392 + 0.033 * turn,
      -1.018 + 0.219 * rise,
      -s * 0.18,
      -s * 0.297,
      motion * smooth(0.24, 0.993, wait),
    )
  }
  if (kind !== 'drink') look(j, 0.408 - 0.32 * motion + 0.031 * sin(t * 3.37), 0.314 * turn, wait * 0.91)
}
