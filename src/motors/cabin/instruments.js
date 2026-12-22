import {
  abs,
  PI,
  seq,
  mix,
  anchor,
  local,
  welt,
  stitch,
  edge,
  face,
  pad,
  disk,
  ring,
  rubber,
  black,
  sill,
  seal,
  gunmetal,
  nickel,
  aluminium,
  leather,
  twill,
  bakelite,
  chrome,
  anodized,
  pilot,
  cotton,
  speed,
  dial,
  glass,
  knurl,
  matte,
  needle,
} from './trim.js'

export const rpmRange = (v) => [7500, 6000, 7000, 8000, 7000, 8500, 7500, 8000][v]
export const kmRange = (v) => [240, 200, 240, 220, 220, 260, 240, 260][v]
export const arc = (val) => PI * (1.249 - val * 1.498)
const pitch = -0.346
const details = [
  // centre spacing, radius to the printed dial, rotation, y, axial seat
  [102, 55, 0, -301, -691],
  [117, 61, -0.045, -309, -703],
  [111, 58, 0.036, -304, -696],
  [96, 50, -0.014, -292, -692],
  [115, 60, 0.014, -311, -701],
  [106, 59, 0.067, -303, -688],
  [113, 58, 0, -308, -691],
  [108, 59, -0.035, -296, -697],
]

