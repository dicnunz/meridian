import { doors as frontSeams } from './openings.js'
import {
  sin,
  cos,
  tau,
  abs,
  max,
  sign,
  mix,
  sides,
  white,
  rubber,
  soot,
  trim,
  paint,
  metal,
  carbon,
  polished,
  seam,
  lens,
  blend,
  plus,
  seq,
  ease,
  bead,
} from './form.js'
import { rolled } from './pierce.js'

// Compound mirror housing. A hollow bevel around a gently convex rear lens,
// with the repeater bedded in the seam between the two coloured halves.
function mirror(d, s) {
  const { B, gt, utility, high, fine, near, sport, w, nose, rear, sideAt, deck, roofLine } = d
  const a = high ? 0.896 : 0.912
  const p = sideAt(s, a, 0.121)
  const base = deck(mix(rear, nose, a), s * roofLine)
  const width = high ? 0.151 : gt ? 0.118 : 0.126
  const height = high ? 0.106 : gt ? 0.058 : 0.069
  const r = w + (high ? 0.097 : 0.032),
    y = base[1] + (high ? 0.131 : 0.102),
    z = p[2] - 0.089
  const tip = [s * (r - 0.051), y - 0.023, z + 0.042]
  const elbow = [s * (r - 0.105), y - 0.058, z + 0.034]
  const pivot = [s * (r - 0.118), y - 0.059, z + 0.042]
  B.rod(p, elbow, high ? 0.062 : 0.043, rubber, 0, fine ? 11 : 5, 0.032)
  B.rod(pivot, tip, 0.033, trim, 60, fine ? 9 : 5, 0.039)
  if (fine) {
    B.oval(...elbow, 0.041, 0.026, 0.041, trim, 60, 11, 6)
    B.oval(...p, 0.061, 0.049, 0.07, rubber, 60, 11, 7)
    B.rod(plus(elbow, 0, -0.018, 0.001), tip, 0.013, 0xa09c93, metal, 7, 0.018)
  }
  const sections = (v, k) => {
    const [a, b, h] = k
    const x = cos(tau * v),
      t = sin(tau * v)
    const u = high ? sign(x) * abs(x) ** 0.641 : x
    const j = high ? sign(t) * abs(t) ** 0.71 : t
    return [
      s * (r + width * a * u),
      y + height * (j * b + 0.079 * u * a - 0.137 * u * u * a),
      z + 0.039 * u * a + h,
    ]
  }
  const shell = (curve, colour, id, v0 = 0, v1 = 1, n = fine ? 24 : 10) => {
    const tip = curve.at(-1)
    const capped = tip[0] <= 0.005
    const first = B.positions.length / 3
    if (capped) curve = curve.slice(0, -1)
    B.patch(
      seq(n, v0, v1),
      curve.map((_, j) => j),
      (v, j) => sections(v, curve[j]),
      colour,
      id,
      v0 === 0 && v1 === 1,
    )
    if (capped) B.pole(first + (curve.length - 1) * (n + 1), n, sections(0, [0, 0, tip[2]]), colour, id)
  }
  if (!fine) {
    shell(
      [
        [1, 1, 0.009],
        [0.785, 0.886, 0.068],
        [0.005, 0.005, 0.101],
      ],
      white,
      paint,
      0,
      1,
      7,
    )
    shell(
      [
        [1, 1, 0.009],
        [0.003, 0.003, -0.007],
      ],
      0x515860,
      132,
      0,
      1,
      7,
    )
    return
  }
  const contour = fine
    ? [
        [0.947, 0.911, -0.006],
        [1, 1, 0.012],
        [0.991, 0.994, 0.041],
        [0.863, 0.948, 0.072],
        [0.532, 0.612, 0.097],
        [0.002, 0.002, 0.111],
      ]
    : [
        [0.896, 0.949, -0.003],
        [1, 1, 0.032],
        [0.681, 0.819, 0.074],
        [0.004, 0.004, 0.104],
      ]
  shell(contour, white, paint, 0, 0.5, fine ? 14 : 6)
  shell(contour, trim, 60, 0.5, 1, fine ? 14 : 6)
  shell(
    [
      [0.95, 0.912, -0.003],
      [0.931, 0.884, -0.015],
      [0.848, 0.822, -0.017],
      [0.831, 0.797, -0.008],
    ],
    rubber,
    60,
  )
  shell(
    [
      [0.874, 0.837, -0.008],
      [0.623, 0.651, -0.014],
      [0.002, 0.002, -0.021],
    ],
    0x919fa7,
    132,
  )
  if (fine) {
    const led = [
      [0.989, 1, 0.003],
      [1.006, 1, 0.018],
      [0.996, 1, 0.043],
      [0.933, 1, 0.061],
      [0.863, 1, 0.074],
      [0.691, 1, 0.089],
      [0.477, 1, 0.102],
      [0.264, 1, 0.109],
    ]
    bead(
      B,
      led.map((q) => sections(0, q)),
      0.0048,
      0xbab9b0,
      57,
      6,
    )
    const stripe = seq(14, 0.033, 0.473).map((u) => sections(u, [0.943, 0.905, -0.011]))
    bead(B, stripe, 0.0028, 0x787b80, metal, 5)
  }
}
function handle(d, s, z, t) {
  const { B, waist, gt, sport, lux, high, variant } = d
  const xShift = gt ? 0.029 : high ? 0.044 : 0.04
  const at = (u, v, h) => {
    const [a, b] = rolled(u, v, 0.147, 0.914)
    return waist(s, z + a * 0.101, t + b * 0.023 - 0.0084 * a, h)
  }
  // A dark cup followed by the cast grip and a hairline gap at the pivot.
  B.patch(14, 5, (u, v) => at((2 * u - 1) * 1.065, (2 * v - 1) * 1.326, 0.005), rubber, 60)
  const grip = (u, v) => {
    const k = u * 2 - 1
    return at(k, v, xShift * (0.381 + 0.619 * (1 - k * k)) - 0.009 * v * v + 0.003)
  }
  B.patch(
    15,
    6,
    (u, v) => grip(u, 2 * v - 1),
    sport || lux ? 0x919598 : white,
    sport || lux ? metal : paint,
  )
  for (const s of sides) B.patch(12, 1, (u, v) => blend(grip(u, s), at(u * 2 - 1, s, 0.001), v), trim, 60)
  B.patch(1, 2, (u, v) => plus(grip(0.81 + 0.016 * u, 2 * v - 1), s * 0.001, 0, 0), trim)
  if (high || lux) {
    const p = grip(0.917, 0.115)
    B.oval(...p, 0.005, 0.008, 0.008, 0xd3cdaa, metal, 10, 4)
    B.bar(...plus(p, 0.004 * s, 0, 0), 0.004, 0.007, 0.0015, soot)
  }
}
function doors(d, s) {
  const {
    B,
    w,
    fine,
    gt,
    high,
    utility,
    hatch,
    sport,
    variant,
    side,
    waist,
    deck,
    roofLine,
    nose,
    rear,
    base,
  } = d
  const { paired, front, back, post, frontSill, rearSill } = frontSeams[variant]
  for (const [topZ, foot, isBack] of [
    [front, frontSill, 0],
    [back, rearSill, 1],
    ...(paired ? [[post, post - 0.033, 0]] : []),
  ]) {
    const sweep = (v) => {
      const t = 0.125 + 0.875 * v
      const f = paired && isBack ? ease(0.56, 1, v) : ease(0.108, 0.849, v)
      const z = mix(foot, topZ, f) + 0.016 * sin(t * tau) - 0.016 * sin(0.125 * tau) * (1 - f)
      return side(s, z, t, 0.00175)
    }
    if (!fine) {
      B.patch(
        1,
        [0, 0.12, 0.38, 0.61, 0.79, 0.918],
        (u, v) => plus(sweep(v), s * 0.013, 0, (u - 0.5) * 0.011),
        0x191a1a,
      )
      continue
    }
    const leg = seq(29).map(sweep)
    const belt = seq(8, 0.987, roofLine).map((q) => deck(topZ, s * q, 0.002))
    bead(B, leg.concat(belt), 0.00255, 0x171817, 0, 5, [s, 0, 0])
  }
  if (!fine) {
    const latch = (z, t) =>
      B.patch(
        2,
        [0, 0.65, 1],
        (u, v) =>
          waist(
            s,
            z + 0.202 * (u - 0.5),
            t + 0.04 * (v - 0.51) - u * 0.011,
            0.016 + 0.012 * Math.sin(Math.PI * u) + 0.013 * v,
          ),
        0xa2a29d,
        metal,
      )
    latch((paired ? post : back) + 0.169, high ? 0.812 : gt ? 0.805 : 0.823)
    if (paired) latch(back + 0.182, 0.86)
    return
  }
  const outline = seq(19, rearSill, frontSill).map((z) => side(s, z, 0.125, 0.003))
  bead(B, outline, 0.0025, 0x191b1c, 0, 5, [s, 0, 0])
  handle(d, s, (paired ? post : back) + 0.169, high ? 0.812 : gt ? 0.805 : 0.823)
  if (paired) handle(d, s, back + 0.182, 0.86)
  if (s < 0) {
    const atZ = gt ? -1.63 : -1.7
    const arc = seq(27).map((v) =>
      waist(s, atZ + 0.078 * cos(v * tau), 0.815 + 0.079 * sin(v * tau), 0.0025),
    )
    bead(B, arc, 0.0021, 0x1c1e1e, 0, 5, [s, 0, 0], true)
  }
}
function skirt(d, s) {
  const { B, w, r, fine, gt, sport, lux, high, base, waist, side } = d
  const half = 1.44 - r - 0.024
  const boundary = seq(fine ? 20 : 3, -half, half)
  const row = (z, profile) => {
    const [x, y] = profile
    const up = sport ? 0.046 * ease(0.492, 1, abs(z)) : high ? 0.018 : 0
    const bulge = 0.048 * (abs(z) / half) ** 4
    const point = side(s, z, 0)
    return [s * (max(w - (high ? 0.069 : 0.094) + bulge, abs(point[0])) + x), base + y + up, z]
  }
  const group = (profile, c, id) => {
    B.patch(
      boundary,
      profile.map((_, i) => i),
      (z, j) => row(z, profile[j]),
      c,
      id,
    )
  }
  group(
    fine
      ? [
          [0.001, 0.068],
          [0.024, 0.037],
          [0.033, 0.009],
          [0.028, -0.011],
          [0.013, -0.017],
          [-0.067, -0.017],
        ]
      : [
          [0.001, 0.057],
          [0.036, 0.028],
          [-0.028, -0.011],
        ],
    high ? 0x343536 : sport ? 0x282932 : white,
    high ? 60 : sport ? carbon : paint,
  )
  if (fine) {
    const line = boundary.map((z) => row(z, [0.032, 0.015]))
    bead(B, line, 0.0048, high ? 0x84837d : 0x666765, high || lux ? metal : polished, 5)
    if (high) {
      for (const z of [-0.764, 0, 0.764]) B.bar(s * (w - 0.031), base - 0.011, z, 0.161, 0.044, 0.057, trim)
      B.bar(s * (w + 0.034), base - 0.028, 0, 0.117, 0.046, 1.837, rubber)
      B.rod(
        [s * (w + 0.083), base - 0.025, -0.913],
        [s * (w + 0.083), base - 0.025, 0.913],
        0.021,
        0xa3a09b,
        metal,
        9,
      )
    }
  }
}
function gills(d, s) {
  const { B, G, fine, gt, sport, high, waist, side } = d
  if (!sport) return
  const at = (u, v, h) => {
    const a = (u + 1) * 0.5,
      b = (v + 1) * 0.5
    const z = gt ? 0.724 + 0.363 * a + 0.027 * b : 0.99 + 0.257 * a
    const t = gt ? 0.642 + 0.029 * a + 0.112 * b : 0.834 + 0.027 * a + 0.044 * b
    return waist(s, z, t, h)
  }
  if (!fine) {
    B.patch(4, 1, (u, v) => at(2 * u - 1, 2 * v - 1, 0.016), 0x1b1c1d)
    B.patch(4, 1, (u, v) => at(2 * u - 1, 0.16 * v - 0.09, 0.022), 0xa6a19d, metal)
    return
  }
  B.patch(16, 4, (u, v) => at(2 * u - 1, 2 * v - 1, 0.0067), 0x222426, 131)
  for (const v of [-1, 1]) {
    const strip = seq(17, -1, 1).map((u) => at(u, v, 0.0095))
    bead(B, strip, 0.004, 0x64696d, polished, 5, [s, 0, 0])
  }
  B.patch(16, 1, (u, v) => at(2 * u - 1, v * 0.161 - 0.094, 0.016 - 0.006 * v), 0xadadab, metal)
  if (gt)
    for (const i of [0, 1, 2]) {
      const t = 0.111 + i * 0.265
      B.patch(1, 5, (u, v) => at(t + u * 0.051 + (v - 0.5) * 0.057, 2 * v - 1, 0.011 + u * 0.004), trim, 60)
    }
}
function shutLines(d, s) {
  const { B, gt, deck, nose, sport, high, variant, fine, fore } = d
  if (!fine) return
  const at = (z, t) => deck(z, t, 0.002)
  const line = fore.slice(0, -1).map((z) => at(z, s * (0.56 + (d.roofLine - 0.56) * ease(1.88, nose, z))))
  bead(B, line, 0.0024, 0x13161a, 0, 5)
  const strip = seq(20, 0, 0.56).map((q) =>
    at(d.join - (d.join - nose) / (fore.length - 1) - 0.041 * (1 - (q * q) / 0.56 ** 2), q * s),
  )
  bead(B, strip, 0.0026, 0x171718, 0, 5)
}
export function fittings(d) {
  for (const s of sides) {
    const start = d.B.positions.length / 3
    mirror(d, s)
    // Move the complete stalk with the leaf, including the repeater.
    if (d.fine && d.parked) (d.B.hinged ??= []).push([start, d.B.positions.length / 3])
    skirt(d, s)
    doors(d, s)
    gills(d, s)
    shutLines(d, s)
  }
}
