import * as T from 'three'
import { ground, clamp, smooth, mix, mod } from '../land.js'
import { segment, pivot } from '../gait.js'
import {
  limbs,
  legs,
  ears,
  brush,
  breast,
  pelvis,
  scruff,
  skull,
  throat,
  mandible,
  muzzle,
  tongue,
} from './points.js'

const { PI, sin, cos, abs, min, max, sqrt, hypot, atan, exp } = Math
const tau = PI * 2
const legLength = limbs.map((row) => {
  const span = (a, b) => new T.Vector3(...row[a]).distanceTo(new T.Vector3(...row[b]))
  const a = span(0, 1),
    b = span(1, 2),
    c = span(2, 3)
  return { a, b, c, ratio: (b + c - span(1, 3)) / (a + b + c - span(0, 3)) }
})
const A = new T.Vector3(),
  K = new T.Vector3(),
  E = new T.Vector3(),
  F = new T.Vector3(),
  temp = new T.Vector3()
const lips = new T.Matrix4()
const ray = new T.Vector3(),
  axis = new T.Vector3()
function hinge(to, a, b, u, v, dir) {
  ray.subVectors(b, a)
  const d = max(1e-6, ray.length())
  const s = clamp(((d * d + u * u - v * v) * 0.5) / d, -u, u)
  const r = sqrt(max(0, u * u - s * s))
  axis.set(0, ray.z, -ray.y).normalize()
  to.copy(a)
    .addScaledVector(ray, s / d)
    .addScaledVector(axis, dir * r)
}
function solve(m, k, sit, kick) {
  const front = k < 2
  const { a, b, c, ratio } = legLength[k]
  const id = legs + k * 4,
    points = limbs[k]
  const d = F.distanceTo(A),
    len = a + b + c
  const slack = max(0, len - d)
  const pull = max(1, d / len)
  const fold = front ? ratio + 0.083 * kick : mix(ratio, 0.417, sit)
  const lo = max(abs(b - c) + 0.0003, abs(a - d) + 0.0001)
  const hi = min((b + c) * pull, a + d)
  const drift = Math.atan2(F.z - A.z, A.y - F.y) * (front ? -1 : 1)
  const opening = clamp((front ? 0.797 : 0.863) - drift + sit * 1.05, 0, 1.66)
  const span = Math.sqrt(
    Math.max(0.00001, d * d + a * a * pull * pull - 2 * d * a * pull * Math.cos(opening)),
  )
  const lower = clamp(min(span, (b + c) * pull - slack * fold), lo, hi)
  hinge(E, A, F, a * pull, lower, front ? -1 : 1)
  hinge(K, E, F, b * pull, c * pull, front ? 1 : -1)
  if (!front && sit > 0.05) {
    const weight = smooth(0.05, 0.956, sit)
    E.y += 0.043 * weight
    E.z -= 0.022 * weight
    K.y = mix(K.y, F.y + 0.016, weight)
    K.z = mix(K.z, F.z - 0.122, weight)
  }
  segment(m[id], points[0], points[1], A, E)
  segment(m[id + 1], points[1], points[2], E, K)
  segment(m[id + 2], points[2], points[3], K, F)
}
export function strideLength(speed) {
  return (
    0.406 +
    0.306 * smooth(0.16, 1.31, speed) +
    0.322 * smooth(0.99, 2.94, speed) +
    1.117 * smooth(2.83, 5.991, speed) +
    max(0, speed - 5.988) * 0.261
  )
}
const walking = [0.194, 0.694, 0, 0.5],
  trotting = [0.5, 0, 0, 0.5],
  bounding = [0.521, 0.636, 0, 0.116]
