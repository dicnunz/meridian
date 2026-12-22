import * as T from 'three'
import { ground, smooth, mod, mix, clamp } from './land.js'
import { pivot, segment } from './gait.js'
import { cervix, poll, muzzle, mandible, tailBase, pinna, legJoints } from './deerBones.js'

const { PI, min, max, abs, cos, sin, atan2, atan, hypot, sqrt, pow } = Math
const tau = PI * 2
const legLength = legJoints.map((leg) => {
  const span = (a, b) => new T.Vector3(...leg[a]).distanceTo(new T.Vector3(...leg[b]))
  const a = span(0, 1),
    b = span(1, 2),
    c = span(2, 3)
  return { a, b, c, share: (b + c - span(1, 3)) / (a + b + c - span(0, 3)) }
})
const ribs = [0, 0.78, -0.032],
  ears = [pinna(-1), pinna(1)]
const A = new T.Vector3(),
  E = new T.Vector3(),
  K = new T.Vector3(),
  F = new T.Vector3()
const vec = new T.Vector3(),
  bend = new T.Vector3(),
  v = new T.Vector3(),
  w = new T.Vector3()

function hinge(out, from, to, a, b, pole) {
  vec.subVectors(to, from)
  const d = max(0.00001, vec.length())
  vec.multiplyScalar(1 / d)
  const x = clamp((d * d + a * a - b * b) / (2 * d), -a, a)
  const r = sqrt(max(0, a * a - x * x))
  bend.set(0, vec.z, -vec.y).normalize()
  out
    .copy(from)
    .addScaledVector(vec, x)
    .addScaledVector(bend, pole * r)
}

// Solve the whole limb through the pastern. Allocate compression using the
// resting bend at each joint so the elbow and the carpus extend together.
function fitLeg(m, k) {
  const id = 7 + k * 4,
    [hip, elbow, knee, ankle] = legJoints[k],
    front = k < 2
  const { a, b, c, share } = legLength[k]
  const d = A.distanceTo(F)
  const reach = a + b + c,
    slack = max(0, reach - d)
  const ratio = max(1, d / reach)
  const angle = atan2(F.z - A.z, A.y - F.y) * (front ? -1 : 1)
  // Limit upper arm and thigh rotation so the fold comes
  // through the wrist or hock before it reaches the torso.
  const limit = (front ? 0.527 : 0.65) - angle
  const swing = Math.max(0.0, Math.min(1.58, limit))
  const upper = max(0.0, d * d + a * a * ratio * ratio - 2 * d * a * ratio * cos(swing))
  const lower = max(abs(c - b) + 0.005, Math.min(sqrt(upper), (b + c) * ratio - share * slack))
  hinge(E, A, F, a * ratio, lower, front ? -1 : 1)
  hinge(K, E, F, b * ratio, c * ratio, front ? 1 : -1)
  segment(m[id], hip, elbow, A, E)
  segment(m[id + 1], elbow, knee, E, K)
  segment(m[id + 2], knee, ankle, K, F)
}

export function strideOf(speed) {
  const pace = smooth(0.92, 3.23, speed)
  const bound = smooth(2.87, 5.48, speed)
  return (
    0.917 + 0.204 * smooth(0.22, 1.09, speed) + 0.575 * pace + 1.022 * bound + 0.06 * max(0, speed - 5.61)
  )
}
const walk = [0.246, 0.746, 0, 0.5],
  trot = [0.5, 0, 0, 0.5],
  gallop = [0.486, 0.61, 0, 0.124]
export function footing(k, speed, phase) {
  const pace = smooth(0.92, 3.23, speed),
    bound = smooth(2.87, 5.48, speed)
  const offset = mix(mix(walk[k], trot[k], pace), gallop[k], bound)
  const u = mod(phase + offset, 1),
    stance = 0.643 - 0.279 * pace - 0.196 * bound
  return { u, stance }
}

