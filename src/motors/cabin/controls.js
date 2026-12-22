import { rimRadius } from '../../grip.js'
import {
  PI,
  tau,
  sin,
  cos,
  abs,
  sign,
  max,
  exp,
  mix,
  seq,
  plus,
  anchor,
  local,
  welt,
  ring,
  pad,
  disk,
  edge,
  gunmetal,
  sill,
  aluminium,
  nickel,
  rubber,
  seal,
  black,
  bone,
  leather,
  matte,
  anodized,
  bakelite,
  chrome,
  cotton,
  twill,
  alcantara,
} from './trim.js'
import { imprint } from './ink.js'
import { button } from './fascia.js'

const radius = rimRadius * 1000
function band(o, a, b, add = 0) {
  const v = abs(sin(a))
  // The side bulges meet the crook of the thumb. The four relieved
  // arcs behind each grip continue through the changes in rim texture.
  const thumb = exp(-(((sin(a) - 0.214) / 0.171) ** 2))
  const rest = exp(-((v / 0.444) ** 2))
  const ripple = sin(a * 47 + cos(a * 3.41))
  const d = 17.52 + 1.489 * rest + 3.35 * thumb + (o.high ? 1.45 : 0)
  const swell = 5.441 * thumb * exp(-3.2 * (cos(b) + 1)) + 0.847 * ripple * max(0, -sin(b)) ** 4
  const k = radius + cos(b) * (d + add + swell)
  const x = k * cos(a)
  let y = k * sin(a)
  if (o.gt) y += 15.7 * max(-1 * sin(a), 0) ** 31
  return [x, y, sin(b) * (d + add + swell) * 1.19]
}
function rim(B, o) {
  const top = o.lux ? o.fillet : o.skin
  for (let i = 0; i < 2; i++) {
    const a = (tau * i) / 2
    const grip = seq(38, a - 0.742, a + 0.742)
    const edge = seq(39, a + 0.742, a + PI - 0.742)
    B.patch(
      26,
      grip,
      (b, a) => band(o, a, tau * b),
      o.gt ? 0x232528 : 0x252628,
      o.gt ? alcantara : leather,
      true,
    )
    B.patch(
      24,
      edge,
      (b, a) => band(o, a, tau * b),
      i === 0 ? top : o.skin,
      i === 0 && o.lux ? o.grain : leather,
      true,
    )
    for (const z of [-0.742, 0.742]) {
      const r = seq(19).map((t) => band(o, a + z, tau * t, 0.227))
      welt(B, r, 0.883, black, matte, 5, true)
      welt(
        B,
        seq(19).map((t) => band(o, a + z - Math.sign(z) * 0.0116, tau * t, 0.34)),
        0.618,
        o.pipe,
        leather,
        4,
        true,
      )
    }
  }
  if (o.gt || o.utility) {
    const a = PI / 2,
      accent = o.utility ? 0x705134 : o.pipe
    B.patch(22, seq(4, a - 0.052, a + 0.052), (b, a) => band(o, a, tau * b, 0.286), accent, leather, true)
    for (let s of [-1, 1])
      welt(
        B,
        seq(23).map((t) => band(o, a + s * 0.052, t * tau, 0.39)),
        0.483,
        o.thread,
        cotton,
        4,
        true,
      )
  }
  // Cross-laced seam. The visible line is raised above the leather,
  // while the second colour slants across it at the same spacing.
  const edge = seq(158).map((t) => band(o, t * tau, 2.662, -0.11))
  welt(B, edge, 1.217, black, matte, 5, true)
  const thread = o.gt ? o.thread : o.lux ? 0xbeab92 : 0x867e77
  for (let i = 0; i < 161; i++) {
    let a = (i / 161) * tau
    let u = band(o, a, 2.556, 0.38),
      v = band(o, a + 0.022, 2.78, 0.41)
    B.rod(u, v, 0.65, thread, cotton, 4)
    if (o.gt || o.lux) B.rod(v, band(o, a + 0.035, 2.556, 0.38), 0.593, o.pipe, cotton, 4)
  }
}
function spoke(B, s, o) {
  const arm = (v, t) => {
    const a = v * tau
    const x = 58 + 121 * t
    const center = mix(-7, o.gt ? 3 : 0, t)
    const w = 21 + 7.6 * t + 10 * exp(-((t / 0.31) ** 2))
    const q = sign(cos(a)) * abs(cos(a)) ** 0.607
    const y = center + w * q
    const z = -9 + sign(sin(a)) * abs(sin(a)) ** 0.65 * (12.8 - 1.9 * t) + 3.83 * t * t
    return [s * x, y, z]
  }
  B.patch(24, 10, arm, seal, leather, true)
  B.patch(
    seq(6, 0.363, 0.616),
    seq(12, 0.116, 0.994),
    (u, t) => plus(arm(u, t), 0, -2.16, 3.21),
    nickel,
    chrome,
  )
  const key = anchor(113 * s, 2, 10, -0.122, 0.073 * s, 0.039 * s)
  pad(B, key, 74, 51, 21, 15, 5.5, gunmetal, anodized, 7, true)
  pad(B, local(key, 0, 0.5, 2.38), 69, 46, 13, 13, 4.31, black, bakelite)
  const run = s < 0 ? ['RES', 'SET', 'LIM', 'BACK'] : ['up', 'down', 'phone', 'MEDIA']
  for (let i = 0; i < 4; i++) {
    const x = (i > 1 ? 1 : -1) * s * 19.53,
      y = (i % 2 ? -1 : 1) * 10.1
    button(B, local(key, x, y, 5.3), 22.6, 18, run[i])
  }
  B.rod(key(0, -16, 4), key(0, 16, 4), 6.09, gunmetal, anodized, 15)
  for (let j = -6; j <= 6; j++) {
    const v = j * 1.752
    B.rod(
      key(0, v - 0.484, 4),
      key(0, v + 0.484, 4),
      6.47,
      j ? aluminium : o.lit,
      j ? anodized : chrome,
      13,
    )
  }
  // Paddle moulded around an independent return spring.
  if (!o.utility && !o.lux) {
    const grip = anchor(129 * s, 31, -49, 0.094, 0.142 * s, -0.172 * s)
    pad(B, grip, 37, 111, 9, 16, 3.45, gunmetal, anodized, 7, true)
    pad(B, local(grip, 0, -5, 2.9), 28, 88, 9, 13, 2.35, rubber, leather, 6)
    imprint(B, local(grip, 0, 33, 3.78), 25, 23, s > 0 ? '+' : '−')
    B.rod(grip(-s * 13, -27, -3), [47 * s, -4, -35], 6, sill, matte, 9)
  }
}
function hornPad(B, o) {
  const h = o.high ? 65 : o.gt ? 58 : 59
  const x = o.high ? 84 : o.gt ? 72 : 77
  const v = (a, r, z) => {
    const k = o.utility ? 0.543 : o.gt ? 0.891 : 0.792
    const u = sin(a),
      t = cos(a)
    const w = sign(t) * abs(t) ** k
    return [w * r * x * (1 + 0.086 * u), sign(u) * abs(u) ** k * r * h - 2, z]
  }
  const surface = (u, j) => v(u * tau, ...j)
  B.patch(
    48,
    [
      [0.841, -52],
      [1, -33],
      [1.012, 0],
      [1, 15],
      [0.986, 18],
      [0.952, 20],
      [0.918, 21],
    ],
    surface,
    seal,
    leather,
    true,
  )
  B.patch(
    48,
    [
      [0.919, 18],
      [0.918, 21],
      [0.917, 22.7],
      [0.913, 23.16],
      [0.891, 23.16],
      [0.886, 22],
      [0.884, 19],
    ],
    surface,
    nickel,
    chrome,
    true,
  )
  const first = B.positions.length / 3
  const sections = [
    [0.884, 17],
    [0.884, 23.7],
    [0.843, 27.2],
    [0.792, 28.6],
    [0.697, 29.624],
    [0.433, 31],
    [0.281, 31.584],
    [0.1, 31.823],
  ]
  B.patch(48, sections, surface, o.skin, leather, true)
  B.pole(first + 49 * (sections.length - 1), 48, [0, -2, 31.828], o.skin, leather)
  const boss = anchor(0, 7, 34)
  disk(B, boss, 24, 6, seal, bakelite, 48)
  ring(
    B,
    boss,
    24,
    [
      [-2, 0.24],
      [-1.34, 1.2],
      [0, 1],
      [0.67, -0.36],
      [0.45, -1],
    ],
    o.lux ? 0xb59557 : aluminium,
    chrome,
    46,
  )
  ring(
    B,
    boss,
    23,
    [
      [-3.6, 0],
      [-3.4, 0.8],
      [-2, 0.91],
      [-1.44, 0.8],
    ],
    o.gt ? o.pipe : gunmetal,
    anodized,
    42,
  )
  disk(B, local(boss, 0, 0, 1.68), 19.47, 3, o.gt ? o.pipe : black, bakelite, 46)
  // An open horizon with a rising, three-vane impeller in the centre.
  for (let s of [-1, 1]) {
    const wing = [
      [-1, 0],
      [0.46, 3],
      [6, 5],
      [17, 4],
      [14, 2],
      [7, 2],
      [2, -0.3],
      [0, -3],
    ]
    B.patch(
      wing,
      [0, 1],
      ([x, y], t) => boss(x * s, y + (t - 1) * 2.41, 2.32 + t * 0.77),
      o.lux ? nickel : bone,
      chrome,
    )
    welt(
      B,
      wing.map(([x, y]) => boss(x * s, y, 3.338)),
      0.612,
      bone,
      chrome,
      5,
    )
    welt(
      B,
      seq(16).map((a) => boss(s * (12 - a * 11), -2.16 - 6.91 * a * a, 3.16)),
      1.001,
      bone,
      chrome,
      6,
    )
  }
  disk(B, local(boss, 0, 0, 3.83), 2.08, 1.63, nickel, chrome, 18)
  imprint(B, anchor(0, -30.1, 30.83, 0.092), 39, 11, 'AIRBAG', 0x666565)
  if (o.utility) imprint(B, anchor(0, 37, 29.95, -0.137), 39, 11, 'badge', 0x726f68)
}
export function wheel(B, o) {
  rim(B, o)
  for (let s of [-1, 1]) {
    spoke(B, s, o)
    const spine = (u, v, h = 0) => [
      s * (mix(43, 24, v) + u * (19 - 6 * v)),
      -38 - v * (o.gt ? 127 : 143),
      mix(-10, -3, v) + h,
    ]
    B.patch(
      seq(7, -1, 1),
      11,
      (u, v) => spine(u, v, 8 + 6 * (1 - u * u)),
      o.gt ? gunmetal : o.skin,
      o.gt ? twill : leather,
    )
    for (const r of [-1, 1]) {
      B.patch([0, 1], 6, (k, v) => spine(r, v, -12 + k * 21), black, matte)
      welt(
        B,
        seq(13).map((v) => spine(r, v, 8)),
        2.86,
        aluminium,
        chrome,
        7,
      )
    }
  }
  hornPad(B, o)
}
export function footplate(B, i) {
  const w = [115, 109, 73][i]
  const base = anchor(0, -3, -211, -PI * 0.5)
  pad(B, base, w, 143, 19, 11, 3, gunmetal, anodized, 4, true)
  pad(B, local(base, 0, 0, 4.84), w - 6, 139, 11, 9, 2.47, seal, matte)
  for (let j = -4; j <= 4; j++) {
    pad(B, local(base, 0, j * 14, 6.73), w - 21, 7, 5, 3.42, 1.63, aluminium, anodized, 3)
    for (let k = -1; k <= 1; k++)
      B.rod(base(k * 14 - 4, j * 14, 7.7), base(k * 14 + 4, j * 14, 7.7), 2.44, black, matte, 5)
  }
  if (i) B.rod([0, -14, -207], [0, -119, -416], 11, sill, matte, 8)
}
