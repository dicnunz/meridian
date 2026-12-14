import { M, jewel, disc, circle } from '../../bell/iron.js'
import { patch, pivot, turned, pipe, pathOf, bevel } from '../../craft.js'
import { hash } from '../../land.js'
import { S } from '../patina.js'
import { board } from '../engraving.js'
import { pool, valve } from './grove.js'
import { feeder, portX } from './reeds.js'
const { PI, sin, cos, abs, max } = Math
const tau = PI * 2,
  pale = 0xcbbaa1,
  bronze = 0x977045,
  gold = 0xc89649,
  verdigris = 0x1a504b,
  ink = 0x1e373b,
  iron = 0x192c2c,
  lamp = 0xffce7a,
  glaze = 0x346a6a,
  milk = 0xe4d6b2
const b = pool.straight * 0.5
const straight = [
  [b, 1, 0],
  [-b, 1, 0],
]
// End caps at constant arc spacing. Include the common tangents once.
export function lip(n) {
  const list = []
  for (let side of [1, -1])
    for (let i = 0; i <= n; i++) {
      const t = (PI * i) / n
      list.push([side * b, side * sin(t), side * cos(t)])
    }
  return list
}
function course(B, xr, c, m, n = 28) {
  const points = lip(n)
  for (let i = 0; i < points.length; i++) {
    const bs = points[i],
      be = points[(i + 1) % points.length]
    const pt = ([x, s, t], [r, y]) => [x + s * r, y, t * r]
    const chord = bs[0] === be[0] ? (PI * pool.r) / n : pool.straight
    for (let j = 0; j < xr.length - 1; j++) {
      const u = xr[j],
        v = xr[j + 1]
      B.quad(pt(bs, u), pt(be, u), pt(be, v), pt(bs, v), c, m, chord, Math.hypot(v[0] - u[0], v[1] - u[1]))
    }
  }
}
export function filled(B, r, y, c, m) {
  const pts = lip(34)
  for (let i = 0; i < pts.length; i++) {
    const U = pts[i],
      V = pts[(i + 1) % pts.length]
    const p = ([x, s, t]) => [x + s * r, y, t * r]
    B.quad([0, y, 0], p(U), p(V), [0, y, 0], c, m)
  }
}
export function poolEdge(B) {
  course(
    B,
    [
      [1.297, 0.0],
      [1.297, 0.052],
      [1.281, 0.084],
      [1.245, 0.108],
      [1.229, 0.166],
    ],
    pale,
    S.marble,
  )
  course(
    B,
    [
      [1.223, 0.139],
      [1.224, 0.379],
      [1.251, 0.454],
    ],
    glaze,
    S.porcelain,
  )
  course(
    B,
    [
      [1.224, 0.136],
      [1.241, 0.136],
      [1.241, 0.167],
      [1.221, 0.167],
    ],
    bronze,
    M.brass,
  )
  course(
    B,
    [
      [1.231, 0.392],
      [1.245, 0.39],
      [1.245, 0.417],
      [1.231, 0.417],
    ],
    gold,
    M.brass,
  )
  course(
    B,
    [
      [1.211, 0.417],
      [1.251, 0.417],
      [1.263, 0.442],
      [1.246, 0.46],
    ],
    0xa2e7c5,
    M.bulb,
  )
  course(
    B,
    [
      [1.213, 0.439],
      [1.29, 0.444],
      [1.314, 0.481],
      [1.314, 0.544],
      [1.292, 0.575],
      [1.099, 0.575],
      [1.087, 0.556],
      [1.087, 0.512],
      [1.096, 0.134],
    ],
    pale,
    S.marble,
    36,
  )
  course(
    B,
    [
      [1.315, 0.497],
      [1.315, 0.514],
    ],
    gold,
    M.brass,
    36,
  )
  course(
    B,
    [
      [1.131, 0.576],
      [1.151, 0.576],
    ],
    gold,
    M.brass,
    36,
  )
  course(
    B,
    [
      [1.093, 0.505],
      [1.08, 0.505],
      [1.08, 0.523],
      [1.091, 0.526],
    ],
    verdigris,
    M.paint,
    36,
  )
  // Ten tiles and twenty straight segments on either side of the lip.
  for (let s of [-1, 1]) {
    const mitre = (x, z, a) => {
      pivot(B, x, 0, z, a, () => {
        const pt = (u, y, r) => [u, y, r]
        B.box(0, 0.568, 1.193, 0.009, 0.016, 0.177, 0x695435, M.iron)
        B.quad(
          pt(-0.108, 0.276, 1.249),
          pt(0, 0.182, 1.251),
          pt(0.108, 0.276, 1.249),
          pt(0, 0.382, 1.253),
          0x7aada0,
          S.porcelain,
        )
        B.quad(
          pt(-0.074, 0.276, 1.252),
          pt(0, 0.198, 1.255),
          pt(0.074, 0.276, 1.252),
          pt(0, 0.352, 1.259),
          verdigris,
          S.porcelain,
        )
        B.quad(
          pt(-0.028, 0.276, 1.261),
          pt(0, 0.238, 1.261),
          pt(0.028, 0.276, 1.261),
          pt(0, 0.311, 1.261),
          gold,
          M.brass,
        )
      })
    }
    for (let j = 0; j < 28; j++) mitre((j / 28 - 0.5) * pool.straight * s, 0, s > 0 ? 0 : PI)
    for (let j = 0; j < 14; j++) mitre(s * b, 0, (s > 0 ? 0 : PI) + (PI * j) / 14)
  }
  for (let i = 0; i < 9; i++) {
    const x = portX(i)
    turned(
      B,
      x,
      0,
      0,
      [
        [0.147, 0.098],
        [0.138, 0.195],
        [0.091, 0.351],
        [0.074, 0.461],
        [0.087, 0.484],
        [0.081, 0.524],
        [0.047, 0.539],
      ],
      bronze,
      M.brass,
      12,
    )
    B.tube(x, 0.534, 0, 0.049, 0.003, iron, M.paint, 12)
    B.tube(x, 0.479, 0, 0.091, 0.018, 0x7dfbef, M.bulb, 12)
    B.tube(x, 0.422, 0, 0.096, 0.029, 0x9be9d6, M.bulb, 12)
  }
}
// Tender cup-shaped flowers. Petals are drawn individually around
// a dome of gold stamens. The outer ring is open, the inner upright.
function lily(B, k) {
  const colour = k === 0 ? 0xf6dbe2 : k === 1 ? 0xffefb9 : 0xf9b9cb
  for (let j = 0; j < 3; j++) {
    const count = 11 - j * 2,
      r = 0.128 - 0.029 * j,
      h = 0.083 + 0.032 * j
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count + j * 0.66
      const point = (v, w) => {
        const u = r * (0.094 + 0.907 * v),
          s = 0.043 * w * sin(v * PI)
        return [
          sin(a) * u + cos(a) * s,
          h * v * v + 0.028 * v + w * w * 0.019 * sin(v * PI),
          cos(a) * u - sin(a) * s,
        ]
      }
      for (let j = 0; j < 3; j++)
        for (let k of [-1, 1]) {
          const s = j / 3,
            t = (j + 1) / 3
          B.quad(
            point(s, 0),
            point(s, k),
            point(t, k),
            point(t, 0),
            colour,
            S.lotus,
            0.046,
            0.061,
            0.827 + 0.046 * j,
          )
        }
    }
  }
  jewel(B, 0, 0.093, 0, 0.038, 0.021, 0xe7ac34, M.ceramic, 10, 5)
  for (let i = 0; i < 7; i++)
    jewel(B, 0.027 * sin(0.8976 * i), 0.122, 0.027 * cos(0.8976 * i), 0.005, 0.023, 0xffd768, M.brass, 5, 3)
}
function pad(B, x, y, z, r, f, c) {
  for (let i = 0; i < 16; i++) {
    const q = (j) => {
      const a = f + (5.82 * j) / 16
      const len = r * (0.942 + 0.068 * cos(a * 3))
      return [x + len * cos(a), y + 0.006 + 0.004 * sin(a * 9), z + len * sin(a)]
    }
    const tip = [x, y, z]
    B.quad(tip, q(i), q(i + 1), tip, c, S.porcelain, r, r, i % 2 ? 0.862 : 0.945)
    if (i % 2 === 0) {
      const end = q(i)
      B.quad([x - 0.001, y + 0.002, z], [x + 0.002, y + 0.002, z + 0.002], end, end, 0xa3b35d, S.porcelain)
    }
  }
}
export function lilies(B) {
  let seq = 0
  for (let [x, z, n] of [
    [-3.151, 0.687, 3],
    [-1.425, -0.786, 0],
    [1.492, 0.816, 1],
    [0.365, -0.655, 2],
    [2.897, -0.786, 1],
    [-4.366, -0.368, 0],
    [3.895, 0.563, 0],
    [-2.51, -0.712, -1],
    [-0.38, 0.711, -1],
  ]) {
    for (let j = 0; j < 6; j++) {
      const a = (PI * 2 * j) / 6 + x + 0.38 * hash(j, 923)
      const s = x + 0.296 * cos(a),
        t = z + 0.191 * sin(a)
      pad(
        B,
        s,
        0.504 + 0.006 * hash(j, seq),
        t,
        0.117 + 0.091 * hash(seq, 124),
        a,
        [0x4d772f, 0x678536, 0x517239, 0x325b2b][seq++ % 4],
      )
    }
    pad(B, x, 0.524, z, 0.234, x * 3.14, 0x577d3d)
    if (n >= 0) pivot(B, x, 0.532, z, n * 0.522, () => lily(B, n))
  }
}
function column(B, food) {
  const h = food ? 0.855 : 0.79
  turned(
    B,
    0,
    0.393,
    0,
    [
      [0.194, 0],
      [0.223, 0.084],
      [0.218, 0.195],
      [0.171, 0.222],
      [0.147, 0.231],
      [0.114, h - 0.474],
      [0.122, h - 0.427],
      [0.18, h - 0.389],
      [0.185, h - 0.344],
    ],
    verdigris,
    M.paint,
    18,
  )
  B.tube(0, 0.542, 0, 0.218, 0.042, bronze, M.brass, 22, 0.231)
  B.tube(0, 0.614, 0, 0.152, 0.036, gold, M.brass, 22)
  B.tube(0, h - 0.044, 0, 0.154, 0.029, gold, M.brass, 22)
  for (let i = 0; i < 10; i++) {
    const a = i * PI * 0.2
    B.tube(0.133 * sin(a), 0.622, 0.133 * cos(a), 0.008, h - 0.683, bronze, M.brass, 5)
  }
}
export function regulator(B) {
  column(B, false)
  B.tube(0, 0.784, 0, 0.246, 0.081, ink, M.paint, 25, 0.288)
  B.tube(0, 0.857, 0, 0.288, 0.026, bronze, M.brass, 25)
  B.tube(0, 0.877, 0, 0.269, 0.011, verdigris, M.paint, 25)
  B.tube(0, 0.89, 0, 0.061, 0.125, gold, M.brass, 14)
  B.box(0, 0.721, 0.237, 0.433, 0.217, 0.067, bronze, M.brass)
  board(B, 20, 0, 0.721, 0.277, 0.414, 0.204, true)
  for (let i = 0; i < 24; i++) {
    pivot(B, 0, 0, 0, (i * PI) / 12, () => {
      B.box(0, 0.89, 0.218, 0.009, 0.011, 0.042, gold, M.brass)
      if (i % 6 === 0) jewel(B, 0, 0.892, 0.244, 0.019, 0.016, 0xffe58b, M.bulb, 7, 3)
    })
  }
}
export function wheel(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.072, -0.035],
      [0.069, 0.012],
      [0.061, 0.026],
      [0.024, 0.027],
    ],
    bronze,
    M.brass,
    18,
  )
  B.tube(0, 0.009, 0, 0.049, 0.036, 0x924021, M.paint, 18, 0.042)
  B.tube(0, 0.041, 0, 0.037, 0.008, gold, M.brass, 6)
  pipe(
    B,
    pathOf(36, (t) => [0.251 * cos(t * tau), 0, 0.251 * sin(t * tau)]),
    0.021,
    0x904225,
    M.paint,
    9,
  )
  for (let i = 0; i < 6; i++) {
    pivot(B, 0, 0, 0, (i * tau) / 6, () => {
      B.beam([0, 0, 0.059], [0, 0, 0.244], 0.021, bronze, M.brass)
      jewel(B, 0, 0, 0.25, 0.028, 0.028, gold, M.brass, 7, 4)
    })
  }
  B.tube(0, 0, 0.25, 0.022, 0.099, bronze, M.brass, 8)
  turned(
    B,
    0,
    0.027,
    0.25,
    [
      [0.023, 0],
      [0.036, 0.014],
      [0.033, 0.092],
      [0.031, 0.101],
      [0.011, 0.112],
    ],
    ink,
    M.paint,
    14,
  )
}
export function hopper(B) {
  column(B, true)
  turned(
    B,
    0,
    0.801,
    0,
    [
      [0.165, 0],
      [0.23, 0.071],
      [0.211, 0.129],
      [0.22, 0.27],
      [0.227, 0.318],
      [0.185, 0.342],
      [0.073, 0.388],
    ],
    glaze,
    S.porcelain,
    21,
  )
  for (let y of [0.873, 0.908, 1.112, 1.141]) B.tube(0, y, 0, 0.229, 0.017, gold, M.brass, 18)
  B.tube(0, 1.151, 0, 0.179, 0.066, ink, M.paint, 23, 0.038)
  jewel(B, 0, 1.242, 0, 0.042, 0.046, gold, M.brass, 9, 5)
  B.box(0, 0.993, 0.196, 0.394, 0.189, 0.085, bronze, M.brass)
  board(B, 21, 0, 0.991, 0.241, 0.381, 0.183, true)
  B.box(0, 0.785, 0.213, 0.095, 0.066, 0.076, ink, M.iron)
  B.box(0, 0.784, 0.274, 0.07, 0.052, 0.037, 0xffb661, M.bulb)
  pipe(
    B,
    [
      [0, 0.981, -0.161],
      [0, 0.965, -0.285],
      [0, 0.89, -0.369],
    ],
    0.036,
    bronze,
    M.brass,
    9,
  )
}