export function poseDeer(m, a, t) {
  const { x, z, y, size, yaw, seed, speed, phase, alarm, turn, attention } = a
  const s = sin(yaw),
    c = cos(yaw)
  function land(u, v) {
    return (ground(x + size * (c * u + s * v), z + size * (c * v - s * u)) - y) / size
  }
  const local = speed / size,
    stride = strideOf(local),
    angle = tau * phase
  const pace = smooth(0.03, 0.536, local),
    run = smooth(0.823, 3.47, local),
    bound = smooth(2.87, 5.48, local)
  const cycle = angle - 0.973
  const time = t + 118 * seed
  const front = land(0, 0.377),
    rear = land(0, -0.444)
  const slope = atan((front - rear) / 0.821)
  const bank = atan((land(0.213, 0) - land(-0.213, 0)) / 0.426)
  const roll = 0.586 * bank + pace * (0.034 - 0.029 * run) * cos(angle)
  const pitch = -0.913 * slope + 0.018 * pace * sin(2 * angle) + 0.112 * bound * cos(cycle - 0.745)
  const bounce = -(0.008 + 0.019 * run) * cos(cycle * 2) * pace + 0.026 * bound * sin(angle + 0.11)
  const h =
    (front + rear) * 0.5 - 0.014 * pace - 0.033 * run + 0.0045 * sin(2.371 * time) + bounce + 0.032 * bound
  pivot(m[0], ribs, pitch, 0, roll, h)

  const graze = clamp(a.feed * (1 - pace) * (1 - attention))
  const listen = 1 - (1 - attention) * (1 - alarm)
  const bite = 0.019 * cos(time * 11.33)
  const chew = (1 - run) * (0.46 + 0.54 * (1 - listen))
  let crane = mix(
    0.062 - 0.309 * listen + 0.085 * sin(time * 0.781) + 0.088 * run * sin(cycle) + run * 0.761,
    1.9 + 0.048 * sin(1.93 * time),
    graze,
  )
  const nod = mix(0.043 - 0.042 * cos(1.53 * time) - 0.563 * run + 0.041 * listen, -1.58 + bite, graze)
  const twist =
    turn * (1 - graze) * (1 - 0.583 * run) +
    (0.21 - 0.113 * pace) * sin(0.829 * time) +
    0.096 * sin(0.264 * time)
  const tilt = 0.054 * sin(0.701 * time) + 0.088 * turn * (1 - 0.511 * run)
  function adjust() {
    pivot(m[1], cervix, crane, twist * 0.551, 0.38 * tilt)
    m[1].elements[14] += (0.177 + 0.063 * smooth(0.201, 0.369, -slope)) * graze
    m[1].premultiply(m[0])
    pivot(m[2], poll, nod, twist * 0.487, tilt)
    m[2].premultiply(m[1])
  }
  adjust()
  if (graze > 0.551) {
    for (let j = 0; j < 3; j++) {
      const nose = v.fromArray(muzzle).applyMatrix4(m[2])
      const target = land(nose.x, nose.z) + 0.061 + 0.0135 * cos(1.95 * time)
      const lever = nose.z - w.fromArray(cervix).applyMatrix4(m[0]).z
      crane += clamp((nose.y - target) / max(0.409, lever), -0.17, 0.17) * smooth(0.597, 0.976, graze)
      adjust()
    }
  }
  for (let k = 0; k < 2; k++) {
    const dir = k ? 1 : -1,
      snap = pow(max(0, cos(time * 0.894 + dir * 1.007)), 19) * sin(time * 15.603)
    const wave = sin(1.533 * time + dir * 0.766)
    pivot(
      m[3 + k],
      ears[k],
      -0.087 - 0.408 * run + 0.097 * snap,
      dir * (0.184 + 0.558 * wave - 0.31 * listen) + snap * 0.389,
      dir * (-0.188 + 0.106 * wave + 0.411 * listen - 0.593 * run + snap * 0.344),
    )
    m[3 + k].premultiply(m[2])
  }
  const flick = pow(max(0, cos(time * 1.278)), 14)
  pivot(
    m[5],
    tailBase,
    0.166 + 1.789 * alarm + 0.394 * flick + 0.099 * sin(angle) * run,
    0.166 * sin(time * 4.25) * alarm,
    (0.08 + 0.481 * flick) * sin(time * 5.347),
  )
  m[5].premultiply(m[0])
  pivot(m[6], mandible, (0.025 + bite) * chew, 0.023 * chew * sin(time * 11.33), 0)
  m[6].premultiply(m[2])

  // During stance the foot travels backwards by the distance covered by the
  // animal. In swing it first folds under the chest, then reaches ahead.
  for (let k = 0; k < 4; k++) {
    const front = k < 2,
      [hip, , , ankle] = legJoints[k]
    const { u, stance } = footing(k, local, phase)
    const swing = clamp((u - stance) / (1 - stance)),
      arch = sin(PI * swing) ** 2 * pace
    // Match the speed of the ground at either end of the swing,
    // then spread the recovery over the whole stride. This keeps
    // the knee clear of the chest when reaching on a steep slope.
    const t = Math.min(swing, 1 - swing),
      ramp = 0.303 - 0.129 * run
    const eased = (t < ramp ? (0.5 * t * t) / ramp : t - 0.5 * ramp) / (1 - ramp)
    const arc = swing < 0.5 ? eased : 1 - eased
    let dz = stride * (stance * 0.5 - u + mix(smooth(0, 1, swing), arc, 0.504 + 0.425 * run)) * pace
    if (front) dz += graze * (k === 0 ? 0.089 : -0.094)
    const sx =
      ankle[0] +
      (k % 2 ? 1 : -1) *
        (front
          ? -0.008 * arch + 0.026 * arch * smooth(0.079, 0.331, -dz)
          : 0.027 * arch + 0.069 * smooth(0.126, 0.354, dz))
    const sz = ankle[2] + dz
    const sy = land(sx, sz)
    const lift = (0.087 + 0.029 * run + 0.005 * bound) * arch
    A.fromArray(hip).applyMatrix4(m[0])
    A.z += dz * (front ? 0.156 - 0.04 * smooth(0.108, 0.316, -dz) * arch : 0.136)
    F.set(sx, sy + ankle[1] + lift * (front ? 1 - 0.36 * smooth(0.12, 0.31, -dz) : 1), sz)
    fitLeg(m, k)
    const inclination = -atan((land(sx, sz + 0.082) - sy) / 0.082)
    const flex = arch * ((front ? 1.36 : 0.87) - 1.31 * swing + 0.282 * run)
    const hoof = m[10 + k * 4]
    // Keep the moving hoof inside its anatomical flexion arc.
    // As pressure comes back onto the sole the ground takes over.
    const shank = m[9 + k * 4].elements
    const axis = atan2(shank[6], shank[5])
    const tilt = mix(
      inclination + flex,
      clamp(inclination + flex, axis - 0.396, axis + 0.486),
      smooth(0.0, 0.207, arch),
    )
    pivot(hoof, ankle, tilt, 0, bank)
    hoof.elements[12] += F.x - ankle[0]
    hoof.elements[13] += F.y - ankle[1]
    hoof.elements[14] += F.z - ankle[2]
  }
  return graze
}
