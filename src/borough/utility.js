import { C, M } from '../bell/iron.js'
import { turned, pipe, pivot } from '../craft.js'
import { S } from './patina.js'
const { sin, cos, PI } = Math
const tau = 2 * PI
const steel = 0x898b85,
  bright = 0xb8b7ac,
  mild = 0x888878,
  rust = 0x823f27,
  iron = 0x3c4341,
  dark = 0x242b2b,
  lead = 0x505b5d
const ceramic = 0xd7ccc0,
  aluminium = 0xb0b3a9
const bars = [-1, 1]
export function trunk(B, k) {
  B.box(0, 0.641, 0, 0.917, 1.891, 0.596, rust, S.stack)
  B.box(0, 1.564, 0, 1.069, 0.168, 0.717, C.stone, M.block)
  if (!k) return
  B.box(0, 0.091, 0, 1.034, 0.256, 0.717, lead, M.steel)
  B.box(0, 1.366, 0, 0.972, 0.093, 0.634, 0x844630, M.brick)
  B.box(0, 1.653, 0, 1.019, 0.058, 0.677, C.warm, M.lime)
  for (let s of bars) {
    const x = s * 0.25
    if (k === 1) B.tube(x, 1.643, 0, 0.172, 0.463, C.rust, M.brick, 9, 0.114)
    if (k === 2) {
      turned(
        B,
        x,
        1.611,
        0,
        [
          [0.193, 0],
          [0.193, 0.148],
          [0.167, 0.173],
          [0.124, 0.422],
          [0.145, 0.435],
          [0.151, 0.494],
          [0.117, 0.503],
          [0.108, 0.435],
        ],
        0xb56138,
        M.ceramic,
        16,
      )
      B.tube(x, 2.042, 0, 0.114, 0.008, 0x140f0b, M.flat, 16)
    }
  }
}
export function flue(B, k) {
  const n = k === 0 ? 7 : k === 1 ? 12 : 24
  B.tube(0, -0.16, 0, 0.342, 4.381, lead, M.steel, n, 0.227)
  if (!k) return
  B.box(0, 0.34, 0, 0.946, 1.044, 0.936, mild, M.iron)
  B.box(0, 0.842, 0, 0.992, 0.097, 0.998, iron, M.iron)
  B.tube(0, 4.317, 0, 0.371, 0.196, steel, M.steel, n, 0.164)
  for (let s of bars) B.box(0.215 * s, 4.264, 0, 0.048, 0.341, 0.061, iron, M.steel)
  for (let i = 0; i < 4; i++) B.tube(0, 1.071 + i * 0.945, 0, 0.353 - i * 0.029, 0.063, bright, M.steel, n)
  if (k < 2) return
  for (let i = 0; i < 3; i++) {
    let a = (i * tau) / 3
    const p = (r, y) => [cos(a) * r, y, sin(a) * r]
    B.beam(p(0.271, 2.417), p(0.761, 0.08), 0.022, steel, M.steel)
    B.box(...p(0.761, 0.048), 0.131, 0.147, 0.138, iron, M.steel)
  }
}
export function vent(B, k) {
  B.tube(0, -0.06, 0, 0.267, 0.471, lead, M.steel, k === 1 ? 10 : 19)
  B.tube(0, 0.389, 0, 0.52, 0.274, aluminium, M.steel, k === 1 ? 10 : 18, 0.243)
  if (k === 1) return
  B.tube(0, 0.339, 0, 0.512, 0.05, bright, M.steel, 18)
  B.tube(0, 0.141, 0, 0.313, 0.092, steel, M.steel, 18)
  for (let i = 0; i < 15; i++) {
    const a = (i * tau) / 15
    B.beam(
      [0.27 * cos(a), 0.133, 0.27 * sin(a)],
      [0.287 * cos(a), 0.415, 0.287 * sin(a)],
      0.047,
      steel,
      M.steel,
    )
  }
}
export function banks(B, k) {
  B.box(0, 0.103, 0, 4.67, 0.113, 3.132, 0x273739, S.cells)
  if (!k) return
  for (let s of bars) {
    B.box(s * 2.311, 0.167, 0, 0.063, 0.083, 3.21, steel, M.steel)
    B.box(0, 0.159, s * 1.573, 4.641, 0.073, 0.071, steel, M.steel)
    B.box(s * 1.886, -0.179, 0, 0.112, 0.527, 0.146, iron, M.iron)
  }
  for (let x = -1.5; x < 2; x++) B.box(x * 0.934, 0.162, 0, 0.042, 0.052, 3.194, bright, M.steel)
  B.box(0.0, 0.162, 0, 4.631, 0.052, 0.041, bright, M.steel)
  if (k < 2) return
  for (let x of [-1, 1]) {
    for (let s of bars) {
      const leg = s > 0 ? 0.716 : 0.276
      B.box(x * 1.812, 0.033 - leg * 0.5, s * 0.989, 0.138, leg, 0.127, lead, M.iron)
    }
    B.box(x * 1.801, 0.019, 0, 0.117, 0.141, 3.191, iron, M.steel)
  }
}
export function rooflight(B, k) {
  B.box(0, 0.273, 0, 4.058, 0.616, 2.439, lead, M.steel)
  for (let s of bars) {
    const edge = s * 1.245
    B.quad(
      [-2.06, 0.574, edge],
      [2.06, 0.574, edge],
      [2.06, 1.198, 0],
      [-2.06, 1.198, 0],
      0xa4bbbd,
      S.skylight,
      4.12,
      1.38,
    )
    B.quad(
      [s * 2.041, 0.563, -1.247],
      [s * 2.041, 0.563, 1.247],
      [s * 2.041, 1.193, 0],
      [s * 2.041, 1.193, 0],
      C.sage,
      M.iron,
    )
    if (k !== 0) {
      for (let i = -3; i <= 3; i++)
        B.beam([i * 0.687, 0.604, edge], [i * 0.687, 1.217, 0], 0.058, steel, M.steel)
      B.box(0, 0.56, edge, 4.171, 0.097, 0.132, steel, M.steel)
    }
  }
  if (k > 0) B.box(0, 1.227, 0, 4.262, 0.067, 0.111, bright, M.steel)
}
export function attic(B, k) {
  B.box(0, 0.716, -0.671, 1.616, 1.787, 1.62, lead, M.steel)
  B.box(0, 0.931, 0.171, 1.243, 1.191, 0.078, 0x566566, S.skylight)
  for (let s of bars) {
    const x = 0.902 * s
    B.quad(
      [x, 1.618, -1.723],
      [x, 1.618, 0.389],
      [0, 2.046, 0.389],
      [0, 2.046, -1.723],
      0x694132,
      M.shingle,
      2.11,
      1.016,
    )
    if (s === 1)
      B.quad(
        [-0.836, 1.617, 0.144],
        [0.836, 1.617, 0.144],
        [0.0, 2.037, 0.144],
        [0.0, 2.037, 0.144],
        C.steel,
        M.iron,
      )
    if (!k) continue
    B.box(x, 1.607, -0.679, 0.095, 0.083, 2.26, lead, M.iron)
    B.beam([x, 1.609, 0.368], [0, 2.026, 0.368], 0.087, C.stone, M.lime)
    B.box(0.658 * s, 0.931, 0.246, 0.088, 1.346, 0.113, ceramic, M.lime)
  }
  if (k > 0) {
    B.box(0, 0.92, 0.236, 0.054, 1.16, 0.062, ceramic, M.lime)
    B.box(0, 0.98, 0.236, 1.338, 0.057, 0.058, ceramic, M.lime)
    B.box(0, 0.341, 0.276, 1.493, 0.079, 0.206, ceramic, M.lime)
  }
}

