import {
  P,
  M,
  pi,
  tau,
  pivot,
  hash,
  turned,
  jewel,
  both,
  brass,
  gilt,
  ink,
  bronze,
  ivory,
  bone,
  milk,
  cream,
  oak,
  tint,
} from './palette.js'
import { patch } from '../../craft.js'
import { wrap } from './pantry.js'
const { sin, cos, sqrt, max, min, hypot, pow, abs } = Math
const white = 0xffffff,
  clay = 0xb45831,
  sage = 0x77964e,
  soil = 0x422c1c,
  leaf = 0x528045

// The veins of each leaf slope up from the rib. A small twist towards
// the sun makes neighbouring leaves pick up different highlights.
function leafBlade(B, x, y, z, az, length, width, rise, arch, hue = leaf, steps = 3) {
  let c = cos(az),
    s = sin(az)
  if (B.macro) {
    const twist = sin(az * 131.341 + rise * 7.7) * 0.236
    patch(
      B,
      6,
      max(9, steps * 3),
      (u, t) => {
        const a = u * 2 - 1
        const w =
          (0.009 + 0.991 * sin(pi * pow(t, 1.268)) ** 0.811) *
          width *
          (1 + 0.05 * sin(t * tau * 7.96 + twist))
        const rotate = t * twist + az
        const c2 = cos(rotate),
          s2 = sin(rotate)
        const bend = sin(pi * t) * arch
        const dr = rise + arch * pi * cos(pi * t)
        const side = sin(t * 3 + 0.9) * twist * width * 1.17
        const flutter = (t - 0.623) * 0.764 + sin(t * 13) * 0.085
        const h = y + bend + rise * t + (abs(a) * 0.272 + a * a * 0.068 + flutter * a) * w
        const slope = 0.266 * Math.sign(a) + a * 0.201 + flutter
        return [
          [x + length * t * s + c2 * (w * a + side), h, z + length * t * c - s2 * (w * a + side)],
          [-s * dr - c2 * length * slope, length, -c * dr + s2 * length * slope],
          u,
          t,
        ]
      },
      hue,
      P.green,
    )
    return
  }
  let last
  for (let j = 0; j <= steps; j++) {
    let t = j / steps
    let w = (0.022 + 0.978 * sin(pi * pow(t, 1.34))) * width
    let bend = sin(pi * t) * arch
    let u = x + length * t * s,
      v = z + length * t * c
    let h = y + bend + rise * t
    let dr = rise + arch * pi * cos(pi * t)
    let turn = (t - 0.63) * 0.77
    let at = (a) => [u + c * w * a, h + (abs(a) * 0.353 + turn * a) * w, v - s * w * a]
    const n = (a) => [-s * dr - a * c * length * 0.471, length, -c * dr + a * s * length * 0.471]
    const row = [at(-1), at(0), at(1)]
    const normals = [n(-1), n(0), n(1)]
    if (j > 0)
      for (let i of [0, 1]) {
        B.quad(
          last.row[i],
          last.row[i + 1],
          row[i + 1],
          row[i],
          i === 0 ? tint(hue, 0.82) : hue,
          P.green,
          width,
          length / steps,
          1,
          4,
        )
        B.soften(last.normals[i], last.normals[i + 1], normals[i + 1], normals[i])
      }
    last = { row, normals }
  }
}
function planter(B, kind = 0) {
  if (kind === 0) {
    turned(
      B,
      0,
      0,
      0,
      [
        [0.066, 0.0],
        [0.079, 0.008],
        [0.089, 0.071],
        [0.103, 0.138],
        [0.096, 0.153],
        [0.011, 0.155],
      ],
      white,
      P.slip,
      13,
    )
    B.tube(0, 0.141, 0, 0.106, 0.012, gilt, M.brass, 13)
    B.tube(0, 0.151, 0, 0.092, 0.009, soil, M.flat, 13)
    return 0.156
  }
  if (kind === 1) {
    turned(
      B,
      0,
      0,
      0,
      [
        [0.061, 0],
        [0.069, 0.01],
        [0.084, 0.117],
        [0.09, 0.153],
        [0.096, 0.16],
      ],
      clay,
      P.biscuit,
      11,
    )
    B.tube(0, 0.119, 0, 0.093, 0.024, clay, P.roast, 11, 0.098)
    B.tube(0, 0.13, 0, 0.085, 0.014, soil, M.flat, 12)
    B.tube(0, 0.0, 0, 0.096, 0.015, clay, P.biscuit, 12, 0.106)
    return 0.141
  }
  if (kind === 2) {
    turned(
      B,
      0,
      0,
      0,
      [
        [0.077, 0],
        [0.088, 0.007],
        [0.079, 0.141],
        [0.042, 0.201],
        [0.052, 0.248],
        [0.048, 0.251],
        [0.026, 0.236],
      ],
      0x396a57,
      M.bottle,
      14,
    )
    turned(
      B,
      0,
      0.047,
      0,
      [
        [0.086, 0.0],
        [0.085, 0.021],
      ],
      brass,
      M.brass,
      14,
    )
    return 0.216
  }
  // Glass jar with a folded sleeve. A paper band and a soft knot.
  turned(
    B,
    0,
    0,
    0,
    [
      [0.054, 0.0],
      [0.064, 0.012],
      [0.059, 0.139],
      [0.077, 0.164],
      [0.083, 0.219],
    ],
    0x557575,
    M.bottle,
    11,
  )
  patch(
    B,
    14,
    2,
    (s, t, i, k) => {
      let a = tau * s,
        r = [0.053, 0.081, 0.129][k] + (i % 2 ? 0.004 : -0.006)
      const lift = 0.032 * (1 + sin(4 * a + 0.9)) * t
      return [
        [r * sin(a), 0.081 + 0.174 * t + lift, r * cos(a)],
        [sin(a), -0.44, cos(a)],
        s * 0.5,
        t * 0.215,
      ]
    },
    ivory,
    P.paper,
  )
  B.tube(0, 0.126, 0, 0.079, 0.031, white, P.velvet, 12, 0.086)
  for (let k of both)
    pivot(B, 0, 0.144, 0.075, k * 0.4, () => {
      B.beam([0, 0, 0], [k * 0.039, -0.059, 0.047], 0.017, white, P.velvet)
      jewel(B, k * 0.019, 0.001, 0.011, 0.02, 0.014, white, P.velvet, 7, 3)
    })
  return 0.163
}
// Flowers face in all directions, with the low heads pitched further
// out. Petals cup gently round the pollen rather than facing the camera.
function bloom(B, x, y, z, normal, r, petals = 8, fixed = false) {
  const [a, b, c] = normal
  const inv = 1 / (hypot(...normal) || 1)
  const nx = a * inv,
    ny = b * inv,
    nz = c * inv
  const m = 1 / (hypot(nx, nz) || 1),
    sx = nz * m,
    sz = -nx * m
  const ux = sz * ny,
    uy = sx * nz - sz * nx,
    uz = -sx * ny
  function pos(t, span, h) {
    return [
      x + r * (span * (sx * cos(t) + ux * sin(t)) + h * nx),
      y + r * (span * uy * sin(t) + h * ny),
      z + r * (span * (sz * cos(t) + uz * sin(t)) + h * nz),
    ]
  }
  const high = petals < 8 ? 0.521 : 0.216
  for (let i = 0; i < petals; i++) {
    let t = (i * tau) / petals
    const lo = (pi * 1.427) / petals
    const edge = high + 0.137 * sin(i * 3.46)
    const color = i % 3 === 0 ? 0xe2d6cb : 0xfffff9
    const mat = fixed ? M.paper : P.petal
    if (B.macro) {
      const f = petals > 8 ? 0.497 : 0.672
      patch(
        B,
        5,
        8,
        (u, v) => {
          const twist = sin(i * 7.418) * 0.041
          const bend = (u - 0.5) * 2
          const phi = t + bend * lo * 0.981 + v * twist
          const tip = pow(abs(bend), 2) * f
          const step = 0.067 + (0.94 - 0.35 * tip) * v
          const radius = step * (0.944 + 0.099 * sin(i * 1.833)) * (1 - 0.106 * tip)
          const height =
            -0.096 +
            edge * v * v +
            0.071 * sin(pi * v) +
            0.184 * bend * bend * (0.61 + 0.39 * v) +
            0.019 * sin(bend * 12 + v * 3) * v
          const slope = bend * 0.549
          const inv = 0.19 + 0.691 * edge * v
          const q = pos(phi, radius, height)
          const dx = sx * cos(phi) + ux * sin(phi),
            dy = uy * sin(phi),
            dz = sz * cos(phi) + uz * sin(phi)
          const a = nx - dx * inv + slope * (sx * sin(phi) - ux * cos(phi))
          const b = ny - dy * inv - slope * uy * cos(phi)
          const c = nz - dz * inv + slope * (sz * sin(phi) - uz * cos(phi))
          return [q, [a, b, c], u, v]
        },
        color,
        mat,
      )
      continue
    }
    let a = pos(t - lo, 0.082, -0.079),
      b = pos(t + lo, 0.082, -0.079)
    let c = pos(t + lo, 0.632, 0.074),
      d = pos(t - lo, 0.632, 0.074)
    B.quad(a, b, c, d, tint(color, 0.846), mat)
    B.soften(normal, normal, normal, normal)
    B.quad(d, c, pos(t + lo * 0.48, 1, edge), pos(t - lo * 0.47, 1, edge), color, mat)
    B.soften(normal, normal, normal, normal)
  }
  let at = pos(0, 0, 0.139)
  jewel(B, ...at, r * 0.304, r * 0.277, petals > 8 ? 0xf3ab36 : 0xd89a31, M.fruit, 6, 3)
  if (B.macro) {
    // Pollen follows two counter-rotating spirals at the centre.
    for (let i = 0; i < 46; i++) {
      const dr = sqrt((i + 0.37) / 46) * 0.278
      const p = pos(i * 2.39996, dr, 0.143 + sqrt(0.105 - dr * dr))
      const end = [p[0] + r * 0.046 * nx, p[1] + r * 0.046 * ny, p[2] + r * 0.046 * nz]
      B.beam(p, end, r * 0.044, i % 3 ? 0xffd853 : 0x805319, M.fruit)
    }
  }
}
function cuttings(B, kind) {
  const foot = planter(B, kind)
  const count = kind === 0 ? 9 : kind === 2 ? 5 : 7
  for (let i = 0; i < count; i++) {
    const t = i * 2.4 + kind * 0.51
    const sim = sin(t),
      co = cos(t)
    const inner = i % 3 === 0
    const spread = inner ? 0.036 : 0.087 + 0.022 * hash(kind, i, 25)
    const height = (kind === 0 ? 0.137 : 0.238) + (inner ? 0.08 : 0) + 0.059 * hash(i, kind, 8)
    const x = sim * spread,
      z = co * spread
    let from = [0.017 * sim, foot - 0.014, 0.017 * co],
      to = [x, foot + height, z]
    B.beam(from, to, 0.006, leaf, P.green)
    leafBlade(
      B,
      x * 0.57,
      foot + height * 0.456,
      z * 0.57,
      t - 0.311,
      0.105,
      0.026,
      0.046,
      0.009,
      i % 3 ? sage : leaf,
    )
    leafBlade(
      B,
      x * 0.478,
      foot + height * 0.384,
      z * 0.478,
      t + 1.336,
      0.073,
      0.019,
      0.081,
      0.031,
      leaf,
      2,
    )
    const r = kind === 2 ? 0.057 : kind === 3 ? 0.049 : 0.041
    bloom(
      B,
      ...to,
      [sim, 0.423 + (inner ? 0.97 : 0), co],
      r,
      kind === 0 ? 10 : kind === 2 ? 7 : 8,
      i % 4 === 0 && kind !== 0,
    )
  }
}
function aloe(B) {
  const base = planter(B, 1)
  for (let j = 0; j < 22; j++) {
    let t = 2.4 * j,
      jump = j / 21
    const len = 0.098 + 0.087 * jump
    const rise = 0.281 - 0.339 * jump + 0.029 * sin(53 * t)
    leafBlade(
      B,
      0.006 * sin(t),
      base - 0.023,
      0.006 * cos(t),
      t,
      len,
      0.032,
      rise,
      0.053 + 0.021 * cos(8 * t),
      tint(sage, 0.75 + 0.35 * hash(j, 16, 73)),
      4,
    )
  }
}
function bay(B) {
  let foot = planter(B, 0)
  B.beam([0, foot - 0.058, 0], [0.016, 0.477, 0.011], 0.018, oak, P.grain)
  for (let i = 0; i < 13; i++) {
    let t = 2.4 * i,
      dx = sin(t),
      dz = cos(t),
      x = 0.076 * dx,
      y = foot + 0.084 + 0.019 * i,
      z = 0.076 * dz
    B.beam([0.006, y - 0.069, 0.005], [x, y, z], 0.008, leaf, P.green)
    for (let s of both)
      leafBlade(
        B,
        x * 0.7,
        y - 0.013,
        z * 0.7,
        t + s * 0.726,
        0.083,
        0.039,
        0.021 + 0.048 * hash(i, s, 22),
        0.023,
        tint(leaf, 0.836 + 0.431 * hash(i, s, 52)),
        3,
      )
    if (i % 3 === 1) jewel(B, x * 1.21, y - 0.027, z * 1.21, 0.027, 0.033, 0xe78827, M.fruit, 8, 5)
  }
}
function palm(B) {
  const h = planter(B, 2)
  for (let i = 0; i < 8; i++) {
    let a = i * 2.4,
      x = sin(a),
      z = cos(a)
    const rise = 0.327 - 0.031 * i
    B.beam([0, h - 0.041, 0], [0.141 * x, h + rise, 0.141 * z], 0.005, leaf, P.green)
    for (let j = 2; j < 8; j++)
      for (let s of both) {
        const u = j / 7
        leafBlade(
          B,
          x * 0.141 * u,
          h - 0.041 + u * (rise + 0.041),
          z * 0.141 * u,
          a + s * (1.29 - 0.25 * u),
          0.099 - 0.047 * u,
          0.012,
          -0.023,
          0.011,
          s === 1 ? leaf : sage,
          2,
        )
      }
  }
}
export const foliage = {
  aloe,
  bouquet: (B) => cuttings(B, 3),
  poppies: (B) => cuttings(B, 2),
  daisies: (B) => cuttings(B, 0),
  bay,
  palm,
}
