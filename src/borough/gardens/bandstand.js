// Two octagonal music pavilions. Their stairs and plinths meet the
// original grades. Inside the railing you can stand by the players.
import { M, jewel, tau } from '../../bell/iron.js'
import { pipe, turned, pivot, pathOf } from '../../craft.js'
import { bm, black, iron, brass, gold, flame, walnut } from './works.js'
import { bill } from './bill.js'
import { chairs, orchestra } from './stage.js'
const { max, abs, floor, sin, cos, PI, tan, hypot, sqrt } = Math
const stone = 0xcbb995,
  lime = 0xeee5be,
  drop = 0xd69f50,
  teak = 0x845030,
  pewter = 0xa2a99a
const span = 4.891,
  cap = 5.552,
  joint = tan(PI / 8),
  half = span * joint,
  stair = 1.325,
  nosing = 0.319
export const steps = 5,
  deck = 0.869,
  seal = span + nosing * steps
export const octagon = (x, z) => max(abs(x), abs(z), (abs(x) + abs(z)) * 0.707106781187)
export const roofProfile = [
  [0, 9.864],
  [0.228, 9.043],
  [0.618, 8.642],
  [1.019, 8.264],
  [1.244, 8.198],
  [1.276, 8.133],
  [1.277, 7.629],
  [1.391, 7.261],
  [1.817, 6.932],
  [2.411, 6.291],
  [2.977, 5.901],
  [3.618, 5.581],
  [4.39, 5.327],
  [5, 5.187],
  [5.39, 5.144],
  [cap, 5.13],
]
function skin(u, v) {
  const r = octagon(u, v)
  if (r > cap) return 0
  for (let i = 1; i < roofProfile.length; i++) {
    const [x, h] = roofProfile[i]
    if (r > x) continue
    const [a, b] = roofProfile[i - 1]
    return b + ((h - b) * (r - a)) / (x - a)
  }
  return 0
}
export function bandstand(plan, s) {
  const id = s.p.id === 23 ? 0 : 1
  const stepHeight = deck / (steps + 1)
  s.ground = (x, z) => {
    if (octagon(x, z) <= span + 0.005) return deck
    if (z > span && z < seal && abs(x) < stair + 0.01)
      return stepHeight * max(1, steps - floor((z - span) / nosing))
    return null
  }
  s.canopy = { w: cap, d: cap, at: skin }
  const colour = id ? 'Garnet' : 'Ivy'
  for (let key of ['musicBase', 'ironPosts', 'gardenRail', 'cupola', 'billboard']) s.place(key + colour)
  for (let j = 0; j < 8; j++) {
    const theta = (PI * j) / 4
    const a = theta + PI / 8
    const u = (4.724 * sin(a)) / cos(PI / 8),
      v = (4.724 * cos(a)) / cos(PI / 8)
    s.post(u, v, 0.18, 5.008, -0.476)
    s.shade(u, v, 0.581, 0.491)
    s.light(u * 0.924, 3.449, v * 0.924, 0.654)
    if (j) {
      s.wall(
        (span - 0.143) * sin(theta),
        (span - 0.143) * cos(theta),
        2 * half,
        0.216,
        deck + 1.107,
        theta,
        -0.631,
      )
    } else {
      for (let e of bm) {
        s.wall(e * 0.5 * (half + stair), span - 0.129, half - stair, 0.197, deck + 1.116)
        s.wall(e * (stair + 0.031), span + nosing * steps * 0.5, 0.123, steps * nosing, deck + 0.83)
      }
    }
  }
  s.post(0, 0, cap, 9.951, 4.528)
  s.shade(0, 0, 6.374, 0.674)
  s.light(0, 3.973, 0, 1.027)
  s.light(0, 1.933, 4.416, 0.951)
  for (let e of bm) {
    let x = e * 2.317,
      z = 5.147
    s.wall(x, z, 1.283, 0.102, 2.047, -e * 0.08, -0.341)
    s.shade(x, z, 0.741, 0.337)
  }
  orchestra(s, id, deck)
  ;(plan.venues ??= [])[id] = { id, s, x: s.x, y: s.y + deck, z: s.z, artists: chairs }
}
const themes = [
  { iron: 0x19433d, rail: 0x306450, ring: 0xe4ce93, roof: 0x38766d, trim: 0x91552b },
  { iron: 0x502727, rail: 0x893f32, ring: 0xf2d4a0, roof: 0x7d4431, trim: 0x373938 },
]
function roofStrip(b, r, h, R, H, tint, material, segments = 1) {
  for (let i = 0; i < segments; i++) {
    const a = (i * 2) / segments - 1,
      d = ((i + 1) * 2) / segments - 1
    const c = typeof tint === 'function' ? tint(i) : tint
    b.quad(
      [r * a * joint, h, r],
      [r * d * joint, h, r],
      [R * d * joint, H, R],
      [R * a * joint, H, R],
      c,
      material,
      6 / segments,
      hypot(H - h, R - r),
    )
  }
}
// The deck is almost a metre above the paving light map. Bake a soft
// occlusion directly into the wood under each chair, instrument and
// shoe. The foot targets are shared with the quartet's four stances.
const stances = [
  [0.222, 0.061],
  [0.224, 0.063],
  [0.159, -0.092],
  [0.229, 0],
]
const pools = [
  [0, 3.43, 0.979, 0.472, 0.57],
  [-0.59, 1.301, 1.274, 0.458, 0.513],
  [-2.274, -0.536, 0.417, 0.289, 0.398],
  [1.774, -1.291, 1.26, 0.93, 0.584],
]
for (const [i, { x, z, a }] of chairs.entries()) {
  pools.push([x, z, 0.524, 0.411, 0.421])
  const [l, d] = stances[i]
  for (const e of [-1, 1]) {
    const u = l * e,
      v = 0.043 + e * d + (i === 3 ? 0.275 : 0)
    const X = x + u * cos(a) + v * sin(a),
      Z = z + v * cos(a) - u * sin(a)
    pools.push([X, Z, 0.179, 0.244, 0.375], [X, Z, 0.098, 0.162, 0.708])
  }
}
function floorboard(b, k, r, q, col) {
  const edge = b.c.length,
    offset = b.p.length
  const near = k === 2 && r < 3.525
  const length = near ? Math.max(3, Math.ceil((2 * q * joint) / 0.069)) : k ? 7 : 1
  const cuts = near ? 3 : 1
  for (let j = 0; j < cuts; j++) {
    const R = r + ((q - r) * j) / cuts,
      Q = r + ((q - r) * (j + 1)) / cuts
    for (let i = 0; i < length; i++) {
      const u = (2 * i) / length - 1,
        v = (2 * (i + 1)) / length - 1
      b.quad(
        [u * R * joint, deck, R],
        [v * R * joint, deck, R],
        [v * Q * joint, deck, Q],
        [u * Q * joint, deck, Q],
        col,
        M.wood,
        6 / length,
        Q - R,
      )
      const last = b.st.length - 8
      for (let h = 0; h < 8; h += 2) {
        b.st[last + h] += (6 * i) / length
        b.st[last + h + 1] += R - r
      }
    }
  }
  if (!k) return
  for (let j = offset, i = edge; j < b.p.length; j += 3, i += 4) {
    let factor = 1
    const x = b.p[j],
      z = b.p[j + 2]
    for (let h = 0; h < pools.length; h++) {
      const a = pools[h]
      const dx = (x - a[0]) / a[2]
      if (abs(dx) > 1.87) continue
      const dz = (z - a[1]) / a[3],
        d = dx * dx + dz * dz
      if (d < 3.5) factor *= 1 - a[4] * Math.exp(-1.057 * d)
    }
    for (let h = 0; h < 3; h++) b.c[i + h] *= factor
  }
}
function base(b, k, p) {
  for (let i = 0; i < 8; i++)
    pivot(b, 0, 0, 0, PI * i * 0.25, () => {
      b.box(0, 0.004, span - 0.174, 2 * half, 1.341, 0.219, stone, M.block)
      b.box(0, 0.629, span - 0.073, 2 * half, 0.114, 0.147, p.iron, M.paint)
      b.box(0, 0.731, span - 0.068, 2 * half, 0.151, 0.167, p.ring, M.lime)
      b.box(0, 0.811, span - 0.073, 2 * half, 0.103, 0.149, teak, M.wood)
      const n = k === 2 ? 24 : k ? 8 : 1
      for (let t = 0; t < n; t++) {
        const r = (span * t) / n,
          q = (span * (t + 1)) / n
        const col = [0xa36f40, 0xa97349, 0x966341, 0xac794a][(t + i) % 4]
        floorboard(b, k, r, q, col)
        if (k === 2 && q < 4.83) b.box(0, deck + 0.0008, q, q * 2 * joint, 0.0015, 0.0034, walnut, M.iron)
      }
      if (k) {
        b.box(0, 0.825, span + 0.009, half * 2 + 0.031, 0.047, 0.048, brass, M.brass)
        for (let m = -2; m <= 2; m++) {
          if (!i && abs(m) < 2) continue
          const u = m * 0.812
          b.box(u, 0.274, span - 0.018, 0.687, 0.463, 0.062, teak, M.wood)
          b.box(u, 0.283, span + 0.023, 0.617, 0.391, 0.013, p.iron, M.paint)
          b.box(u, 0.286, span + 0.035, 0.516, 0.319, 0.017, p.rail, M.paint)
          if (k === 2) {
            for (let e of bm)
              b.beam(
                [u - 0.267 * e, 0.151, span + 0.057],
                [u + 0.267 * e, 0.403, span + 0.057],
                0.018,
                p.ring,
                M.lime,
              )
            jewel(b, u, 0.284, span + 0.059, 0.057, 0.057, brass, M.brass, 10, 5)
          }
        }
      }
    })
  const rise = deck / (steps + 1)
  for (let j = 0; j < steps; j++) {
    const h = rise * (steps - j),
      z = span + (j + 0.5) * nosing
    b.box(0, (h - 0.32) * 0.5, z, stair * 2, h + 0.32, nosing + 0.008, stone, M.block)
    b.box(0, h - 0.029, z, stair * 2 + 0.012, 0.058, nosing + 0.042, 0xe5d7af, M.lime)
    if (k) b.box(0, h + 0.0006, z + 0.134, stair * 2, 0.002, 0.028, brass, M.brass)
  }
  for (let e of bm) {
    let x = e * (stair + 0.016)
    const top = deck + 0.949
    b.box(x, 0.308, span + 0.748, 0.136, 0.827, 1.59, stone, M.concrete)
    for (let i = 0; i < 5; i++) {
      const h = top - i * rise,
        z = span + i * nosing
      b.tube(
        x,
        0.665 - i * rise * 0.26,
        z,
        i % 4 ? 0.021 : 0.053,
        h - 0.639 + i * rise * 0.26,
        p.iron,
        M.iron,
        k ? 11 : 5,
      )
      if (i % 4 === 0) jewel(b, x, h, z, 0.078, 0.078, gold, M.brass, k ? 12 : 7, k ? 6 : 3)
    }
    b.beam([x, top, span - 0.01], [x, top - 4 * rise, span + 4 * nosing], 0.076, brass, M.brass)
  }
}
function column(b, k, p) {
  const n = [6, 10, 17][k]
  const X = 4.724 * joint
  pivot(b, X, 0, 4.724, 0, () => {
    b.box(0, 1.056, 0, 0.316, 0.411, 0.316, lime, M.block)
    turned(
      b,
      0,
      0,
      0,
      k
        ? [
            [0.152, 1.19],
            [0.167, 1.267],
            [0.161, 1.311],
            [0.127, 1.351],
            [0.103, 1.38],
            [0.099, 1.811],
            [0.121, 1.854],
            [0.113, 1.893],
            [0.087, 1.94],
            [0.083, 3.98],
            [0.104, 4.021],
            [0.117, 4.108],
            [0.167, 4.162],
            [0.176, 4.681],
            [0.213, 4.769],
            [0.237, 4.918],
          ]
        : [
            [0.159, 1.12],
            [0.099, 1.431],
            [0.086, 4.028],
            [0.213, 4.867],
          ],
      p.iron,
      M.iron,
      n,
    )
    if (k)
      for (let [y, r] of [
        [1.343, 0.141],
        [1.873, 0.121],
        [3.968, 0.097],
        [4.121, 0.159],
        [4.731, 0.233],
      ]) {
        b.tube(0, y, 0, r, 0.042, p.ring, M.brass, n)
        if (k === 2) b.tube(0, y + 0.024, 0, r + 0.008, 0.014, brass, M.brass, n)
      }
    if (k === 2) {
      for (let j = 0; j < 8; j++) {
        const a = (tau * j) / 8
        b.tube(0.079 * sin(a), 2.12, 0.079 * cos(a), 0.012, 1.742, p.rail, M.iron, 6)
      }
    }
  })
  b.box(0, 4.831, 4.728, X * 2 + 0.21, 0.289, 0.244, p.rail, M.paint)
  b.box(0, 4.717, 4.728, X * 2 + 0.24, 0.063, 0.274, p.iron, M.paint)
  b.box(0, 4.946, 4.728, X * 2 + 0.24, 0.071, 0.264, p.ring, M.lime)
  if (!k) return
  const arch = (t) => [3.706 * t - 1.853, 3.782 + 0.849 * sqrt(max(0, 1 - (2 * t - 1) ** 2)), 4.729]
  pipe(b, pathOf(k === 2 ? 28 : 13, arch), 0.049, p.iron, M.iron, k === 2 ? 8 : 5)
  for (let e of bm) {
    let i = e * 1.199
    b.beam([i, 4.531, 4.729], [i, 4.749, 4.729], 0.057, p.ring, M.iron)
    b.beam([e * 1.833, 3.74, 4.728], [e * 1.894, 4.294, 4.728], 0.078, p.iron, M.iron)
    if (k === 2) {
      for (let j = 0; j < 2; j++) {
        const curl = pathOf(27, (t) => {
          const a = PI * (0.229 + 2.169 * t)
          const r = 0.274 * (1 - 0.883 * t)
          return [
            e * ((j ? 1.493 : 1.669) + (j ? -1 : 1) * r * sin(a)),
            (j ? 4.541 : 4.287) + r * 0.903 * cos(a),
            4.728,
          ]
        })
        pipe(b, curl, 0.019, p.rail, M.iron, 6)
        jewel(b, ...curl.at(-1), 0.041, 0.039, p.ring, M.brass, 9, 5)
      }
    }
  }
  b.tube(0, 4.222, 4.729, 0.033, 0.444, brass, M.brass, 8)
  b.tube(0, 4.071, 4.729, 0.106, 0.278, flame, M.bulb, k === 2 ? 14 : 8, 0.138)
  b.tube(0, 4.352, 4.729, 0.165, 0.102, p.iron, M.iron, k === 2 ? 14 : 8, 0.047)
  b.tube(0, 4.047, 4.729, 0.114, 0.04, brass, M.brass, 9)
  if (k === 2)
    for (let t = 0; t < 5; t++) {
      let a = (tau * t) / 5
      b.beam(
        [0.111 * sin(a), 4.053, 4.729 + 0.111 * cos(a)],
        [0.14 * sin(a), 4.361, 4.729 + 0.14 * cos(a)],
        0.012,
        p.iron,
        M.iron,
      )
    }
}
function jardin(b, k, p) {
  for (let i = 0; i < 8; i++)
    pivot(b, 0, 0, 0, PI * i * 0.25, () => {
      for (let e of i ? [0] : bm) {
        let width = e ? 0.672 : 3.91
        const x = e * 1.672
        const z = 4.754
        b.box(x, 0.979, z, width, 0.183, 0.129, p.iron, M.paint)
        b.box(x, 1.798, z, width, 0.089, 0.142, p.rail, M.paint)
        b.box(x, 1.854, z, width, 0.034, 0.158, brass, M.brass)
        if (!k) {
          b.box(x, 1.411, z, width, 0.163, 0.083, p.rail, M.paint)
          continue
        }
        const holes = e ? 2 : 11
        for (let j = 0; j < holes; j++) {
          const a = width / holes,
            u = x - width / 2 + a * (j + 0.5)
          b.box(u, 1.41, z, 0.034, 0.78, 0.032, p.iron, M.iron)
          b.box(u, 1.201, z, 0.064, 0.064, 0.064, p.ring, M.iron)
          b.box(u, 1.624, z, 0.071, 0.067, 0.071, p.ring, M.iron)
          if (k === 2) {
            for (let f of bm) {
              b.beam([u, 1.113, z], [u + 0.127 * f, 1.42, z], 0.022, p.rail, M.iron)
              b.beam([u + 0.127 * f, 1.42, z], [u, 1.698, z], 0.022, p.rail, M.iron)
            }
            jewel(b, u, 1.42, z, 0.052, 0.051, brass, M.brass, 8, 5)
          }
        }
        if (k === 2) for (let y of [1.14, 1.719]) b.box(x, y, z, width, 0.031, 0.044, p.rail, M.iron)
      }
    })
}
function dome(b, k, p) {
  const size = k === 2 ? 32 : k ? 18 : 10
  for (let i = 0; i < 8; i++)
    pivot(b, 0, 0, 0, PI * i * 0.25, () => {
      const ring = roofProfile
      for (let j = 7; j < ring.length; j++) {
        const [x, y] = ring[j - 1],
          [X, Y] = ring[j]
        roofStrip(b, x, y, X, Y, i % 2 ? p.roof : p.rail, M.paint, k ? 6 : 1)
        if (k) {
          roofStrip(b, x, y - 0.087, X, Y - 0.087, p.ring, M.wood, 6)
          if (k === 2)
            for (let f of [-0.5, 0, 0.5, 1])
              b.beam([x * joint * f, y + 0.017, x], [X * joint * f, Y + 0.017, X], 0.036, p.trim, M.brass)
          b.beam([x * joint, y - 0.079, x], [X * joint, Y - 0.079, X], 0.156, p.iron, M.paint)
        }
      }
      b.box(0, 5.017, cap, 2 * cap * joint + 0.058, 0.207, 0.14, p.rail, M.paint)
      if (k) {
        b.box(0, 5.094, cap + 0.061, 2 * cap * joint + 0.082, 0.034, 0.071, p.ring, M.brass)
        b.box(0, 4.904, cap, 2 * cap * joint + 0.081, 0.053, 0.183, p.iron, M.paint)
        b.box(0, 7.726, 1.077, 0.887, 0.792, 0.064, black, M.iron)
        for (let x of bm) b.box(x * 0.436, 7.729, 1.096, 0.071, 0.81, 0.09, p.trim, M.iron)
        for (let t = 0; t < 7; t++) b.box(0, 7.392 + t * 0.104, 1.128, 0.898, 0.061, 0.109, p.rail, M.paint)
        b.box(0, 7.988, 1.119, 0.952, 0.064, 0.14, p.ring, M.brass)
      }
      for (let j = 1; j < 6; j++) {
        const [u, v] = ring[j - 1],
          [r, h] = ring[j]
        roofStrip(b, u, v, r, h, p.roof, M.paint)
      }
      if (!k) b.box(0, 7.65, 1.077, 0.913, 1.24, 0.16, p.iron, M.paint)
      if (k === 2)
        for (let j = 0; j < 11; j++) {
          const x = (j - 5) * 0.396
          b.box(x, 4.832, 5.427, 0.08, 0.163, 0.099, p.rail, M.paint)
          b.box(x, 4.799, 5.431, 0.121, 0.051, 0.111, p.ring, M.lime)
        }
    })
  turned(
    b,
    0,
    0,
    0,
    [
      [0.01, 6.23],
      [0.68, 6.477],
      [1.156, 7.07],
      [1.372, 7.367],
      [1.146, 7.553],
    ],
    p.iron,
    M.paint,
    size,
  )
  turned(
    b,
    0,
    0,
    0,
    [
      [0.338, 8.88],
      [0.319, 9.131],
      [0.217, 9.226],
      [0.077, 9.287],
      [0.044, 10.163],
    ],
    brass,
    M.brass,
    size,
  )
  jewel(b, 0, 9.522, 0, 0.196, 0.218, gold, M.brass, size, k === 2 ? 13 : 6)
  if (k) {
    b.tube(0, 4.84, 0, 0.036, 1.487, p.iron, M.iron, 8)
    jewel(b, 0, 4.66, 0, 0.244, 0.357, flame, M.bulb, k === 2 ? 20 : 10, k === 2 ? 13 : 7)
    b.tube(0, 4.958, 0, 0.357, 0.215, p.iron, M.iron, size, 0.071)
  }
}
function billboard(b, k, p, i) {
  for (let e of bm)
    pivot(b, e * 2.317, 0, 5.147, -e * 0.08, () => {
      for (let x of bm) {
        b.tube(x * 0.495, -0.37, 0, 0.039, 2.552, p.iron, M.iron, k ? 11 : 6)
        jewel(b, x * 0.495, 2.204, 0, 0.061, 0.083, brass, M.brass, k ? 11 : 6, k ? 6 : 3)
      }
      b.box(0, 1.783, 0, 1.283, 0.704, 0.093, p.iron, M.iron)
      b.box(0, 1.783, 0.057, 1.229, 0.617, 0.037, p.ring, M.brass)
      bill(b, 12 + i, 0, 1.783, 0.079, 1.217, 0.608)
    })
}
export const pavilions = {
  musicBase: base,
  ironPosts: (b, k, p) => {
    for (let i = 0; i < 8; i++) pivot(b, 0, 0, 0, PI * i * 0.25, () => column(b, k, p))
  },
  gardenRail: jardin,
  cupola: dome,
  billboard,
}
export const pavilionShapes = Object.fromEntries(
  ['Ivy', 'Garnet'].flatMap((s, i) =>
    Object.entries(pavilions).map(([key, f]) => [key + s, (b, k) => f(b, k, themes[i], i)]),
  ),
)
export function pavilionsDraw(draw) {
  for (let [key, f] of Object.entries(pavilionShapes))
    draw(key, f, [
      [2, 13, 5.947, 0, 0],
      [1, 48, 22, 36, 16],
      [0, 602, 293, 191, 87],
    ])
}
