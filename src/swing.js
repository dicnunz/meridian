import * as T from 'three'
import { clamp, mix, smooth } from './land.js'
import { poseJoint } from './hiking.js'
import { solve } from './joints.js'
import { Figure } from './figure.js'

export const centre = 0.575
const grip = new T.Vector3(),
  origin = new T.Vector3(),
  projection = new T.Vector3(),
  normal = new T.Vector3()
const lift = new T.Vector3(),
  perpendicular = new T.Vector3(),
  pole = new T.Vector3(),
  hit = new T.Vector3()
const flip = new T.Matrix4().makeRotationZ(Math.PI)
const strings = 0xb6bcaf,
  flake = 0xcce44c,
  carbon = 0x243034,
  lime = 0xc5d342

export function racket() {
  const B = new Figure(1)
  B.shell(
    [
      [-0.038, 0.019],
      [0.003, 0.02],
      [0.182, 0.018],
      [0.19, 0.012],
    ],
    0x202023,
    4,
    11,
  )
  for (let j = 0; j < 19; j++) {
    const y = j * 0.012 - 0.035
    B.shell(
      [
        [y, 0.02],
        [y + 0.0016, 0.02],
      ],
      0x676569,
      4,
      10,
    )
  }
  for (let s of [-1, 1]) {
    B.beam([0.004 * s, 0.179, 0], [0.09 * s, 0.442, 0], 0.0115, 0.013, carbon, 5, 9)
    B.beam([0.029 * s, 0.252, 0], [0.052 * s, 0.329, 0], 0.013, 0.014, lime, 4, 9)
  }
  const loop = (k) => [
    0.136 * Math.sin((k * Math.PI) / 20),
    centre + 0.174 * Math.cos((k * Math.PI) / 20),
    0,
  ]
  for (let j = 0; j < 40; j++)
    B.beam(loop(j), loop(j + 1), 0.009, 0.012, j < 5 || j > 34 ? flake : carbon, 4, 9)
  for (let n = -8; n <= 8; n++) {
    const y = n / 9
    const span = Math.sqrt(1 - y * y)
    B.beam(
      [-0.136 * span, centre + y * 0.174, 0],
      [0.136 * span, centre + y * 0.174, 0],
      0.001,
      0.001,
      strings,
      3,
      4,
    )
    B.beam(
      [y * 0.136, centre - 0.174 * span, 0],
      [y * 0.136, centre + 0.174 * span, 0],
      0.001,
      0.001,
      strings,
      3,
      4,
    )
  }
  return B.finish()
}
export function tennisBall() {
  const B = new Figure(2)
  B.ellipse(0, 0, 0, 0.039, 0.039, 0.039, 0xe4f638, 8, 19, 12)
  const point = (i) => {
    const a = (Math.PI * i) / 28
    const q = Math.cos(a * 2) * 0.799
    return [0.039 * Math.cos(a) * Math.cos(q), 0.039 * Math.sin(a) * Math.cos(q), 0.039 * Math.sin(q)]
  }
  for (let i = 0; i < 56; i++) B.beam(point(i), point(i + 1), 0.0016, 0.0018, 0xfffaeb, 4, 5)
  return B.finish()
}