// A chilled water unit with banks of top-discharge fans. The close
// version has spiral guards, access handles and exposed copper tails.
function chiller(B, k, n) {
  const w = n === 1 ? 1.771 : 4.937,
    d = n === 1 ? 1.384 : 1.942
  const h = n === 1 ? 1.011 : 1.528
  B.box(0, h * 0.5, 0, w, h, d, aluminium, M.steel)
  if (k === 0) {
    B.box(0, h + 0.041, 0, w * 0.753, 0.091, d * 0.68, iron, M.iron)
    return
  }
  for (let side of bars) {
    B.box(0, h * 0.52, d * 0.5 * side, w * 0.937, h * 0.713, 0.037, lead, S.louver)
    B.box(0, 0.067, d * 0.393 * side, w + 0.164, 0.173, 0.211, iron, M.iron)
    for (let i = 0; i <= n; i++)
      B.box(w * (i / n - 0.5), h * 0.5, d * 0.5 * side, 0.09, h, 0.071, bright, M.steel)
  }
  for (let i = 0; i < n; i++) {
    const x = w * ((i + 0.5) / n - 0.5),
      r = n === 1 ? 0.541 : 0.712
    const steps = k === 2 ? 28 : 12
    B.tube(x, h - 0.016, 0, r, 0.139, steel, M.steel, steps)
    B.tube(x, h + 0.117, 0, r * 0.917, 0.014, dark, M.iron, steps)
    B.tube(x, h + 0.121, 0, r * 0.193, 0.073, mild, M.iron, steps)
    if (k === 1) continue
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5
      const p = (t, z) => [x + r * t * cos(a) - z * sin(a), h + 0.136, r * t * sin(a) + z * cos(a)]
      B.quad(p(0.147, 0.003), p(0.719, 0.234), p(0.821, 0.117), p(0.197, -0.118), lead, M.steel)
    }
    for (let j = 1; j <= 4; j++)
      turned(
        B,
        x,
        h + 0.15,
        0,
        [
          [j * r * 0.2 - 0.012, 0],
          [j * r * 0.2, 0.014],
          [j * r * 0.2 + 0.012, 0],
        ],
        steel,
        M.steel,
        24,
      )
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8
      B.beam([x, h + 0.184, 0], [x + cos(a) * r, h + 0.172, sin(a) * r], 0.019, iron, M.iron)
    }
    B.box(x, h * 0.512, -d * 0.5 - 0.047, 0.162, 0.297, 0.054, 0xb38538, M.paint)
  }
  if (k < 2) return
  for (let side of bars) {
    const z = 0.34 * side
    pipe(
      B,
      [
        [w * 0.5, h * 0.667, z],
        [w * 0.5 + 0.094, h * 0.667, z],
        [w * 0.5 + 0.151, h * 0.591, z],
        [w * 0.5 + 0.151, 0.213, z],
        [w * 0.5 + 0.221, 0.161, z],
        [w * 0.5 + 0.331, 0.161, z],
        [w * 0.5 + 0.347, 0.043, z],
      ],
      0.042,
      0xa26342,
      M.copper,
      8,
    )
    B.box(w * 0.5 + 0.345, 0.053, z, 0.232, 0.106, 0.19, steel, M.steel)
  }
  B.box(-w * 0.5, h * 0.658, 0, 0.054, 0.411, 0.581, 0xb0aea3, M.steel)
  B.box(-w * 0.5 - 0.027, h * 0.72, 0.177, 0.046, 0.031, 0.091, C.red, M.paint)
}
export const fan = (B, k) => chiller(B, k, 1)
export const condenser = (B, k) => chiller(B, k, 3)
export function bus(B, k) {
  B.box(0, 0.714, 0, 2.19, 1.493, 1.704, steel, M.iron)
  B.box(0, 1.471, 0, 2.332, 0.153, 1.813, C.sage, M.steel)
  if (!k) return
  for (let s of bars) {
    B.box(0.52 * s, 0.781, 0.861, 0.981, 1.243, 0.07, bright, M.steel)
    B.box(0.52 * s, 1.186, 0.898, 0.832, 0.292, 0.038, iron, S.louver)
    B.box(0.144 * s, 0.717, 0.94, 0.058, 0.276, 0.062, iron, M.iron)
    B.box(s * 0.529, 0.083, 0, 0.289, 0.17, 1.819, lead, M.steel)
    if (k === 2) B.box(0.549 * s, 0.68, 0.916, 0.26, 0.169, 0.024, C.brass, M.brass)
  }
}
export function liftRoom(B, k) {
  B.box(0, 1.589, 0, 4.306, 3.182, 3.348, 0x876753, S.stack)
  B.box(0, 3.244, 0, 4.583, 0.235, 3.545, lead, M.steel)
  if (!k) return
  B.box(0, 2.991, 0, 4.426, 0.143, 3.483, C.stone, M.lime)
  B.box(0.727, 1.184, 1.722, 1.452, 2.376, 0.181, dark, M.steel)
  B.box(0.727, 1.142, 1.804, 1.36, 2.301, 0.082, lead, M.steel)
  B.box(0.159, 1.232, 1.885, 0.209, 0.061, 0.118, bright, M.steel)
  B.box(-1.014, 1.9, 1.719, 1.212, 0.936, 0.145, iron, S.louver)
  B.box(0.717, 2.513, 1.741, 0.632, 0.147, 0.146, C.warm, M.bulb)
  B.box(0, 0.103, 0, 4.468, 0.237, 3.421, 0x605957, M.block)
  if (k < 2) return
  for (let i = 0; i < 12; i++) B.box(-2.378, 0.371 + i * 0.259, 0.093, 0.046, 0.045, 0.731, steel, M.iron)
  for (let s of bars) {
    let z = 0.093 + s * 0.343
    pipe(
      B,
      [
        [-2.36, 0.117, z],
        [-2.36, 3.708, z],
        [-2.341, 3.803, z],
        [-2.248, 3.867, z],
        [-2.065, 3.867, z],
        [-1.941, 3.783, z],
        [-1.926, 3.298, z],
      ],
      0.036,
      iron,
      M.iron,
      8,
    )
    for (let y of [0.44, 2.91]) B.box(-2.261, y, z, 0.242, 0.077, 0.077, steel, M.iron)
  }
  B.tube(1, 3.334, -0.618, 0.396, 0.357, steel, M.steel, 12)
  B.tube(1, 3.728, -0.618, 0.474, 0.118, steel, M.steel, 12, 0.346)
}

