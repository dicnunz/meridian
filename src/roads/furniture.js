// Fit the furniture to the continuous verge. Positive local x is the
// direction of rising chainage. Positive z is the driver's right.
import { backboard } from './backboard.js'
import { attachPosts } from './delineators.js'
import { works } from './seawall.js'
import { warning } from './attendant.js'
import { Batch } from '../batch.js'
import {
  roadsideAt,
  fenceSize,
  lamp,
  paddockRail,
  barrier,
  pole,
  arrow,
  reflector,
  junctionSign,
  endBoard,
} from '../fences.js'

const sides = [-1, 1]
const oak = [0x95836e, 0x9e8c77, 0x817361, 0x948370, 0x837667, 0x8d7c66]
const steel = 0x787d7a,
  wash = 0x989c9b,
  black = 0x252c2c,
  enamel = 0xd6d5c3,
  amber = 0xffb628,
  iron = 0x4c5454
const lift = (q, y, z = 0) => [q.x - q.dz * z, q.y + y, q.z + q.dx * z]
const frame = (B, q) => B.origin(q.x, q.y, q.z, Math.atan2(-q.dz, q.dx))
const level = (B) => B.origin(0, 0, 0)
function splitRail(B, o) {
  const { a, b, seed, side: s, begin, finish, variant } = o
  const ix = Math.abs(seed)
  const wood = oak[ix % oak.length]
  // Capped posts at entrances, weathered timber between them. Vary
  // the end grain and the height of individual cuts.
  const post = (p, end) => {
    frame(B, p)
    const height = end ? 1.342 : 1.236 + 0.076 * Math.sin(p.z * 3.61 + p.x * 0.07)
    const size = end ? 0.204 : 0.158
    B.box(0, (height - 0.19) / 2, 0, size, height + 0.19, size, wood, 1, [0xb1987f, 1])
    if (end) {
      B.box(0, height - 0.048, 0, size + 0.013, 0.045, size + 0.013, iron, 902)
      if (!variant) B.box(0, 0.122, 0, 0.222, 0.302, 0.221, 0x695743, 1)
    }
    for (let h of [0.477, 1.012]) {
      B.box(0, h, -s * 0.153, 0.048, 0.049, 0.022, 0x413e33, 902)
    }
  }
  post(a, begin)
  if (finish) post(b, true)
  level(B)
  for (let h of [0.477, 1.012]) {
    const z = -s * 0.087
    B.beam(lift(a, h, z), lift(b, h, z), 0.116, oak[(ix + 1) % oak.length], 1)
  }
  if ((begin || finish) && !variant) {
    const l = begin ? a : b,
      r = begin ? b : a
    B.beam(lift(l, 0.127, s * 0.099), lift(r, 0.988, s * 0.099), 0.088, wood, 1)
  }
}
const pattern = [
  // height, offset from steel channel, ambient occlusion of each fold
  [0.458, 0.081, 0.81],
  [0.481, 0.104, 0.92],
  [0.54, 0.173, 1.06],
  [0.569, 0.173, 0.89],
  [0.642, 0.106, 0.72],
  [0.708, 0.173, 1],
  [0.741, 0.173, 1.11],
  [0.825, 0.094, 0.89],
  [0.841, 0.081, 1],
]
function wGuard(B, o) {
  const { a, b, seed, side: s, begin, finish } = o
  const support = (q, end) => {
    frame(B, q)
    B.box(0, 0.352, 0.046 * s, 0.032, 0.981, 0.109, iron, 902)
    for (const f of [-0.008, 0.101]) B.box(0, 0.352, s * f, 0.137, 0.981, 0.016, steel, 902)
    B.box(0, 0.647, -0.041 * s, 0.131, 0.311, 0.111, iron, 902)
    B.box(0, 0.639, -0.111 * s, 0.041, 0.041, 0.074, 0xb4b4b1, 902)
    if (end) {
      // Folded, blunt terminal with the exposed cut facing outwards.
      B.box(0, 0.648, -0.042 * s, 0.141, 0.401, 0.294, steel, 902)
      B.box(0, 0.653, -0.048 * s, 0.151, 0.321, 0.237, 0xd5a542, 903)
      B.box(0, 0.64, -0.048 * s, 0.155, 0.041, 0.152, 0x393931)
    } else if (seed % 3 !== 0) {
      B.box(0, 0.827, 0.051 * s, 0.069, 0.167, 0.118, steel, 902)
      B.box(0, 0.882, 0.051 * s, 0.081, 0.049, 0.092, s > 0 ? enamel : amber, 904)
    }
  }
  support(a, begin)
  if (finish) support(b, true)
  level(B)
  const length = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
  // Follow the surface across a junction between grades without
  // exposing cracks between the two stamped ends.
  let u = lift(a, pattern[0][0], -s * pattern[0][1]),
    v = lift(b, pattern[0][0], -s * pattern[0][1])
  for (let k = 1; k < pattern.length; k++) {
    const [y, z, l] = pattern[k]
    const w = lift(a, y, -s * z),
      t = lift(b, y, -s * z)
    B.quad(u, v, t, w, wash, 902, length, y - pattern[k - 1][0], l)
    u = w
    v = t
  }
}
function marker(B, o, posts) {
  const { a, kind, side: s } = o
  frame(B, a)
  if (kind === reflector) {
    const start = B.p.length / 3
    B.box(0, 0.552, 0, 0.074, 1.431, 0.136, enamel)
    B.box(0, 1.057, 0, 0.078, 0.301, 0.14, black)
    for (const f of sides) B.box(f * 0.041, 1.067, 0, 0.011, 0.16, 0.082, f === s ? amber : enamel, 904)
    posts.push({ start, n: B.p.length / 3 - start, x: a.x, y: a.y + 0.071, z: a.z })
    B.box(0, 0.016, 0, 0.096, 0.146, 0.158, 0x8e7760)
    return
  }
  // A two-sided black chevron. Its point goes towards the inside
  // of the curve, for drivers approaching from either direction.
  B.box(0, 0.704, 0, 0.056, 1.711, 0.082, iron, 902)
  B.box(0, 1.532, 0, 0.082, 0.827, 0.664, black)
  for (let f of sides) {
    const at = (y, z, offset) => [offset * f, 1.524 + y, s * z]
    B.quad(
      at(-0.378, -0.299, 0.046),
      at(-0.378, 0.299, 0.046),
      at(0.391, 0.299, 0.046),
      at(0.391, -0.299, 0.046),
      amber,
      903,
    )
    for (let v of sides) {
      B.quad(
        at(0, -0.242, 0.052),
        at(0, 0.06, 0.052),
        at(v * 0.331, 0.24, 0.052),
        at(v * 0.331, -0.02, 0.052),
        0x18191a,
      )
      B.box(f * 0.054, 1.531 + v * 0.346, 0, 0.013, 0.025, 0.025, steel, 902)
    }
  }
}
const insulators = [-1.318, 0, 1.318]
function overhead(B, o) {
  const { a, next, seed, side: s } = o
  frame(B, a)
  const stain = oak[seed % oak.length]
  B.tube(0, -0.32, 0, 0.178, 10.041, stain, 3, 10, 0.103)
  B.tube(0, 0.044, 0, 0.186, 0.241, 0x4a3b2a, 3, 10, 0.182)
  B.box(-0.143, 8.689, 0, 0.147, 0.186, 3.181, 0x827259, 1)
  for (let k of sides) {
    B.beam([-0.148, 7.851, 0], [-0.148, 8.681, k * 0.977], 0.06, iron, 902)
    B.box(-0.211, 8.681, k * 0.956, 0.037, 0.105, 0.092, 0x42484a)
  }
  for (let z of insulators) {
    const x = z ? -0.143 : 0,
      h = z ? 8.782 : 9.582
    B.box(x, h + 0.119, z, 0.062, 0.27, 0.062, iron, 902)
    for (let k = 0; k < 2; k++) B.tube(x, h + 0.08 + k * 0.081, z, 0.103, 0.076, 0x546862, 0, 7, 0.071)
  }
  if (seed % 6 === 1) {
    // Fused pole-top transformer and drop.
    B.box(0, 7.25, s * 0.229, 0.093, 0.642, 0.426, iron, 902)
    B.tube(0, 6.84, s * 0.471, 0.232, 0.787, 0x929991, 902, 12)
    for (let y of [6.94, 7.54, 7.634]) B.tube(0, y, s * 0.471, 0.242, 0.046, 0x626c6c, 902, 12)
    B.tube(0, 7.675, s * 0.471, 0.065, 0.17, iron, 902, 8)
    B.beam([0, 7.82, s * 0.471], [-0.143, 8.201, s * 1.318], 0.03, black)
    B.beam([-0.143, 8.201, s * 1.318], [-0.143, 9.011, s * 1.318], 0.03, black)
    B.beam([0, 0.024, s * 0.193], [0, 6.899, s * 0.193], 0.032, black)
  }
  B.box(-0.176, 1.729, 0, 0.031, 0.252, 0.159, 0x9d8365, 902)
  B.box(-0.194, 1.729, 0, 0.016, 0.047, 0.116, black)
  if (!next) return
  level(B)
  // Both ends of each catenary come from the same insulator centres
  // as the electrical timber. The three conductors have unequal sag.
  for (let z of insulators) {
    const pin = (q) => {
      const offset = z ? -0.143 : 0
      return [q.x - q.dz * z + q.dx * offset, q.y + (z ? 9.011 : 9.811), q.z + q.dx * z + q.dz * offset]
    }
    const p = pin(a),
      q = pin(next)
    const slack = 4.06 + z * 0.248 + (seed % 13) * 0.037
    let prev = p
    for (let k = 1; k <= 10; k++) {
      const t = k / 10,
        h = 1 - t
      const endpoint = [h * p[0] + t * q[0], h * p[1] + t * q[1] - slack * t * h, h * p[2] + t * q[2]]
      B.beam(prev, endpoint, 0.025, 0x272f32)
      prev = endpoint
    }
  }
}
function roadLight(B, o) {
  const s = o.side
  frame(B, o.a)
  B.tube(0, -0.18, 0, 0.129, 6.727, 0x475056, 902, 10, 0.067)
  B.tube(0, -0.12, 0, 0.173, 0.732, iron, 902, 8, 0.145)
  B.box(0.083, 0.366, 0, 0.153, 0.267, 0.149, 0x3a3f44)
  B.beam([0, 6.373, 0], [0, 6.636, -s * 1.72], 0.096, iron, 902)
  B.beam([0, 6.636, -s * 1.72], [0, 6.582, -s * 2.32], 0.089, iron, 902)
  B.box(0, 6.54, -s * 2.32, 0.549, 0.166, 0.939, 0x3d4548, 902)
  B.box(0, 6.466, -s * 2.32, 0.584, 0.037, 0.973, iron)
  B.box(0, 6.42, -s * 2.32, 0.467, 0.074, 0.817, 0xffde9e, 7)
}
export function roadside(x, z) {
  const B = new Batch(),
    posts = []
  for (const o of roadsideAt(x / fenceSize, z / fenceSize)) {
    if (o.kind === paddockRail) splitRail(B, o)
    else if (o.kind === barrier) wGuard(B, o)
    else if (o.kind === junctionSign) warning(B, o)
    else if (o.kind === endBoard) backboard(B, o)
    else if (o.kind === pole) overhead(B, o)
    else if (o.kind === lamp) roadLight(B, o)
    else if (o.kind === arrow || o.kind === reflector) marker(B, o, posts)
  }
  works(B, x, z, fenceSize)
  const g = B.build()
  attachPosts(g, posts)
  return g
}
