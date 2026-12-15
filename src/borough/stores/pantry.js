import {
  P,
  M,
  pi,
  tau,
  disc,
  circle,
  bevel,
  pivot,
  remap,
  lining,
  turned,
  jewel,
  both,
  mask,
  brass,
  gilt,
  ink,
  jet,
  bone,
  slate,
  bronze,
  steel,
  cream,
  deep,
  ivory,
  umber,
  oak,
  brown,
  milk,
  tint,
} from './palette.js'
import { print, page, sheet, PRESS } from './press.js'
import { patch, pipe } from '../../craft.js'
const { sin, cos, floor, round, sqrt, exp, abs, pow, max, min } = Math
const white = 0xffffff,
  rye = 0xc88338,
  flour = 0xffebbe,
  crust = 0xae551d,
  coffee = 0x71381e,
  cerise = 0xc42f1b,
  blackberry = 0x462839

export function wrap(B, r, y, h, tile, count = 4, arc = 2.62, n = 8, part = 0) {
  patch(
    B,
    B.macro ? Math.max(32, 4 * n) : n,
    1,
    (u, t) => {
      let a = (u - 0.5) * arc,
        s = sin(a),
        c = cos(a)
      return [[s * r, y + h * t, c * r], [s, 0, c], u, 1 - t]
    },
    sheet(tile, count, part),
    PRESS,
  )
}
function container(B, dark = false) {
  const c = dark ? 0x253936 : 0x829751
  const r = dark ? 0.055 : 0.048
  const h = dark ? 0.334 : 0.294
  const shoulder = h * 0.613
  turned(
    B,
    0,
    0,
    0,
    [
      [0.009, 0.003],
      [r * 0.887, 0],
      [r, 0.009],
      [r, shoulder],
      [r * 0.98, shoulder + 0.019],
      [r * 0.84, shoulder + 0.042],
      [0.024, h - 0.063],
      [0.02, h - 0.048],
      [0.02, h - 0.016],
    ],
    c,
    M.bottle,
    12,
  )
  const hue = dark ? 0x622a21 : 0xa9793e
  turned(
    B,
    0,
    0,
    0,
    [
      [0.021, h - 0.051],
      [0.021, h - 0.029],
      [0.025, h - 0.027],
      [0.025, h - 0.002],
      [0.022, h],
      [0.0002, h],
    ],
    hue,
    P.glint,
    12,
  )
  B.tube(0, h - 0.042, 0, 0.0216, 0.004, gilt, M.brass, 12)
  wrap(B, r + 0.001, 0.052, h * 0.408, 16, 8, 2.842, 9)
  if (dark) wrap(B, r + 0.00121, 0.032, 0.013, 30, 1, 2.136, 7, 12)
}
function crock(B, t = 0) {
  const radius = t === 2 ? 0.073 : 0.064
  const h = t === 2 ? 0.116 : 0.151
  const base = t === 0 ? 16 : t === 1 ? 48 : 52
  turned(
    B,
    0,
    0,
    0,
    [
      [radius * 0.941, 0],
      [radius, 0.006],
      [radius, h - 0.018],
      [radius * 0.83, h],
    ],
    t === 0 ? 0x7d301b : 0xb89d71,
    t === 0 ? M.bottle : M.ceramic,
    13,
  )
  B.tube(0, h - 0.011, 0, radius * 0.951, 0.021, t === 0 ? deep : brass, t === 0 ? M.iron : M.brass, 14)
  B.tube(0, h + 0.01, 0, radius * 0.823, 0.003, bronze, M.brass, 13)
  wrap(B, radius + 0.001, 0.017, h - 0.041, base, 4, 2.531, 9)
}
function parcel(B) {
  // Foil-lined gussets turn in at both ends and a folded seam keeps
  // the top flat. A paper label follows the slope at the shoulders.
  const ys = [0, 0.026, 0.18, 0.228, 0.263],
    ws = [0.066, 0.074, 0.067, 0.074, 0.079],
    ds = [0.037, 0.052, 0.051, 0.037, 0.007]
  patch(
    B,
    12,
    4,
    (u, t, i, j) => {
      const a = u * tau,
        x = sin(a),
        z = cos(a)
      const sx = Math.sign(x) * pow(abs(x), 0.42),
        sz = Math.sign(z) * pow(abs(z), 0.42)
      const pinch = sin(3 * a) * 0.0028
      const nx = Math.sign(sx) * pow(abs(sx), 2.58)
      const nz = Math.sign(sz) * pow(abs(sz), 2.58)
      return [[sx * (ws[j] + pinch), ys[j], sz * ds[j]], [nx, j > 2 ? 0.321 : 0.01, nz], u * 0.36, ys[j]]
    },
    white,
    P.paperWrap,
  )
  B.box(0, 0.272, 0, 0.159, 0.019, 0.017, ivory, M.paper)
  B.box(0.004, 0.254, 0.006, 0.118, 0.009, 0.014, gilt, M.brass)
  print(B, 0, 0.115, 0.0524, 0.113, 0.138, 48, 4)
  print(B, 0, 0.196, 0.051, 0.082, 0.017, 30, 1, 12)
}
function coffeeCup(B, coffee = true) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.041, 0],
      [0.082, 0.003],
      [0.106, 0.014],
      [0.104, 0.021],
      [0.089, 0.018],
      [0.053, 0.009],
      [0.001, 0.009],
    ],
    bone,
    M.ceramic,
    14,
  )
  turned(
    B,
    0,
    0.009,
    0,
    [
      [0.043, 0],
      [0.05, 0.009],
      [0.057, 0.034],
      [0.06, 0.092],
      [0.06, 0.098],
      [0.054, 0.097],
      [0.05, 0.042],
      [0.013, 0.018],
    ],
    white,
    P.slip,
    14,
  )
  pipe(
    B,
    [
      [0.054, 0.04, 0],
      [0.071, 0.033, 0],
      [0.089, 0.043, 0],
      [0.103, 0.066, 0],
      [0.098, 0.089, 0],
      [0.083, 0.095, 0],
      [0.059, 0.086, 0],
    ],
    0.0091,
    white,
    P.slip,
    6,
  )
  B.tube(0, 0.092, 0, 0.055, 0.004, coffee ? 0x8b502d : 0x552b18, coffee ? P.crema : M.drink, 17)
}
function handmill(B) {
  bevel(B, 0, 0.079, 0, 0.19, 0.158, 0.156, 0.013, 0x9e532f, P.grain, { coarse: true })
  B.box(0, 0.018, 0, 0.201, 0.018, 0.161, bronze, M.brass)
  B.box(0, 0.154, 0, 0.217, 0.023, 0.174, umber, M.wood)
  B.box(0, 0.071, 0.078, 0.15, 0.071, 0.011, umber, P.grain)
  lining(B, 0, 0.073, 0.088, 0.141, 0.064, 0.006, 0.006, 0.009, gilt, M.brass)
  jewel(B, 0, 0.071, 0.097, 0.016, 0.014, brass, M.brass, 8, 4)
  turned(
    B,
    0,
    0.158,
    0,
    [
      [0.08, 0.0],
      [0.083, 0.009],
      [0.074, 0.032],
      [0.029, 0.059],
      [0.028, 0.076],
      [0.068, 0.097],
      [0.076, 0.124],
      [0.077, 0.143],
      [0.069, 0.143],
      [0.061, 0.119],
      [0.018, 0.082],
    ],
    gilt,
    M.brass,
    14,
  )
  B.tube(0, 0.259, 0, 0.012, 0.073, ink, M.iron, 8)
  B.beam([0, 0.321, 0], [-0.143, 0.34, 0.027], 0.017, ink, M.iron)
  B.tube(0, 0.326, 0, 0.022, 0.022, gilt, M.brass, 11, 0.012)
  B.tube(-0.143, 0.338, 0.027, 0.008, 0.033, brass, M.brass, 8)
  jewel(B, -0.143, 0.387, 0.027, 0.021, 0.039, brown, P.grain, 11, 6)
}
function pressPot(B) {
  const r = 0.081
  turned(
    B,
    0,
    0,
    0,
    [
      [0.071, 0],
      [r, 0.012],
      [r, 0.217],
      [0.077, 0.228],
    ],
    0x856043,
    M.bottle,
    16,
  )
  for (let y of [0.009, 0.045, 0.178, 0.218])
    B.tube(0, y, 0, 0.082, 0.009, y === 0.178 ? gilt : ink, y === 0.178 ? M.brass : M.iron, 16)
  for (let k of both) {
    B.box(0.063 * k, 0.124, 0.056, 0.009, 0.206, 0.01, steel, M.steel)
    B.box(0.063 * k, 0.124, -0.056, 0.009, 0.206, 0.01, steel, M.steel)
  }
  turned(
    B,
    0,
    0.225,
    0,
    [
      [0.083, 0],
      [0.072, 0.014],
      [0.034, 0.021],
      [0.006, 0.021],
    ],
    steel,
    P.glint,
    14,
  )
  B.tube(0, 0.242, 0, 0.006, 0.058, brass, M.brass, 10)
  jewel(B, 0, 0.311, 0, 0.027, 0.019, ink, M.iron, 10, 4)
  pipe(
    B,
    [
      [0.077, 0.073, 0],
      [0.142, 0.084, 0],
      [0.159, 0.109, 0],
      [0.156, 0.179, 0],
      [0.141, 0.201, 0],
      [0.08, 0.191, 0],
    ],
    0.012,
    ink,
    M.iron,
    6,
  )
  B.beam([-0.077, 0.215, 0], [-0.113, 0.237, 0], 0.027, steel, P.glint)
}

