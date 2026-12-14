import { patch, pipe, pathOf, turned, pivot, bevel } from '../../craft.js'
import { C, M, disc, circle, arc } from '../../bell/iron.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
import { dawnPlates as art } from './graphics.js'

const { cos, sin, PI } = Math
const both = [-1, 1],
  tau = 2 * PI
const black = 0x172123,
  brass = 0xb58a4e,
  jade = 0x1a4947,
  lime = 0xb6af9a,
  enamel = 0xe3d7b9,
  pin = 0xc0bbb0,
  bronze = 0x826135,
  green = 0x246a60

// Brass public glass. A cast fork carries the binocular cradle above
// a worm gear. The eyepieces are only 68 mm apart. Each tube has a
// separate outer shroud, a compression ring and a coated objective.
function barrel(B, x, h, z, r, edge, col, material, count) {
  const y = (u) => h + 0.123 * u
  patch(
    B,
    count,
    1,
    (s, t) => {
      let a = s * tau,
        q = z + edge * t
      return [
        [x + r * sin(a), y(q) + r * cos(a), q - 0.123 * r * cos(a)],
        [sin(a), cos(a), -0.123 * cos(a)],
        s * r * tau,
        t * edge,
      ]
    },
    col,
    material,
  )
}
function lens(B, x, h, z, r, type, n) {
  const c = type === 0 ? black : type === 1 ? 0x183c43 : 0x24635a
  const k = type ? S.optic : M.iron
  patch(
    B,
    n,
    type ? 3 : 1,
    (u, v) => {
      const t = tau * u
      const s = type === 1 ? 1 : -1
      const depth = type ? s * 0.111 * (1 - v * v) * r : 0
      const dy = cos(t) * v,
        dx = sin(t) * v
      return [
        [x + dx * r, h + dy * r + 0.123 * z, z + depth - 0.123 * dy * r],
        [dx * 0.29, dy * 0.29 + 0.123 * s, s - 0.03 * dy],
        dx * 0.5 + 0.5,
        dy * 0.5 + 0.5,
      ]
    },
    c,
    k,
  )
}
function shell(B, k) {
  const n = k === 2 ? 18 : 10
  const h = 1.504
  bevel(B, 0, h, 0, 0.328, 0.188, 0.353, 0.061, jade, M.paint, { coarse: true, tilt: -0.122 })
  for (let s of both) {
    const x = 0.037 * s
    const u = 0.096 * s
    const section = (a, r, lo, hi, c, m, points = n) => barrel(B, a, h, lo, r, hi - lo, c, m, points)
    section(u, 0.072, -0.34, 0.019, brass, M.brass)
    section(u, 0.081, -0.396, -0.241, jade, M.paint)
    section(u, 0.084, -0.388, -0.371, brass, M.brass)
    section(u, 0.083, -0.299, -0.27, black, M.iron)
    lens(B, u, h, -0.394, 0.081, 0, n)
    lens(B, u, h, -0.396, 0.067, 2, n)
    lens(B, u, h, -0.241, 0.078, 0, n)
    section(x, 0.033, 0.15, 0.302, black, M.iron)
    section(x, 0.037, 0.19, 0.238, brass, M.brass)
    section(x, 0.036, 0.24, 0.315, black, M.rubber)
    lens(B, x, h, 0.315, 0.036, 0, n)
    lens(B, x, h, 0.316, 0.026, 1, n)
    if (k > 1) {
      section(x, 0.036, 0.168, 0.184, pin, M.steel)
      section(x, 0.037, 0.278, 0.293, brass, M.brass)
      for (let i = 0; i < 18; i++) {
        const a = (i * tau) / 18
        pipe(
          B,
          [
            [x + 0.036 * cos(a), h + 0.025 + 0.036 * sin(a), 0.195],
            [x + 0.036 * cos(a), h + 0.028 + 0.036 * sin(a), 0.233],
          ],
          0.0021,
          bronze,
          M.iron,
          4,
        )
      }
      for (let v of [-0.219, -0.2]) section(u, 0.075, v, v + 0.009, black, M.iron)
      section(u, 0.083, -0.4, -0.392, brass, M.brass)
    }
    let a = s * 0.207
    pipe(
      B,
      [
        [s * 0.177, h + 0.019, -0.035],
        [a, h + 0.019, -0.035],
      ],
      0.077,
      bronze,
      M.brass,
      16,
    )
    pipe(
      B,
      [
        [a, 1.217, -0.002],
        [a, 1.369, -0.008],
        [a, h + 0.016, -0.035],
      ],
      0.042,
      jade,
      M.paint,
      10,
    )
    pivot(B, a, h + 0.018, -0.035, (s * PI) / 2, () => {
      disc(B, 0, 0, 0.039, 0.082, brass, M.brass, n)
      disc(B, 0, 0, 0.043, 0.066, black, M.paint, n)
      disc(B, 0, 0, 0.049, 0.027, pin, M.steel, 8)
      if (k > 1) {
        arc(B, 0, 0, 0.05, 0.058, 0.058, 0.005, 0.007, -1.514, 1.514, enamel, M.iron, 15)
        for (let i = -5; i <= 5; i++) {
          let a = i * 0.255
          B.beam(
            [cos(a) * 0.044, sin(a) * 0.044, 0.055],
            [cos(a) * 0.054, sin(a) * 0.054, 0.055],
            0.003,
            enamel,
            M.paint,
          )
        }
        B.beam([-0.016, -0.043, 0.058], [0.034, 0.018, 0.058], 0.009, 0xe16132, M.paint)
      }
    })
    if (k > 1) {
      B.tube(a, 1.277, 0, 0.046, 0.019, brass, M.brass, 14)
      const grip = pathOf(14, (t) => [
        s * (0.19 + 0.126 * sin(t * PI)),
        1.215 + t * 0.28,
        0.072 + 0.071 * sin(t * PI),
      ])
      pipe(B, grip, 0.014, brass, M.brass, 9)
      pipe(B, grip.slice(4, 11), 0.023, 0x79381d, S.woodcut, 11)
    }
  }
  if (k > 1) {
    // Coarse and fine focus thumb wheels.
    for (let x of [-0.126, 0.126]) {
      pipe(
        B,
        [
          [x, 1.497, 0.164],
          [x, 1.497, 0.228],
        ],
        0.031,
        brass,
        M.brass,
        20,
      )
      for (let i = 0; i < 21; i++) {
        const a = (tau * i) / 21,
          u = x + 0.031 * sin(a),
          v = 1.497 + 0.031 * cos(a)
        pipe(
          B,
          [
            [u, v, 0.184],
            [u, v, 0.224],
          ],
          0.002,
          bronze,
          M.iron,
          4,
        )
      }
      disc(B, x, 1.497, 0.23, 0.033, black, M.iron, 20)
      disc(B, x, 1.497, 0.231, 0.012, pin, M.steel, 7)
    }
    bevel(B, 0, 1.584, -0.013, 0.116, 0.054, 0.251, 0.018, black, M.iron, { coarse: true, tilt: -0.122 })
    B.box(0, 1.617, -0.055, 0.019, 0.029, 0.024, brass, M.brass)
  }
}
export function fieldGlass(B, k) {
  const n = k === 2 ? 28 : k === 1 ? 15 : 7
  const base = (profile, col, m) => turned(B, 0, 0, 0, profile, col, m, n)
  B.tube(0, 0, 0, 0.356, 0.055, 0x6f7469, M.steel, n)
  if (!k) {
    B.tube(0, 0.053, 0, 0.104, 1.257, jade, M.iron, 8)
    B.box(0, 1.389, 0, 0.471, 0.428, 0.256, brass, M.brass)
    B.box(0, 1.52, 0, 0.315, 0.163, 0.666, jade, M.paint)
    return
  }
  base(
    [
      [0.33, 0.049],
      [0.328, 0.105],
      [0.218, 0.189],
      [0.143, 0.328],
      [0.113, 0.398],
      [0.093, 0.854],
      [0.126, 0.913],
      [0.127, 0.996],
    ],
    jade,
    M.paint,
  )
  base(
    [
      [0.329, 0.071],
      [0.338, 0.087],
      [0.337, 0.106],
      [0.311, 0.125],
    ],
    brass,
    M.brass,
  )
  base(
    [
      [0.141, 0.302],
      [0.153, 0.337],
      [0.153, 0.364],
      [0.119, 0.392],
    ],
    brass,
    M.brass,
  )
  base(
    [
      [0.103, 0.772],
      [0.109, 0.828],
      [0.139, 0.9],
      [0.139, 0.938],
    ],
    bronze,
    M.brass,
  )
  B.tube(0, 0.928, 0, 0.154, 0.089, brass, M.brass, n)
  B.tube(0, 1.009, 0, 0.147, 0.021, black, M.iron, n)
  B.tube(0, 1.031, 0, 0.149, 0.148, jade, M.paint, n)
  B.tube(0, 1.168, 0, 0.136, 0.025, pin, M.steel, n)
  bevel(B, 0, 1.22, 0, 0.491, 0.093, 0.149, 0.033, jade, M.paint, { coarse: true })
  B.box(0, 1.11, 0.152, 0.361, 0.181, 0.054, brass, M.brass)
  board(B, art.scope, 0, 1.11, 0.182, 0.35, 0.17, true)
  if (k > 1) {
    for (let i = 0; i < 12; i++) {
      const a = (i * tau) / 12
      B.tube(sin(a) * 0.272, 0.149, cos(a) * 0.272, 0.019, 0.029, pin, M.steel, 6)
      pipe(
        B,
        [
          [0.12 * sin(a), 0.385, 0.12 * cos(a)],
          [0.105 * sin(a), 0.794, 0.105 * cos(a)],
        ],
        0.0077,
        green,
        M.paint,
        6,
      )
    }
    for (let i = 0; i < 64; i++) {
      let a = (i * tau) / 64
      let y = 0.976,
        u = i % 4 ? 0.022 : 0.044
      pipe(
        B,
        [
          [0.154 * sin(a), y - u, 0.154 * cos(a)],
          [0.154 * sin(a), y + 0.011, 0.154 * cos(a)],
        ],
        0.003,
        black,
        M.iron,
        3,
      )
    }
    B.box(0, 0.914, 0.14, 0.033, 0.047, 0.011, 0xe58d32, M.paint)
    B.box(0, 0.931, 0.147, 0.022, 0.01, 0.005, 0xffcd76, M.emissive)
    for (let s of both) B.box(s * 0.179, 1.229, 0.083, 0.038, 0.029, 0.05, pin, M.steel)
  }
  shell(B, k)
}