// An elevated timber tank. A working city needs somewhere to keep
// a reserve of clean water above the roof of each apartment block.
export function cistern(B, k) {
  const height = 2.104
  const n = k === 2 ? 38 : k === 1 ? 18 : 10
  if (!k) {
    B.tube(0, 0.0, 0, 1.153, height, iron, M.iron, 6)
    B.tube(0, height, 0, 1.993, 3.966, 0x846344, M.wood, n)
    B.tube(0, height + 3.966, 0, 2.21, 1.11, 0x556261, M.iron, n, 0.144)
    return
  }
  for (let x of bars)
    for (let z of bars) {
      B.box(x * 1.283, 1.081, z * 1.283, 0.177, 2.148, 0.177, lead, M.iron)
      B.beam([x * 1.283, 0.097, z * 1.283], [-x * 1.283, 1.911, z * 1.283], 0.088, lead, M.iron)
      B.beam([x * 1.283, 0.097, z * 1.283], [x * 1.283, 1.911, -z * 1.283], 0.088, lead, M.iron)
    }
  for (let i = 0; i < 4; i++) B.box(-1.898 + i * 1.256, 2.021, 0, 0.236, 0.29, 3.778, lead, M.iron)
  B.tube(0, 0.001, 0, 0.211, 2.177, iron, M.iron, 12)
  B.tube(0, 2.08, 0, 2.067, 4.054, 0x906944, S.staves, n)
  B.tube(0, 6.121, 0, 2.273, 1.13, C.sage, M.iron, n, 0.152)
  B.tube(0, 7.201, 0, 0.173, 0.341, steel, M.steel, 14)
  B.tube(0, 7.536, 0, 0.243, 0.093, lead, M.iron, 13, 0.102)
  for (let y of [2.27, 2.72, 3.26, 3.93, 4.56, 5.331, 5.961])
    turned(
      B,
      0,
      y,
      0,
      [
        [2.059, 0],
        [2.119, 0.009],
        [2.119, 0.073],
        [2.059, 0.08],
      ],
      iron,
      M.iron,
      n,
    )
  if (k < 2) return
  for (let i = 0; i < 18; i++) {
    const a = (i * tau) / 18
    B.beam(
      [cos(a) * 0.132, 7.248, sin(a) * 0.132],
      [cos(a) * 2.247, 6.151, sin(a) * 2.247],
      0.039,
      steel,
      M.steel,
    )
  }
  for (let i = 0; i < 19; i++) B.box(0.0, 0.291 + i * 0.301, 2.276, 0.696, 0.04, 0.048, steel, M.steel)
  for (let s of bars) B.box(s * 0.346, 3.247, 2.267, 0.053, 6.488, 0.061, lead, M.iron)
  for (let y of [2.436, 3.313, 4.288, 5.297, 5.995])
    for (let s of bars) B.box(s * 0.351, y, 2.079, 0.061, 0.071, 0.44, lead, M.iron)
}
export function dishes(B, k) {
  B.box(0, 0.093, 0, 2.116, 0.224, 1.522, lead, M.steel)
  for (let s of bars) B.box(0.871 * s, 0.172, 0.0, 0.238, 0.269, 1.776, steel, M.steel)
  B.tube(0, 0.171, 0, 0.157, 2.329, steel, M.steel, k === 1 ? 10 : 16)
  for (let s of bars) {
    const y = s < 0 ? 1.437 : 2.086
    pivot(B, s * 0.481, y, 0.187, s * 0.586, () => {
      B.box(0, 0, -0.108, 1.187, 0.109, 0.133, lead, M.iron)
      // A shallow receiving dish with an offset feed.
      const n = k === 1 ? 12 : 28
      const shape = (r, a) => [
        cos(a) * r,
        0.911 * r * sin(a) + 0.423 * r * r,
        0.601 * r * r - 0.526 * r * sin(a),
      ]
      for (let i = 0; i < n; i++) {
        let a = (i * tau) / n,
          b = ((i + 1) * tau) / n
        for (let j = 0; j < 3; j++) {
          const r = (0.598 * j) / 3,
            q = (0.598 * (j + 1)) / 3
          B.quad(shape(r, a), shape(r, b), shape(q, b), shape(q, a), ceramic, M.steel)
        }
        if (k === 2) B.beam(shape(0.603, a), shape(0.603, b), 0.026, mild, M.iron)
      }
      B.beam([0, -0.43, 0.127], [0.014, 0.116, 0.571], 0.037, steel, M.steel)
      B.box(0.018, 0.12, 0.576, 0.143, 0.102, 0.161, iron, M.iron)
    })
  }
  B.tube(0, 2.295, 0, 0.061, 2.043, iron, M.iron, 8, 0.032)
  if (k === 2)
    for (let i = 0; i < 5; i++)
      B.box(0, 3.613 + i * 0.157, 0, 0.857 - 0.048 * i, 0.025, 0.034, bright, M.steel)
}
export function garden(B, k) {
  B.box(0, 0.041, 0, 6.493, 0.151, 3.018, 0x82654c, M.wood)
  B.box(0, 0.417, -0.983, 6.291, 0.69, 0.956, 0x82503c, M.wood)
  B.box(0, 0.764, -0.983, 6.174, 0.021, 0.893, 0x3a3022, M.dirt)
  if (!k) return
  for (let i = -2; i <= 2; i++) {
    B.box(1.367 * i, 0.432, -0.487, 0.089, 0.644, 0.053, lead, M.iron)
    if (k === 2)
      for (let y of [0.192, 0.676]) B.tube(1.367 * i, y, -0.459, 0.02, 0.051, C.brass, M.brass, 6)
  }
  for (let s of bars) {
    B.box(0, 0.753, -0.983 + s * 0.465, 6.391, 0.124, 0.091, C.teak, M.wood)
    B.box(s * 3.123, 0.753, -0.983, 0.112, 0.124, 0.878, C.teak, M.wood)
  }
  for (let s of bars) {
    B.box(0, 0.541, s * 0.151 + 0.531, 4.047, 0.137, 0.28, 0x935e38, M.wood)
    B.box(s * 1.62, 0.261, 0.531, 0.238, 0.419, 0.64, iron, M.steel)
  }
}