export function gaugeData(v) {
  const [offset, r, toe, y, z] = details[v]
  const base = anchor(0, y, z, pitch)
  const dialFace = (s) => local(base, s * offset, 0, 0, 0, -s * toe)
  return { offset, r, y, z, toe, pitch, base, dialFace }
}
// Turned bezels with a recessed printed dial, a physical arbor and
// a fine lip catching the reflection of the windscreen on the glass.
function meter(B, profile, p, r, side) {
  const { manual, gt, lux, utility } = profile
  const trim = lux ? 0xb99a66 : gt ? 0x8a8582 : aluminium
  const lip = utility ? 10 : gt ? 8 : 7
  const n = gt || manual ? 68 : 48
  ring(
    B,
    p,
    r,
    [
      [1, -28],
      [lip, -21],
      [lip + 1, -16],
      [lip + 1, 11],
      [lip, 14],
      [lip - 2, 15],
      [0, 15],
      [0, 12],
    ],
    seal,
    leather,
    n,
  )
  ring(
    B,
    p,
    r,
    [
      [lip, 9],
      [lip + 0.127, 12],
      [lip - 0.71, 14],
      [lip - 1.71, 15],
      [3.2, 15],
      [2.4, 14.5],
      [1.9, 13],
      [1.9, 9],
    ],
    trim,
    chrome,
    n,
  )
  ring(
    B,
    p,
    r,
    [
      [2.1, 13],
      [1.2, 13.5],
      [0.1, 13.5],
      [-0.25, 13],
      [0, 3.1],
    ],
    gunmetal,
    anodized,
    n,
  )
  ring(
    B,
    p,
    r,
    [
      [-0.14, 0.5],
      [-0.14, 5.2],
      [-0.49, 5.5],
      [-0.7, 5.5],
    ],
    black,
    bakelite,
    n,
  )
  if (utility || lux || gt)
    ring(
      B,
      p,
      r,
      [
        [lip + 0.137, -0.7],
        [lip + 0.43, 0],
        [lip + 0.43, 9.6],
        [lip + 0.137, 10],
      ],
      utility ? 0x3b3934 : gunmetal,
      knurl,
      n,
    )
  face(B, p, r * 2, r * 2, r, profile.ink, dial, n / 4, [side < 0 ? 0 : 0.5, 0.5, 0.5, 0.5])
  // A clear, open dome with subtle refraction is handled in the dial shader.
  const stamp = gt || lux ? nickel : gunmetal
  ring(
    B,
    p,
    r,
    [
      [3.2, 14.99],
      [3.5, 15.48],
      [4.05, 15.48],
      [4.38, 15],
    ],
    stamp,
    anodized,
    n,
  )
  disk(B, local(p, 0, 0, 3), 9.12, 2.2, black, bakelite, 26)
  disk(B, local(p, 0, 0, 4), 8.34, 1.2, trim, chrome, 26)
  disk(B, local(p, 0, 0, 6), 6.86, 2.6, seal, matte, 24)
}
function visor(B, spec, g, v, half) {
  const { utility, gt, manual, lux } = spec
  const crown = utility ? 10 : gt ? 22 : manual ? 15 : 9
  // The stitched brow is a continuous skinned return, with a softer
  // highlight travelling along the turn and a dark velvet underside.
  const brow = (a, d, yoff = 0) => {
    const x = a * half
    const height =
      96 +
      crown * Math.exp(-((Math.abs(x) - g.offset) ** 2) / 5772) * (gt ? 1 : 0.53) -
      6 * abs(a) ** 2 -
      62 * abs(a) ** (utility ? 16 : 7)
    const z = 56 - 23 * a * a - d * 246
    return v(x, mix(height, -9 + 19 * (1 - a * a), d * d * (3 - 2 * d)) + yoff, z)
  }
  const curve = [
    [-0.004, -21],
    [-0.021, -19],
    [-0.027, -14],
    [-0.026, -10],
    [-0.019, -5],
    [-0.008, -2],
    [0.012, 0],
    [0.047, 1],
    [0.114, 1.45],
    [0.219, 1.8],
    [0.377, 1.55],
    [0.537, 1],
    [0.68, 0.75],
    [0.81, 0.32],
    [0.92, 0.18],
    [1, 0],
  ]
  const u = seq(76, -1, 1)
  B.patch(u, curve, (a, [d, h]) => brow(a, d, h), spec.skin, leather)
  B.patch(
    u,
    [
      [-0.004, -21],
      [0.032, -22],
      [0.084, -22],
      [0.15, -24],
      [0.31, -25],
    ],
    (a, [d, h]) => brow(a, d, h),
    seal,
    matte,
  )
  for (const s of [-1, 1]) {
    B.patch(seq(12, 0, 1), [0, 1], (d, j) => brow(s, d, j ? -119 : 0), spec.skin, leather)
  }
  const line = (d, h) => u.map((a) => brow(a, d, h))
  welt(B, line(0.057, 1.44), 0.694, black)
  stitch(B, line(0.057, 1.87), 0.596, spec.thread, cotton, 4.69)
  if (gt || lux) stitch(B, line(0.075, 2.042), 0.588, spec.thread, cotton, 4.69)
}
// A separate two-dimensional glass insert between the instruments is
// readable through the top half of the wheel during a turn.
export function binnacle(B, spec) {
  const g = gaugeData(spec.id)
  const p = g.base
  const { utility, manual, lux, small } = spec
  const half = g.offset + g.r + (utility ? 32 : 28)
  const r = utility ? 26 : manual ? 52 : small ? 45 : 33
  const wide = g.offset - g.r - 10
  pad(B, local(p, 0, -9, -19), 2 * half, 202, 124, r, 5, spec.skin, leather, 10, true)
  edge(
    B,
    p,
    2 * half - 6,
    190,
    r - 1,
    [
      [0, -38],
      [0, -14],
      [3, -9],
      [13, -9],
      [16, -12],
      [17, -18],
    ],
    black,
    bakelite,
    8,
  )
  if (!spec.gt)
    edge(
      B,
      p,
      2 * half - 6,
      190,
      r - 1,
      [
        [4, -10],
        [4, -8.64],
        [8, -8.64],
        [9, -9],
      ],
      lux ? nickel : gunmetal,
      anodized,
      8,
    )
  pad(B, local(p, 0, 0, -13), half * 2 - 31, 160, 21, r - 15, 3, seal, spec.gt ? twill : matte, 8)
  for (const s of [-1, 1]) meter(B, spec, g.dialFace(s), g.r, s)
  const flag = local(p, 0, 0, -2)
  pad(B, flag, wide * 2, 113, 17, 11, 3, gunmetal, anodized)
  pad(B, local(flag, 0, 0, 0.81), wide * 2 - 3.4, 109.6, 3.6, 9, 1, black, bakelite)
  face(B, local(flag, 0, 0, 1.12), wide * 2 - 6.5, 104, 7, spec.ink, speed, 7)
  visor(B, spec, g, p, half)
  // Bolted steering column and shrouded indicator and washer stalks.
  pad(B, local(p, 0, -93, 86), 147, 78, 212, 30, 7, sill, leather)
  for (const s of [-1, 1]) {
    const root = [72 * s, -365, -565]
    const tip = [213 * s, -341, -541]
    B.rod(root, tip, 8.5, rubber, matte, 12, 6.1)
    const lever = anchor(206 * s, -342, -543, -0.23, s * 1.407, s * 0.069)
    disk(B, lever, 14, 63, sill, leather, 21)
    for (const j of [-42, -28, -12]) disk(B, local(lever, 0, 0, j), 14.6, 6, gunmetal, knurl, 21)
    disk(B, local(lever, 0, 0, 1.84), 11.8, 3.1, seal, matte)
  }
  return g
}
export function pointer(B, r, spec) {
  const tip = (r - 2.86) * 0.931
  const col = spec.lux ? 0x342119 : spec.utility ? 0xfeaa4d : spec.id === 7 ? 0x83e7ff : 0xf23c24
  const arm = r * 0.334
  const outline = [
    [-arm, -2.3, 0],
    [-9, -3.1, 0],
    [tip, -0.81, 0],
    [tip, 0.81, 0],
    [-9, 3.1, 0],
    [-arm, 2.3, 0],
  ]
  const rim = outline.concat([outline[0]])
  B.patch(rim, [4, 5.6], ([x, y], z) => [x, y, z], 0x581f19, matte)
  B.quad([-arm, -2.3, 5.6], [-9, -3.1, 5.6], [-9, 3.1, 5.6], [-arm, 2.3, 5.6], black)
  B.quad(
    [-9, -3.1, 5.6],
    [tip, -0.81, 5.6],
    [tip, 0.81, 5.6],
    [-9, 3.1, 5.6],
    col,
    spec.lux ? leather : needle,
  )
  B.quad(
    [2, 0, 5.83],
    [tip, 0, 5.83],
    [tip, 0.46, 5.83],
    [2, 0.96, 5.83],
    spec.lux ? 0xb89758 : spec.id === 7 ? 0xc2f9ff : 0xfdeeac,
    spec.lux ? anodized : pilot,
  )
  disk(B, anchor(0, 0, 7.87), 6.75, 2.3, sill, bakelite, 25)
  disk(B, anchor(0, 0, 8.64), 4.62, 1.6, spec.lux ? nickel : gunmetal, anodized, 22)
  disk(B, anchor(0, 0, 8.92), 1.71, 1.65, black, bakelite, 14)
}