// Give the crown of each loaf a series of soft, inclined scores. A
// sampled pigment and a shallow groove share the same flour pattern.
function boule(B, long = false, brownBread = false) {
  const w = long ? 0.277 : 0.185,
    h = long ? 0.051 : 0.087,
    d = long ? 0.073 : 0.131
  const n = B.macro ? (long ? 144 : 113) : long ? 32 : 28,
    m = B.macro ? 60 : 14
  const cuts = (s, t) => {
    let a = t * tau,
      x = s * 2 - 1
    let inc = sin((x + sin(a) * 0.133) * (long ? 10.417 : 8.64) + 0.517)
    return exp(-inc * inc * 12.473) * max(0, cos(a)) ** 3
  }
  patch(
    B,
    n,
    m,
    (u, t) => {
      let x = u * 2 - 1
      let shape = pow(max(0, 1 - x * x), long ? 0.289 : 0.396)
      let a = tau * t
      let score = cuts(u, t)
      const y = cos(a),
        z = sin(a)
      const speck = B.macro
        ? 0.0077 * sin(39 * x + a * 5.0) + 0.0117 * sin(23 * x - a * 3) + 0.0068 * sin(a * 16.0 - 17 * x)
        : 0
      const bevel = cuts(u + 0.004, t) - cuts(u - 0.004, t)
      return [
        [
          x * w,
          max(0.0014, h * 0.724 + h * shape * y * (1 - score * 0.138 + speck)),
          z * d * shape * (1 + speck * 0.66),
        ],
        [shape < 0.0001 ? Math.sign(x) * 3.6 : (x * abs(x) * h) / w + bevel * 1.754, y, (z * h) / d],
        u * w * 2,
        t * 0.58,
      ]
    },
    (i, j) => {
      let score = cuts((i + 0.5) / n, (j + 0.5) / m)
      const bake = brownBread ? 0xa65723 : long ? 0xe6a255 : 0xc37b33
      if (B.macro) {
        const t = min(1, max(0, 1.545 * score - 0.228))
        const mix = (k) => Math.round(((bake >> k) & 255) * (1 - t) + ((0xf8c47a >> k) & 255) * t)
        const base = mix(0) + (mix(8) << 8) + (mix(16) << 16)
        return tint(base, 0.984 + 0.034 * cos(i * 0.816) + 0.042 * cos((j * tau) / m))
      }
      return score > 0.23
        ? 0xf2b969
        : tint(bake, 0.951 + 0.019 * cos(i * 1.787) + 0.067 * cos((j * tau) / m))
    },
    P.biscuit,
  )
}
function loaves(B) {
  // Split end tin loaf with a rounded cap.
  bevel(B, 0, 0.074, 0.0, 0.258, 0.146, 0.168, 0.034, 0xbc6b29, P.biscuit, { coarse: true })
  for (let j = 0; j < 3; j++) {
    const x = (j - 1) * 0.078
    bevel(B, x, 0.126, -0.003, 0.093, 0.093, 0.168, 0.045, rye, P.roast, { coarse: true, plump: 0.006 })
  }
  B.box(0.0, 0.077, 0.084, 0.094, 0.073, 0.012, ivory, M.paper)
  print(B, 0, 0.078, 0.091, 0.083, 0.061, 54)
  for (let sign of both) B.box(0, 0.072, sign * 0.088, 0.101, 0.011, 0.009, bone, M.paper)
}
function roll(B) {
  const r = 0.083
  turned(
    B,
    0,
    0.0,
    0.0,
    [
      [0.029, 0],
      [0.066, 0.002],
      [r, 0.014],
      [r, 0.049],
      [0.073, 0.066],
      [0.058, 0.072],
      [0.012, 0.076],
      [0.0001, 0.073],
    ],
    0xd39041,
    P.roast,
    14,
  )
  const path = []
  const n = B.macro ? 97 : 32
  for (let i = 0; i < n; i++) {
    let t = i / (n - 1),
      r = 0.006 + 0.061 * t,
      a = tau * t * 2.53
    path.push([sin(a) * r, 0.076 - t * 0.005, cos(a) * r])
  }
  pipe(B, path, 0.00356, coffee, P.roast, 4)
  for (let i = 0; i < 6; i++) {
    let a = (tau * i) / 6
    jewel(B, 0.057 * cos(a), 0.076, 0.056 * sin(a), 0.006, 0.004, flour, M.ceramic, 5, 2)
  }
}
// A twisted star nozzle leaves scalloped ridges round each fruit.
function swirl(B, x, y, z, az) {
  patch(
    B,
    44,
    12,
    (u, t) => {
      let a = u * tau,
        theta = a + az + t * 1.461
      let scallop = 0.174 * cos(7 * a)
      let s = sin(theta),
        c = cos(theta)
      let r = 0.0262 * (1 + scallop) * pow(1 - t, 0.51)
      let d = 1.186 * sin(7 * a)
      return [
        [x + r * s, y + t * 0.029, z + r * c],
        [s + c * d, 0.232 + t * t, c - s * d],
        u * 0.163,
        t * 0.035,
      ]
    },
    flour,
    M.ceramic,
  )
}
function cake(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.093, 0],
      [0.109, 0.011],
      [0.083, 0.026],
      [0.029, 0.043],
      [0.028, 0.084],
      [0.079, 0.118],
      [0.18, 0.123],
      [0.201, 0.136],
      [0.203, 0.148],
      [0.168, 0.141],
      [0.021, 0.14],
    ],
    bone,
    M.ceramic,
    17,
  )
  for (let i = 0; i < 2; i++) {
    const y = 0.132 + 0.073 * i
    B.tube(0, y, 0, 0.154, 0.058, rye, P.biscuit, 16)
    B.tube(0, y + 0.039, 0, 0.155, 0.017, cerise, P.roast, 16)
    B.tube(0, y + 0.052, 0, 0.158, 0.024, milk, M.ceramic, 16)
  }
  for (let i = 0; i < 11; i++) {
    let a = (i * tau) / 11,
      r = 0.112
    if (B.macro) swirl(B, r * sin(a), 0.288, r * cos(a), a)
    else jewel(B, r * sin(a), 0.293, r * cos(a), 0.027, 0.022, flour, M.ceramic, 6, 3)
    jewel(B, r * sin(a), 0.319, r * cos(a), 0.018, 0.018, i % 3 ? cerise : blackberry, M.fruit, 7, 4)
  }
  B.tube(0, 0.284, 0, 0.064, 0.012, chocolate, M.ceramic, 11)
  jewel(B, 0, 0.319, 0, 0.03, 0.024, cerise, M.fruit, 9, 5)
}
const chocolate = 0x4c2819
function tart(B) {
  const r = 0.115
  patch(
    B,
    B.macro ? 118 : 32,
    3,
    (u, v, i, j) => {
      const a = u * tau,
        x = sin(a),
        z = cos(a)
      const rad = r * (1 + 0.058 * cos(a * 16) - 0.071 * (1 - v))
      return [[rad * x, 0.006 + v * 0.051, rad * z], [x, -0.34, z], u * 0.504, v * 0.052]
    },
    0xc6843d,
    P.biscuit,
  )
  B.tube(0, 0.014, 0, 0.112, 0.031, 0xf5bc4a, P.roast, 13)
  B.tube(0, 0.037, 0, 0.103, 0.014, 0xf4d795, M.ceramic, 14)
  for (let i = 0; i < 9; i++) {
    let a = (tau * i) / 9
    jewel(
      B,
      0.071 * sin(a),
      0.063,
      0.071 * cos(a),
      0.021,
      0.021,
      i % 2 ? blackberry : cerise,
      M.fruit,
      6,
      3,
    )
  }
  jewel(B, 0.0, 0.072, 0.0, 0.034, 0.031, bone, M.ceramic, 10, 5)
}
function hamper(B) {
  // Bread carried from the oven on a small handled tray.
  const d = 0.289,
    w = 0.431
  B.box(0, 0.016, 0, w, 0.032, d, oak, M.wood)
  for (let s of both) {
    B.box(s * (w * 0.5 - 0.017), 0.074, 0, 0.023, 0.103, d, umber, P.grain)
    B.box(0, 0.058, s * (d * 0.5 - 0.009), w, 0.061, 0.021, oak, P.grain)
    B.box(0, 0.082, s * d * 0.5, w, 0.012, 0.011, brass, M.brass)
    B.box(s * w * 0.5, 0.081, 0.0, 0.039, 0.039, 0.118, brass, M.brass)
  }
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 2; j++) {
      let x = (i - 1) * 0.111,
        z = (j - 0.5) * 0.119
      jewel(B, x, 0.085, z, 0.058, 0.058, i % 2 ? crust : rye, P.biscuit, 10, 6)
      B.beam([x - 0.026, 0.134, z - 0.01], [x + 0.026, 0.134, z + 0.013], 0.0079, cream, P.biscuit)
    }
  }
  B.box(0, 0.064, 0.156, 0.127, 0.059, 0.01, ivory, M.paper)
  print(B, 0, 0.064, 0.162, 0.124, 0.054, 54, 1, 5)
}
export const pantry = {
  cider: (B) => container(B),
  reserve: (B) => container(B, true),
  preserve: (B) => crock(B, 0),
  coffeeTin: (B) => crock(B, 1),
  teaTin: (B) => crock(B, 2),
  paperBag: parcel,
  cup: (B) => coffeeCup(B),
  blackCup: (B) => coffeeCup(B, false),
  handmill,
  pressPot,
  loaf: (B) => boule(B),
  rye: (B) => boule(B, false, true),
  baguette: (B) => boule(B, true),
  roll,
  cake,
  tart,
  hamper,
  milkLoaf: loaves,
}
