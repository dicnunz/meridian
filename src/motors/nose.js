import {
  sin,
  cos,
  PI,
  tau,
  abs,
  max,
  mix,
  sides,
  white,
  rubber,
  trim,
  metal,
  carbon,
  polished,
  lens,
  plus,
  seq,
  unit,
  cross,
  sub,
  shift,
} from './form.js'
import { pierce, valance } from './pierce.js'

// A polished slash and its return are repeated on the hub centres.
export function hallmark(B, e, z, y, r = 0.051, n = 32) {
  const turn = (profile, col, id) => {
    const first = B.positions.length / 3,
      tip = profile.at(-1)
    const cap = tip[0] === 0
    if (cap) profile = profile.slice(0, -1)
    B.patch(
      n,
      profile.map((_, i) => i),
      (t, i) => {
        const [a, h] = profile[i]
        return [cos(t * tau) * a * r, y + sin(t * tau) * a * r, z + e * h]
      },
      col,
      id,
      true,
    )
    if (cap) B.pole(first + (profile.length - 1) * (n + 1), n, [0, y, z + e * tip[1]], col, id)
  }
  turn(
    [
      [0.961, -0.067],
      [0.961, -0.006],
    ],
    0x222428,
    60,
  )
  turn(
    [
      [1, -0.012],
      [1, -0.004],
      [0.97, 0.001],
      [0.872, 0.002],
      [0.811, 0],
      [0.8, -0.003],
    ],
    0xc8c4bd,
    metal,
  )
  turn(
    [
      [0.822, -0.002],
      [0.537, 0.001],
      [0, 0.002],
    ],
    0x20262b,
    60,
  )
  for (const s of sides) {
    const mark = (u, v) => {
      const x = 0.723 * u + 0.017
      return [r * x * s, y + r * (0.486 - 0.819 * u - 0.225 * v), z + e * 0.0045]
    }
    B.patch(5, 1, mark, 0xded5c3, metal)
    B.rod(mark(0, 0), mark(1, 0), 0.0016, white, metal, 6)
  }
}
export function plate(d, e, y, z, span = 0.468) {
  const { B, fine, high } = d
  const ht = high ? 0.151 : 0.124
  // Plate UVs read forward from both sides. The carrier covers the
  // concave face of the pressing behind it so the corners have support.
  const bl = (u, v, h) => [(u - 0.5) * span * e, y + (v - 0.5) * ht, z + h * e]
  if (fine) {
    B.bar(0, y, z - e * 0.024, span + 0.022, ht + 0.018, 0.048, 0x151719)
    B.bar(0, y, z - e * 0.003, span + 0.009, ht + 0.008, 0.006, 0x494c4c, polished)
    for (const x of [0.062, 0.938]) {
      const p = bl(x, 0.854, 0.003)
      B.oval(...p, 0.006, 0.006, 0.0036, 0x707273, metal, 7, 4)
    }
  }
  B.patch(1, 1, (u, v) => bl(u, v, 0.0011), white, 56)
}
function matrix(d, bowl) {
  const { B, variant, fine, near, sport, lux, high, gt } = d
  const { ring, inset, pt } = bowl
  ring(
    fine
      ? [
          [1, 1, 0],
          [0.998, 0.994, 0.004],
          [0.988, 0.971, 0.007],
          [0.977, 0.945, 0.003],
          [0.97, 0.93, -0.013],
        ]
      : [
          [1, 1, 0],
          [0.97, 0.93, 0.005],
        ],
    high ? rubber : 0x767579,
    high ? 0 : sport ? polished : metal,
  )
  ring(
    [
      [0.97, 0.93, -0.013],
      [0.953, 0.91, -0.022],
      [0.918, 0.884, -0.079],
    ],
    0x15171b,
    60,
  )
  inset(0.925, 0.893, -0.079, 0x21252a, 125, near ? 29 : fine ? 17 : 9)
  if (!fine) return
  ring(
    [
      [0.994, 0.985, 0.008],
      [0.993, 0.976, 0.01],
      [0.986, 0.957, 0.009],
    ],
    0xa9a8a4,
    metal,
  )
  const vertical = variant === 7 || lux || variant === 0
  const num = variant === 7 ? 12 : variant === 0 ? 17 : lux ? 24 : gt ? 8 : high ? 3 : 6
  const stroke = vertical
    ? variant === 7
      ? 0.023
      : variant === 0
        ? 0.014
        : 0.009
    : high
      ? 0.09
      : gt
        ? 0.031
        : 0.048
  const line = (k, u, t, h) =>
    vertical ? pt(k + t * stroke, u, -0.041 + h) : pt(u, k + t * stroke, -0.044 + h)
  for (let j = 0; j < num; j++) {
    const k = mix(-0.787, 0.791, (j + 0.5) / num)
    const end = vertical ? 0.88 : 0.941
    const N = vertical ? 9 : near ? 22 : 14
    const profile = [
      [-1.08, -0.028],
      [-1, 0.002],
      [-0.66, 0.005],
      [0.586, 0.004],
      [1, 0.001],
      [1.01, -0.026],
    ]
    B.patch(
      seq(N, -end, end),
      profile.map((_, i) => i),
      (u, i) => line(k, u, ...profile[i]),
      trim,
      60,
    )
    B.patch(
      seq(N, -end, end),
      1,
      (u, t) => line(k, u, 0.071 + 0.64 * t, 0.006),
      high ? 0x3f4545 : 0x969491,
      sport ? polished : metal,
    )
  }
}
function vents(d, pocket, s) {
  const { B, high, sport, variant, fine } = d
  const { inset, pt, ring } = pocket
  ring(
    [
      [1, 1, 0],
      [0.981, 0.966, 0.001],
      [0.915, 0.921, -0.016],
      [0.905, 0.888, -0.075],
    ],
    0x191d21,
    sport ? carbon : 60,
  )
  inset(0.908, 0.895, -0.074, 0x222225, 125)
  if (!fine) return
  ring(
    [
      [0.968, 0.941, -0.003],
      [0.938, 0.928, -0.013],
    ],
    0x434445,
    polished,
  )
  for (const h of [-0.48, -0.08, 0.32]) {
    B.patch(
      10,
      [0, 0.29, 0.83, 1],
      (u, v) => pt(0.913 * (u * 2 - 1), h + 0.156 * v, -0.051 + 0.027 * sin(PI * v)),
      0x34383b,
      60,
    )
  }
  if (!high) {
    // A blade feeding the outer edge of the front wheel duct.
    const vane = (v, j) => pt(0.455 - 0.211 * v + 0.25 * j, v, -0.052 + 0.079 * j)
    B.patch(seq(12, -0.947, 0.947), [0, 0.22, 0.75, 1], vane, 0x27282b, carbon)
    B.patch(
      seq(12, -0.947, 0.947),
      1,
      (v, u) => pt(0.705 - 0.211 * v - u * 0.071, v, 0.026 - u * 0.002),
      0x727477,
      polished,
    )
  } else {
    const r = variant === 4 ? 0.042 : 0.054
    projector(d, pocket, 0, 0.053, r, s)
    const p = pt(0, 0.053, -0.012)
    B.oval(...p, r * 0.952, r * 0.94, 0.013, 0x758387, 59, 18, 8)
    B.patch(
      19,
      2,
      (t, j) => {
        const u = t * tau
        return plus(p, (1 + 0.13 * j) * r * cos(u), (1 + 0.13 * j) * r * sin(u), 0.006 - 0.031 * j)
      },
      0x666767,
      polished,
      true,
    )
  }
}
// A silvered reflector, focus lens and black iris behind a clear cover.
function projector(d, pocket, u, v, r, s) {
  const { B, near } = d
  const { pt } = pocket
  const c = pt(u, v, -0.039)
  const x = unit(sub(pt(u + 0.026, v, -0.039), pt(u - 0.026, v, -0.039)))
  const axis = unit(cross(x, [0, s, 0]))
  const y = unit(cross(axis, x)).map((v) => v * s)
  const profile = (radii, col, id, n = near ? 24 : 14) => {
    B.patch(
      n,
      radii.map((_, i) => i),
      (t, i) => {
        const [a, h] = radii[i]
        const p = shift(shift(shift(c, x, r * cos(t * tau) * a), y, r * sin(t * tau) * a), axis, h * r)
        return p
      },
      col,
      id,
      true,
    )
  }
  profile(
    [
      [1.2, -0.829],
      [1.2, -0.175],
      [1.11, 0.119],
      [0.888, 0.148],
      [0.741, -0.184],
      [0.204, -0.854],
    ],
    0x838a91,
    metal,
  )
  profile(
    [
      [0.948, 0.083],
      [0.88, 0.211],
      [0.789, 0.216],
      [0.737, -0.011],
    ],
    rubber,
    60,
  )
  profile(
    [
      [0.79, 0.041],
      [0.712, 0.353],
      [0.557, 0.504],
      [0.238, 0.622],
      [0.001, 0.667],
    ],
    0x52768a,
    129,
  )
  if (near) {
    profile(
      [
        [1.051, 0.133],
        [1.043, 0.192],
        [1.017, 0.193],
      ],
      0xcad5de,
      polished,
    )
    profile(
      [
        [0.225, 0.647],
        [0.001, 0.694],
      ],
      0xe4e9ef,
      54,
      14,
    )
  }
}
function jewel(d, pocket, s) {
  const { pt, ring, inset } = pocket
  const { B, G, gt, sport, high, lux, fine, near, variant } = d
  ring(
    fine
      ? [
          [1, 1, 0],
          [0.989, 0.971, 0.002],
          [0.963, 0.94, -0.001],
          [0.947, 0.884, -0.011],
          [0.907, 0.837, -0.069],
        ]
      : [
          [1, 1, 0],
          [0.915, 0.857, -0.022],
        ],
    0x191e23,
    60,
  )
  inset(0.911, 0.846, -0.071, 0x151a1d, 60)
  if (fine) {
    ring(
      [
        [0.968, 0.954, 0.0008],
        [0.951, 0.938, -0.0015],
      ],
      0x696e73,
      polished,
    )
    if (high) {
      projector(d, pocket, -0.393, 0.072, 0.044, s)
      projector(d, pocket, 0.117, 0.091, 0.045, s)
    } else {
      projector(d, pocket, -0.423, -0.136, 0.0289, s)
      projector(d, pocket, 0.04, -0.082, 0.0259, s)
      if (near || lux) projector(d, pocket, 0.455, -0.081, 0.0229, s)
    }
    // Reflector teeth disappear into the polished corners of the lens.
    for (let i = 0; i < 7; i++) {
      const x = 0.698 + i * 0.03
      B.patch(
        1,
        2,
        (u, v) => pt(x + 0.022 * u, -0.58 + v * 1.015, -0.023 + u * 0.004),
        0xc6b394,
        i % 2 ? 57 : polished,
      )
    }
  }
  const H = fine ? 17 : 6
  const eyebrow = (u, v) => {
    const k = 2 * u - 1
    const a = 0.864 * k,
      b = (high ? 0.61 : 0.633) - 0.084 * k * k + 0.041 * k
    return pt(a, b + v * (fine ? 0.121 : 0.249), fine ? -0.013 : -0.006)
  }
  B.patch(H, 1, eyebrow, 0xb2c7d2, 126)
  if (high || sport) {
    B.patch(
      fine ? 12 : 4,
      1,
      (u, v) => pt(-0.857 + 0.757 * u, -0.446 - 0.219 * u + 0.086 * v, -0.016),
      0x9db4c7,
      126,
    )
    B.patch(fine ? 7 : 2, 1, (u, v) => pt(-0.857 + 0.054 * v, 0.429 - 0.872 * u, -0.015), 0x9cb0bc, 126)
  }
  if (fine) {
    inset(0.969, 0.947, 0.0012, 0x8599a2, lens, 21, 0.014, G)
  } else {
    for (const u of [-0.47, 0.115])
      B.oval(...pt(u, -0.062, -0.008), 0.039, 0.033, 0.015, 0x8196a2, 129, 6, 4)
  }
}
// Common folded reflector in three distinct casings. The upright on the
// Osprey has a dark bezel and single large projector. The Linnet has a
// small elliptical optic with separate side repeaters.
function circle(d, pocket, s) {
  const { pt, inset, ring } = pocket
  const { B, G, fine, hatch } = d
  ring(
    [
      [1, 1, 0],
      [0.984, 0.975, 0.006],
      [0.908, 0.889, 0.003],
      [0.817, 0.797, -0.052],
    ],
    hatch ? 0x777a7c : 0x242628,
    hatch ? metal : 60,
  )
  inset(0.824, 0.817, -0.052, 0x191a1b, 60, fine ? 12 : 5)
  if (fine) {
    projector(d, pocket, -0.048, 0.019, hatch ? 0.053 : 0.071, s)
    ring(
      [
        [0.917, 0.899, -0.001],
        [0.89, 0.867, -0.013],
        [0.823, 0.807, -0.029],
      ],
      0x939b99,
      polished,
    )
    inset(0.941, 0.911, 0.004, 0x9fb5c6, lens, 15, 0.039, G)
  }
  const circle = (u, v) => {
    const a = tau * u
    const r = 0.765 + 0.087 * v
    return pt(cos(a) * r, sin(a) * r, -0.006 + 0.002 * sin(v * PI))
  }
  B.patch(fine ? 36 : 12, fine ? 3 : 1, circle, 0xa7b4b4, 126, true)
  B.patch(
    7,
    1,
    (u, v) => pt((0.819 + 0.089 * v) * cos(u - 0.65), (0.819 + 0.082 * v) * sin(u - 0.65), -0.005),
    0xb68b62,
    57,
  )
}
function narrowVent(d, bowl) {
  const { B, fine, hatch } = d
  const { pt, ring, inset } = bowl
  ring(
    [
      [1, 1, 0],
      [0.985, 0.952, 0.004],
      [0.951, 0.809, -0.044],
    ],
    trim,
    60,
  )
  inset(0.961, 0.83, -0.044, 0x151819, 125, 11)
  if (fine)
    for (let t of [-0.53, -0.138, 0.261, 0.654]) {
      B.patch(
        17,
        2,
        (u, v) => pt((u * 2 - 1) * 0.912, t + 0.097 * v, -0.023 + 0.017 * sin(v * PI)),
        hatch ? 0x3f4346 : trim,
        60,
      )
    }
}
// Retain a different pattern of openings above and below the crash rail
// on each platform, right down to the smaller grille on the electric car.
function familyFace(d) {
  const { B, variant, fine, face, fascia, heights, rails, high, hatch } = d
  const estate = variant === 2,
    saloon = variant === 0,
    fast = variant === 7
  const centre = rails.filter((q) => abs(q) < 0.447001)
  const side = rails.filter((q) => q > 0.446999)
  const lower = heights.filter((v) => v <= 0.539001),
    upper = heights.filter((v) => v >= 0.538999)
  const boundary = heights.find((v) => v >= 0.401)
  const shoal = heights.filter((v) => v <= boundary)
  const brow = heights.filter((v) => v >= boundary)
  const band = (x, v, h = 0.001) => fascia(1, x, v, h)
  const throat = (x, y) => {
    if (high) return [x * (0.411 + 0.007 * y), 0.72 + 0.186 * y]
    if (fast) return [x * (0.374 - 0.03 * y), 0.691 + 0.072 * y + 0.059 * x * x]
    if (saloon) return [x * (0.348 + 0.039 * y), 0.715 + 0.126 * y + 0.053 * x * x]
    return [x * (0.399 + 0.013 * y), 0.711 + 0.162 * y + 0.013 * y * (1 - x * x)]
  }
  if (hatch) B.patch(centre, brow, (q, v) => face(1, q, v), white, 50)
  else matrix(d, pierce(d, 1, centre, brow, throat, saloon ? 0.361 : 0.146, fast ? 0.5 : 0.42))
  const snorkel = (x, y) => [
    x * ((fast ? 0.409 : 0.382) - 0.018 * y),
    0.203 + (high ? 0.098 : fast ? 0.164 : 0.119) * y + 0.016 * x * x,
  ]
  narrowVent(d, pierce(d, 1, centre, shoal, snorkel, 0.241, 0.539))
  for (const s of sides) {
    const q = side.map((a) => a * s)
    const lamp = (x, y) => {
      if (hatch) return [s * (0.658 + 0.131 * x + 0.026 * y), 0.717 + 0.173 * y + 0.042 * x]
      if (high) return [s * (0.673 + 0.168 * x), 0.715 + 0.161 * y]
      if (fast) return [s * (0.673 + 0.203 * x + 0.014 * y), 0.765 + 0.069 * y + 0.062 * x]
      if (estate) return [s * (0.653 + 0.187 * x + 0.019 * y), 0.759 + 0.112 * y + 0.028 * x]
      return [s * (0.651 + 0.178 * x + 0.015 * y), 0.768 + 0.107 * y + 0.039 * x + 0.034 * x * y]
    }
    if (high || hatch) {
      circle(d, pierce(d, 1, q, brow, lamp, hatch ? 0.809 : 0.193, hatch ? 0.847 : 0.267), s)
    } else {
      jewel(d, pierce(d, 1, q, upper, lamp, estate ? 0.179 : 0.243, estate ? 0.372 : 0.603), s)
    }
    const slot = (x, y) => {
      if (hatch) return [s * (0.645 + 0.107 * x - 0.031 * y), 0.25 + 0.032 * y - 0.01 * x]
      if (high) return [s * (0.648 + 0.152 * x), 0.266 + 0.097 * y + 0.006 * x]
      if (estate) return [s * (0.658 + 0.108 * x + 0.022 * y), 0.235 + 0.089 * y + 0.034 * x]
      if (saloon) return [s * (0.674 + 0.119 * x + 0.043 * y), 0.304 + 0.142 * y - 0.016 * x]
      return [s * (0.705 + (0.129 - 0.021 * y) * x + 0.041 * y), 0.311 + 0.203 * y + 0.037 * x]
    }
    const chamber = pierce(
      d,
      1,
      q,
      hatch || high ? shoal : lower,
      slot,
      hatch ? 0.28 : 0.363,
      hatch ? 0.892 : 0.419,
    )
    if (high || fast) vents(d, chamber, s)
    else {
      const { ring, pt, inset } = chamber
      ring(
        [
          [1, 1, 0],
          [0.966, 0.927, 0.002],
          [0.864, 0.899, -0.037],
        ],
        trim,
        60,
      )
      inset(0.874, 0.901, -0.036, 0x202226, 125, 7)
      const led = (x, v) => pt((2 * x - 1) * 0.836, 0.014 + (hatch ? 0.369 : 0.171) * v, -0.005)
      B.patch(fine ? 11 : 4, 1, led, 0x9ba3a7, 126)
      if (fine) {
        const shelf = (x, v) => pt(0.891 * (2 * x - 1), -0.662 + 0.155 * v, 0.005 * sin(PI * v) - 0.002)
        B.patch(12, 3, shelf, 0x65676b, polished)
        if (!hatch) B.oval(...pt(-0.551, -0.116, -0.013), 0.023, 0.024, 0.016, 0x919293, metal, 10, 6)
      }
    }
    if (fine) {
      const radius = high ? 0.445 : estate ? 0.592 : fast ? 0.531 : 0.513
      const line = seq(26).map((u) =>
        band(s * (0.049 + 0.773 * u), radius - 0.094 * u + 0.038 * u ** 4, 0.003),
      )
      if (!hatch && !fast)
        for (let i = 0; i < line.length; i++) {
          if (i) B.rod(line[i - 1], line[i], high ? 0.007 : 0.0031, rubber, 0, 5)
        }
    }
  }
  const y = hatch ? 0.716 : fast ? 0.698 : high ? 0.743 : 0.719
  if (fine) {
    const badge = band(0, y, hatch ? 0.019 : fast ? 0.007 : -0.006)
    hallmark(B, 1, badge[2], badge[1], high ? 0.057 : hatch ? 0.048 : 0.043)
    if (hatch) {
      const bow = (u, t) =>
        band((u * 2 - 1) * 0.497, 0.802 + 0.036 * t - 0.074 * u * (1 - u), 0.006 + 0.003 * sin(PI * t))
      B.patch(36, 3, bow, 0x363c42, 60)
      B.patch(32, 1, (u, v) => plus(bow(u, 0.61 + v * 0.224), 0, 0, 0.002), 0xb8c6ce, 126)
    }
  }
  const registration = band(0, high ? 0.433 : 0.411)
  plate(d, 1, registration[1], registration[2] + 0.015)
  valance(d, 1)
}
export function nosePanel(d) {
  if (!d.gt && !d.utility && !d.lux) return familyFace(d)
  const { B, G, gt, high, sport, lux, variant, fine, face, heights, rails, fascia } = d
  const center = rails.filter((x) => abs(x) < 0.447001)
  const out = rails.filter((x) => x > 0.446999)
  const lower = heights.filter((t) => t <= 0.539001),
    upper = heights.filter((t) => t >= 0.538999)
  const mouth = (x, y) => {
    if (high) return [x * (0.404 + 0.004 * y), 0.568 + y * 0.356]
    if (lux) return [x * (0.387 - 0.017 * y), 0.579 + y * 0.314 + 0.018 * (1 - x * x)]
    const range = sport ? 0.389 : 0.398
    const cut = sport ? 0.027 : 0.013
    const border = range - 0.027 * y + cut * (1 - abs(y - 0.122))
    const roof = sport ? 0.024 : 0.028
    return [x * border, 0.453 + y * (sport ? 0.283 : 0.302) + roof * (1 - x * x)]
  }
  matrix(d, pierce(d, 1, center, heights, mouth, high ? 0.127 : 0.206, high ? 0.181 : 0.358))
  for (const s of sides) {
    const channel = (x, y) => {
      if (high) return [s * (0.636 + 0.129 * x - 0.011 * y), 0.324 + 0.169 * y + 0.018 * x]
      const wide = sport ? 0.163 : 0.133
      return [s * (0.646 + (wide - 0.039 * y) * x - 0.014 * y), 0.334 + 0.21 * y + 0.023 * x]
    }
    const eye = (x, y) => {
      if (high) return [s * (0.635 + 0.177 * x), 0.769 + 0.154 * y + 0.014 * x]
      if (variant === 7) return [s * (0.685 + 0.202 * x + 0.016 * y), 0.791 + 0.087 * y + 0.047 * x]
      return [s * (0.667 + 0.196 * x + 0.022 * y), 0.788 + 0.096 * y + 0.047 * x - 0.012 * x * x]
    }
    const q = out.map((v) => v * s)
    vents(d, pierce(d, 1, q, lower, channel, 0.271, 0.248), s)
    jewel(d, pierce(d, 1, q, upper, eye, 0.216, high ? 0.286 : 0.673), s)
  }
  valance(d, 1)
  const badge = fascia(1, 0, high ? 0.651 : sport ? 0.627 : 0.618)
  const trimZ = fascia(1, 0, 0.77)[2]
  if (fine) hallmark(B, 1, badge[2] - 0.024, badge[1], high ? 0.067 : 0.045)
  const rest = fascia(1, 0, high ? 0.272 : sport ? 0.333 : 0.339)
  plate(d, 1, rest[1], max(rest[2], trimZ - 0.014) + (gt ? -0.002 : high ? 0.018 : 0.011))
}