export function contact(k, cycle, speed) {
  const trot = smooth(0.79, 2.123, speed)
  const gallop = smooth(2.97, 5.428, speed)
  const offset = mix(mix(walking[k], trotting[k], trot), bounding[k], gallop)
  const stance = 0.621 - 0.251 * trot - 0.201 * gallop
  const u = mod(cycle + offset, 1)
  const swing = clamp((u - stance) / (1 - stance))
  const arch = sin(PI * swing) ** 2
  // Two legs on diagonally opposite sides share the middle part
  // of support. Swing starts and ends with zero vertical velocity.
  // The foot starts its return faster in a run. Limit the
  // overshoot at each end while matching the planted velocity.
  const ramp = 0.336 - 0.188 * trot - 0.055 * gallop
  const h = min(swing, 1 - swing)
  const area = h < ramp ? (0.5 * h * h) / ramp : h - ramp * 0.5
  const arc = swing <= 0.5 ? area / (1 - ramp) : 1 - area / (1 - ramp)
  const d = stance * 0.5 - u + mix(smooth(0, 1, swing), arc, 0.286 + 0.714 * trot)
  return { d, arch, swing, u, stance }
}
function attach(m, k, to, centre, x, y, z, t = 0) {
  pivot(m[k], centre, x, y, z, t)
  m[k].premultiply(m[to])
}
export function pose(m, d, time, terrain = ground) {
  const { x = 0, y = 0, z = 0, seed = 0.5, size = 1, yaw = 0, phase = 0, speed = 0 } = d
  const { sit = 0, play = 0, look = 0, tilt = 0, lower = 0, hold = 0, perk = 0, paw = 0, bark = 0 } = d
  const u = sin(yaw),
    v = cos(yaw)
  const t = time + 60.58 * seed
  const gait = speed / size,
    walk = smooth(0.04, 0.72, gait)
  const run = smooth(0.78, 2.881, gait),
    gallop = smooth(2.97, 5.428, gait)
  const bound = phase * tau
  const stride = strideLength(gait)
  const quiet = 1 - walk
  const rest = sit * quiet
  const bow = clamp(play) * quiet
  const mood = d.mood ?? 0.39 + 0.21 * run
  const intent = clamp(perk)
  const bodyTilt = d.turn || 0
  const breath = 0.00293 * sin(3.141 * t) + 0.00141 * sin(5.712 * t + 0.527)
  function land(a, b) {
    return clamp(
      (terrain(x + size * (v * a + u * b), z + size * (v * b - u * a)) - y) / size,
      -0.198,
      0.198,
    )
  }
  const front = land(0, 0.22),
    back = land(0, -0.291)
  const slope = atan((front - back) / 0.511)
  const bank = atan((land(0.112, 0) - land(-0.112, 0)) / 0.224)
  d.grade = Math.tan(slope)
  d.bank = Math.tan(bank)
  const sway = sin(bound) * walk * (0.034 - 0.024 * run)
  const bounce = walk * ((0.009 + 0.006 * run) * sin(bound * 2 - 0.641) + 0.047 * gallop * sin(bound))
  const pitch =
    -0.93 * slope -
    0.66 * rest +
    0.492 * bow +
    0.018 * walk * sin(bound * 2) +
    0.145 * gallop * cos(bound - 0.41)
  const roll = 0.37 * bank + sway - bodyTilt * 0.19 + 0.029 * paw
  const height =
    mix(back, front, 0.802) +
    bounce +
    breath -
    0.007 * walk -
    0.026 * run +
    0.016 * gallop -
    0.011 * rest -
    0.236 * bow -
    0.011 * paw
  pivot(m[0], breast, pitch, 0.031 * walk * cos(bound), roll, height)
  m[0].elements[14] += -0.146 * rest + 0.066 * bow
  attach(
    m,
    1,
    0,
    pelvis,
    -0.301 * rest - 0.052 * bow + 0.119 * gallop * cos(bound + 0.416),
    0.021 * sin(bound) * walk,
    -sway * 0.76,
  )
  m[1].elements[13] -= 0.046 * rest
  // Counter-rotate the head over a rising breast. A sniff is set by
  // the distance to the ground under the actual tip of the nose.
  let neck = 0.041 + 0.163 * run + 0.034 * cos(t * 0.931) - 0.118 * intent + 0.251 * rest + 0.141 * bow
  const incline = clamp(tilt, -0.64, 0.68)
  const twist = clamp(look, -1.134, 1.134)
  const sniff = clamp(lower) * (1 - rest)
  const idle = (1 - intent) * (0.143 * sin(0.913 * t) + 0.109 * sin(0.462 * t + 2.61)) * (1 - 0.79 * run)
  const aim = (twist + idle) * (1 - 0.346 * sniff)
  const cant = 0.058 * sin(0.91 * t) + 0.054 * twist + 0.047 * intent * sin(2.731 * t)
  const nod = 0.047 * sin(t * 2.563) + 0.054 * walk * cos(bound) + 0.053 * intent * sin(1.237 * t)
  let head = incline + 0.004 - 0.87 * neck - 0.801 * pitch + nod - 0.116 * intent - 0.092 * bark
  head = mix(head, -0.604, sniff)
  neck = mix(neck, 1.836, sniff)
  function turn() {
    attach(m, 2, 0, scruff, neck, 0.53 * aim, 0.294 * cant)
    // The shoulder blades slide forward when reaching under a
    // hedge. Let the throat clear the chest as the nose drops.
    m[2].elements[14] += 0.137 * smooth(0.0, 0.92, sniff)
    attach(m, 3, 2, skull, head, 0.471 * aim, cant + 0.103 * intent * sin(0.943 * t))
  }
  turn()
  if (sniff > 0.34) {
    for (let k = 0; k < 4; k++) {
      const nose = temp.fromArray(muzzle).applyMatrix4(m[3])
      const dy = nose.y - land(nose.x, nose.z) - 0.044 - 0.009 * cos(11.21 * t)
      const span = nose.z - A.fromArray(scruff).applyMatrix4(m[0]).z
      neck = min(
        1.957,
        neck + smooth(0.59, 0.97, sniff) * clamp(dy / max(0.211, span - 0.137 * sniff), -0.191, 0.191),
      )
      turn()
    }
  }
  // A quiet walk alternates between a resting jaw and short pants.
  const breathCycle = smooth(-0.416, 0.462, sin(0.776 * t) + 0.294 * cos(1.063 * t))
  const gape =
    d.gape ??
    clamp(
      0.053 +
        0.141 * mood +
        0.126 * walk +
        (1 - 0.611 * run) * breathCycle * (0.261 + 0.211 * mood) +
        0.293 * run -
        0.469 * sniff +
        (0.026 + 0.079 * breathCycle + 0.066 * run) * sin(11.597 * t),
    )
  const pant = mix(-0.058 + 0.329 * gape + 0.116 * bark, 0.404, hold)
  attach(m, 4, 3, mandible, pant, 0, 0)
  // Keep the root between the teeth. Shortening the tongue from the
  // root leaves a continuous floor to the mouth at partial gapes.
  const out = smooth(0.296, 0.753, gape) * (1 - hold)
  const length = 0.267 + 0.738 * out
  attach(
    m,
    5,
    4,
    tongue,
    0.007 - 0.01 * gape + 0.012 * sin(t * 11.597),
    0.022 * sin(7.691 * t) * out,
    0.073 * sin(t * 7.638) * out,
  )
  m[5].multiply(
    lips.makeScale(1, 1, length).setPosition(0.00157 * out * sin(3.71 * t), 0, 0.497 * (1 - length)),
  )
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1
    const flick = sin(17 * t) * max(0, cos(1.71 * t + 2.928 * s)) ** 18
    const move = gallop * 0.407 * sin(bound - 0.57) + 0.163 * walk * sin(bound * 2 - 0.361)
    const warm = d.shape === 0
    attach(
      m,
      6 + i,
      3,
      ears[i],
      (warm ? 0.32 : -0.18) * flick + 0.193 * run + move * (warm ? 1 : 0.4),
      s * (-0.197 * intent + 0.163 * flick - 0.12 * run),
      s * (warm ? 0.037 + 0.053 * intent + 0.061 * flick : 0.066 * intent - 0.163 * run - 0.173 * flick),
    )
  }
  // A wave travels down the five bones of the tail.
  for (let i = 0; i < 5; i++) {
    const pulse = sin(t * (8.136 + seed * 2.779) - 0.72 * i)
    const swing = (0.053 + 0.264 * mood - 0.048 * gallop) * pulse
    const base = 0.064 * sin(t * 1.621 + seed + 0.71 * i) + 0.02 * walk * sin(bound - 1.12)
    const dy =
      i === 0 ? 0.207 + 0.328 * mood - 0.413 * run + 0.897 * rest - 0.37 * bow : 0.027 * mood - 0.087 * rest
    attach(
      m,
      8 + i,
      i === 0 ? 1 : 7 + i,
      brush[i],
      dy + base,
      swing + 0.39 * rest * min(1, 3 - i),
      0.057 * pulse,
    )
  }
  attach(
    m,
    13,
    2,
    throat,
    -0.044 - 0.274 * sin(bound * 2) * walk,
    0.016 * sin(6.7 * t),
    0.14 * sin(bound) * walk,
  )
  for (let i = 0; i < 4; i++) {
    const fore = i < 2,
      s = i % 2 ? 1 : -1
    const [base, , , pad] = limbs[i]
    const step = contact(i, phase, gait)
    const extra = paw * Number(i === 1)
    const arch = walk * step.arch
    const move = step.d * stride * walk
    const forward = fore ? 0.234 * bow - 0.091 * rest + 0.187 * extra : 0.13 * rest
    const a =
      pad[0] +
      s *
        ((fore ? 0 : 0.066 * gallop) +
          0.016 * arch +
          (fore ? 0.023 * smooth(0.044, 0.167, -move) : 0.029 * smooth(2.29, 3.73, gait)) +
          (fore ? 0.014 : 0.049) * rest +
          0.016 * bow +
          0.027 * extra)
    const b = pad[2] + forward + move
    const height = land(a, b)
    const high = fore ? step.swing : 1 - step.swing
    const rise =
      arch * (0.039 + 0.012 * run + 0.013 * gallop + 0.029 * gallop * smooth(0.5, 0.81, high)) +
      extra * 0.281
    A.fromArray(base).applyMatrix4(m[fore ? 0 : 1])
    A.z += move * (fore ? 0.101 : 0.112)
    A.z += fore ? 0.022 * arch + 0.02 * gallop * arch : 0
    // Abduct the shoulder above a planted paw on the uphill side.
    if (fore) A.x += s * (0.021 * smooth(0.031, 0.133, -move) + 0.019 * smooth(0.082, 0.297, s * bank))
    if (!fore) A.x += 0.026 * s * rest + 0.041 * s * gallop
    F.set(a, height + pad[1] + rise, b)
    solve(m, i, rest, arch)
    const bend = arch * ((fore ? 0.794 : 0.573) - 0.883 * step.swing + 0.277 * run)
    const groundPitch = -atan((land(a, b + 0.046) - land(a, b - 0.03)) / 0.076)
    const sole = m[legs + i * 4 + 3]
    // The heel follows the shank through the swing and settles
    // flat again as soon as the pad takes weight.
    const metacarpal = m[legs + i * 4 + 2].elements
    const heel = Math.atan2(metacarpal[6], metacarpal[5])
    const request = groundPitch + bend + 0.683 * extra
    pivot(
      sole,
      pad,
      mix(request, clamp(request, heel - 0.488, heel + 0.488), smooth(0.0, 0.16, arch)),
      0,
      bank,
    )
    sole.elements[12] += a - pad[0]
    sole.elements[13] += F.y - pad[1]
    sole.elements[14] += b - pad[2]
  }
  return pant
}