// The racket head follows a stroke through the ball. First pick a wrist
// position one racket length from the string bed. Then swing the upper
// arm and forearm into place with the same link solver as the bicycle.
export function pointRacket(m, r, contact, roll = 0) {
  const root = origin.set(-0.193, 0.433, 0.005).applyMatrix4(m[0])
  normal.subVectors(contact, root)
  const d = clamp(normal.length(), 0.202, 1.133)
  normal.normalize()
  const reach = clamp(d - centre + 0.093, 0.303, 0.56)
  const offset = (d * d + reach ** 2 - centre ** 2) / (2 * d)
  projection.set(-0.111, -0.474, 1.031)
  projection.addScaledVector(normal, -normal.dot(projection)).normalize()
  grip
    .copy(root)
    .addScaledVector(normal, offset)
    .addScaledVector(projection, Math.sqrt(Math.max(0, reach ** 2 - offset ** 2)))
  solve(m, 9, 0.303, 0.259, root, grip, pole.set(-0.54, -1, -0.21))
  lift.subVectors(contact, grip).normalize()
  normal.set(Math.sin(roll), -0.077, Math.cos(roll))
  perpendicular.crossVectors(lift, normal)
  if (perpendicular.lengthSq() < 0.003) perpendicular.set(1, 0, 0).cross(lift)
  perpendicular.normalize()
  normal.crossVectors(perpendicular, lift).normalize()
  r.makeBasis(perpendicular, lift, normal).setPosition(grip)
  m[11].multiplyMatrices(r, flip)
}
export function courtPose(m, r, q, clock) {
  const t = q.t
  const run = clamp(q.speed * 0.47)
  const phase = q.run * 3.76
  const pulse = Math.sin(phase)
  const action = smooth(-0.443, -0.197, t) * (1 - smooth(0.269, 0.681, t))
  const progress = 2 * smooth(-0.294, 0.299, t) - 1
  const height = clamp(q.hitY ?? 1, 0.191, 2.44)
  const low = action * (1 - smooth(0.209, 0.972, height))
  const high = action * smooth(1.31, 2.21, height)
  const reach = clamp((q.hitZ - q.z) * q.side || 0, -1.09, 1.09)
  const sway = action * clamp(reach * 1.47, -1, 1)
  const lean = 0.112 + 0.102 * low + 0.061 * run - 0.198 * high
  const rotation = (q.serve ? 0.151 : 0.29) * progress * action + (q.serve ? -0.287 : 0.186) * action
  const hop = (q.serve ? 0.19 : 0.11) * high * (1 - smooth(0.019, 0.29, Math.abs(t)))
  const hip =
    0.844 +
    0.031 * run * Math.cos(2 * phase) +
    0.0064 * Math.sin(clock * 4) -
    0.177 * low +
    0.039 * high +
    hop
  const x = 0.087 * sway + 0.025 * run * pulse
  poseJoint(m, 1, x, hip, 0, 0, 0.109 * progress * action, 0.048 * sway)
  poseJoint(m, 0, x, hip, 0.016, lean, rotation, -0.214 * sway)
  const head = origin.set(0, 0.559, 0.019).applyMatrix4(m[0])
  poseJoint(m, 2, head.x, head.y, head.z, 0.051 + 0.117 * low - 0.34 * high, 0.119 * run + 0.241 * sway)
  for (let k = 0; k < 2; k++) {
    const side = k * 2 - 1
    const footX = side * (0.225 + 0.029 * low) - 0.187 * pulse * run
    const footY = 0.089 + hop + 0.111 * run * Math.max(0, -side * Math.cos(phase))
    const footZ = side * 0.057 + action * side * 0.091 + 0.115 * run * side * Math.cos(phase)
    origin.set(0.094 * side, 0, 0).applyMatrix4(m[1])
    projection.set(footX, footY, footZ)
    const result = solve(m, 3 + k * 3, 0.437, 0.43, origin, projection, pole.set(0.384 * side, 0, 1))
    poseJoint(m, 5 + k * 3, result.x, result.y, result.z, 0.046 * run - 0.031, side * 0.366)
  }
  const prog2 = progress * progress
  const serve = q.serve
  const hx = serve ? -0.439 - 0.233 * progress : reach * (1 - prog2 * (progress >= 0 ? 1.623 : 0.216))
  const hy = serve ? 2.479 - 1.088 * prog2 : height + 0.371 * progress + 0.661 * prog2
  const hz = serve ? 0.362 + 0.936 * progress : 0.41 + 0.658 * progress - 0.331 * prog2
  hit.set(mix(-0.28, hx, action), mix(1.066, hy, action), mix(0.79, hz, action))
  pointRacket(m, r, hit, 0.52 * action * progress)
  origin.set(0.193, 0.432, 0.005).applyMatrix4(m[0])
  const toss = serve ? smooth(-0.932, -0.557, t) * (1 - smooth(-0.324, 0.027, t)) : 0
  projection.set(0.164 + 0.333 * action + 0.109 * run, 1.057 - 0.138 * action, 0.424 - 0.352 * action)
  projection.lerp(normal.set(-0.078, 1.973, 0.313), toss)
  const left = solve(m, 12, 0.303, 0.259, origin, projection, pole.set(0.58, -1, -0.27))
  poseJoint(m, 14, left.x, left.y, left.z, -0.869 - 1.412 * toss)
}
