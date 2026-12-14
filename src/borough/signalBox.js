import { C, M, disc, arc, plate, jewel, spline, tau } from '../bell/iron.js'
import { pivot, bevel, turned, pipe } from '../craft.js'
import { S } from './patina.js'
const { sin, cos, PI } = Math
const stripe = 0xe1a22d,
  green = 0x233e3d,
  visor = 0x202827,
  boot = 0x13201f
export function collar(B, x, y, z, r, h, n = 12, t = green, m = M.iron) {
  B.tube(x, y, z, r, h, t, m, n)
}
export function plinth(B, k, wide = false) {
  const r = wide ? 0.183 : 0.134
  let H = wide ? 0.813 : 0.546
  if (k === 0) {
    B.box(0, (H - 0.145) / 2, 0, r * 1.82, H + 0.145, r * 1.82, C.iron, M.iron)
    return
  }
  if (k === 1) {
    B.tube(0, -0.173, 0, r * 1.19, H + 0.173, green, M.iron, 7, r * 0.69)
    B.tube(0, H - 0.061, 0, r * 0.81, 0.069, C.mould, M.brass, 7)
    return
  }
  B.tube(0, -0.137, 0, r * 1.235, 0.184, C.steel, M.concrete, 13)
  turned(
    B,
    0,
    0.018,
    0,
    [
      [r * 1.18, 0],
      [r * 1.19, 0.046],
      [r * 1.08, 0.073],
      [r * 1.039, 0.107],
      [r, 0.133],
      [r * 0.96, 0.165],
      [r * 0.876, 0.178],
      [r * 0.869, H - 0.164],
      [r * 0.83, H - 0.114],
      [r * 0.671, H - 0.067],
      [r * 0.613, H],
    ],
    green,
    M.iron,
    14,
  )
  collar(B, 0, 0.186, 0, r * 0.951, 0.019, 13, C.mould, M.brass)
  collar(B, 0, H - 0.101, 0, r * 0.828, 0.021, 13, C.brass, M.brass)
  for (let j = 0; j < 6; j++) {
    let a = (tau * j) / 6
    collar(B, r * sin(a) * 1.07, 0.063, r * cos(a) * 1.07, 0.022, 0.021, 6, C.steel, M.steel)
  }
  for (let j = 0; j < 12; j++) {
    let a = (tau * j) / 12
    B.tube(r * sin(a) * 0.842, 0.228, r * cos(a) * 0.842, 0.014, H - 0.423, C.rail, M.iron, 5)
  }
  plate(B, 0, 0.315, r * 0.908, 0.127, 0.104, C.stone, S.foundry)
}
function nameSign(B, k, x, y, z, m) {
  const w = 2.026,
    h = 0.459
  B.box(x, y, z, w, h, 0.056, C.steel, M.steel)
  plate(B, x, y, z + 0.029, w, h, C.cream, m)
  if (k === 2) {
    for (let j of [-1, 1]) {
      B.box(x, y + j * (h * 0.5 + 0.004), z, w + 0.021, 0.013, 0.067, C.mould, M.brass)
      disc(B, x + j * 0.951, y, z + 0.031, 0.012, C.steel, M.steel, 8)
    }
  }
}
export function mast(B, k) {
  plinth(B, k, true)
  if (k === 0) {
    B.box(0, 3.59, 0, 0.19, 6.543, 0.183, green, M.iron)
    B.box(-0.371, 3.72, -0.141, 0.731, 0.082, 0.092, green, M.iron)
    B.box(-1.162, 5.411, 0.031, 2.012, 0.457, 0.074, C.tide, M.iron)
    B.box(-1.162, 5.956, 0.017, 0.062, 0.589, 0.061, green, M.iron)
    return
  }
  const n = k === 2 ? 14 : 7
  B.tube(0, 0.532, 0, 0.121, 6.299, green, M.iron, n, 0.081)
  for (let y of [3.111, 5.836, 6.72]) collar(B, 0, y, 0, 0.134, 0.061, n, C.mould, M.brass)
  B.box(-0.259, 3.744, -0.165, 0.566, 0.082, 0.086, green, M.iron)
  B.box(-0.054, 3.744, -0.092, 0.078, 0.092, 0.151, green, M.iron)
  for (let x of [-0.479, -1.779]) B.box(x, 5.777, -0.031, 0.048, 0.931, 0.042, C.rail, M.steel)
  nameSign(B, k, -1.163, 5.432, 0.091, S.cross)
  pivot(B, 0.122, 4.642, 0, PI * 0.5, () => nameSign(B, k, 0, 0, 0, S.name))
  pivot(B, -0.121, 4.642, 0, -PI * 0.5, () => nameSign(B, k, 0, 0, 0, S.name))
  // Two service boxes and the small night light under the mast-arm.
  B.box(0.144, 1.47, 0.045, 0.197, 0.785, 0.276, C.rail, M.paint)
  B.box(-1.146, 6.165, 0.041, 0.452, 0.137, 0.36, C.rail, M.iron)
  B.box(-1.146, 6.081, 0.041, 0.401, 0.037, 0.291, C.light, M.bulb)
  if (k === 2) {
    B.tube(0, 6.728, 0, 0.117, 0.172, green, M.iron, 16, 0.018)
    jewel(B, 0, 6.91, 0, 0.069, 0.093, C.mould, M.brass, 10, 6)
    for (let j of [2.151, 4.572, 4.725, 5.641, 6.179]) {
      collar(B, 0, j, 0, 0.13, 0.044, 16, C.steel, M.steel)
      B.box(0, j + 0.024, 0.131, 0.036, 0.041, 0.034, C.mould, M.brass)
    }
    B.box(0.247, 1.479, 0.045, 0.011, 0.74, 0.251, 0x374745, M.paint)
    for (let y of [1.172, 1.801]) B.box(0.249, y, 0.047, 0.037, 0.022, 0.049, C.steel, M.steel)
    B.box(0.143, 1.321, 0.193, 0.137, 0.198, 0.008, C.black, M.rubber)
    for (let j = 0; j < 7; j++) B.box(0.143, 1.242 + 0.025 * j, 0.198, 0.117, 0.015, 0.012, C.rail, M.iron)
    pipe(
      B,
      [
        [0.069, 0.422, -0.066],
        [0.122, 0.482, -0.089],
        [0.129, 0.699, -0.111],
        [0.133, 0.95, -0.113],
        [0.137, 1.08, -0.066],
        [0.137, 1.11, -0.048],
      ],
      0.022,
      C.black,
      M.rubber,
      8,
    )
    pipe(
      B,
      [
        [0.063, 0.397, 0.076],
        [0.092, 0.512, 0.111],
        [0.109, 0.84, 0.143],
        [0.121, 1.103, 0.123],
      ],
      0.021,
      C.steel,
      M.steel,
      8,
    )
  }
}
export function arm(B, k) {
  B.box(-0.5, 6.247, 0, 1, 0.132, 0.126, C.iron, M.iron)
  if (k >= 1) {
    B.beam([0, 6.754, 0], [-0.984, 6.288, 0], 0.037, C.rail, M.iron)
    B.box(-0.512, 6.31, 0.026, 0.021, 0.295, 0.024, C.mould, M.steel)
  }
  if (k === 2) {
    B.box(-0.501, 6.232, -0.072, 1, 0.035, 0.019, C.black, M.rubber)
    B.box(-0.972, 6.25, 0, 0.041, 0.145, 0.147, C.mould, M.brass)
    B.box(-0.132, 6.31, -0.021, 0.033, 0.36, 0.032, C.steel, M.steel)
  }
}
export function head(B, k) {
  if (k === 0) {
    B.box(0, 0.021, -0.027, 0.447, 1.245, 0.27, visor, M.iron)
    B.box(0, 0.692, -0.09, 0.088, 0.423, 0.094, visor, M.iron)
    for (let i = 0; i < 3; i++) disc(B, 0, 0.369 * (1 - i), 0.119, 0.146, C.light, S.red + i, 7)
    return
  }
  B.box(0, 0.68, -0.117, 0.081, 0.415, 0.082, visor, M.iron)
  B.box(0, 0, -0.11, 0.472, 1.213, 0.062, stripe, M.paint)
  B.box(0, 0, -0.026, 0.418, 1.172, 0.18, 0x273431, M.iron)
  if (k === 2) {
    B.box(0, 0.783, -0.04, 0.161, 0.108, 0.128, C.rail, M.iron)
    B.box(0, -0.034, -0.159, 0.271, 1.052, 0.067, 0x222e2a, M.paint)
    for (let i of [-1, 1]) {
      B.box(i * 0.209, 0, -0.017, 0.019, 1.16, 0.191, C.mould, M.iron)
      for (let j of [-1, 1]) disc(B, i * 0.182, 0.542 * j, 0.069, 0.011, C.steel, M.steel, 7)
    }
  }
  for (let i = 0; i < 3; i++) {
    let y = (1 - i) * 0.371
    if (k === 2) {
      B.box(0, y, 0.072, 0.376, 0.365, 0.047, boot, M.iron)
      arc(B, 0, y, 0.108, 0.16, 0.16, 0.029, 0.032, -PI, PI, 0x242724, M.rubber, 18)
      arc(B, 0, y, 0.192, 0.163, 0.163, 0.013, 0.192, -1.414, 1.414, visor, M.iron, 13)
      arc(B, 0, y, 0.286, 0.163, 0.163, 0.016, 0.013, -1.414, 1.414, C.rail, M.iron, 13)
      for (let z of [-1, 1]) {
        B.box(z * 0.189, y, 0.087, 0.031, 0.126, 0.034, C.mould, M.iron)
        B.box(z * 0.193, y + 0.042, 0.109, 0.023, 0.018, 0.011, C.steel, M.steel)
      }
    } else B.box(0, y + 0.157, 0.143, 0.312, 0.021, 0.157, visor, M.iron)
    disc(B, 0, y, k === 2 ? 0.121 : 0.078, 0.141, C.light, S.red + i, k === 2 ? 19 : 10)
  }
}
export function lowPost(B, k) {
  if (k === 0) {
    B.box(0, 1.473, 0, 0.147, 3.21, 0.15, green, M.iron)
    return
  }
  plinth(B, k)
  B.tube(0, 0.403, 0, 0.079, 2.748, green, M.iron, k === 2 ? 12 : 7, 0.058)
  if (k === 2) {
    collar(B, 0, 3.036, 0, 0.09, 0.043, 14, C.mould, M.brass)
    jewel(B, 0, 3.168, 0, 0.079, 0.101, C.rail, M.iron)
  }
}
export function pedestrian(B, k) {
  const y = 2.746
  B.box(0, y, -0.037, 0.746, 0.462, 0.211, 0xf6b336, M.paint)
  B.box(0, y, 0.052, 0.701, 0.421, 0.083, 0x15221f, M.iron)
  B.box(0, y + 0.218, 0.114, 0.761, 0.034, 0.23, visor, M.iron)
  B.box(0, y, -0.137, 0.121, 0.145, 0.116, green, M.iron)
  plate(B, -0.144, y, 0.096, 0.366, 0.362, C.ivory, S.pedestrian)
  for (let j = 0; j < 2; j++) plate(B, 0.114 + j * 0.127, y, 0.096, 0.151, 0.249, C.ivory, S.tens + j)
  if (k === 0) return
  B.box(0, 1.222, -0.096, 0.178, 0.426, 0.121, 0xecaf31, M.paint)
  plate(B, 0, 1.321, -0.033, 0.168, 0.179, C.cream, S.push)
  disc(B, 0, 1.145, -0.024, 0.061, C.black, M.rubber, 13)
  disc(B, 0, 1.145, -0.021, 0.034, C.steel, M.steel, 12)
  if (k === 2) {
    for (let t of [1.123, 1.366, 2.613, 2.872]) {
      B.box(0, t, -0.145, 0.151, 0.04, 0.148, C.rail, M.steel)
    }
    for (let j of [-1, 1]) {
      B.box(j * 0.353, y, 0.128, 0.021, 0.413, 0.083, visor, M.iron)
      for (let d of [-1, 1]) disc(B, j * 0.34, y + d * 0.19, 0.103, 0.008, C.steel, M.steel, 7)
    }
    arc(B, 0, 1.145, -0.035, 0.04, 0.04, 0.009, 0.038, -PI, PI, C.mould, M.brass, 14)
    B.box(0, 1.052, -0.023, 0.083, 0.007, 0.011, C.orange, M.emissive)
  }
}
export function streetpost(B, k) {
  lowPost(B, k)
  if (k === 0) {
    B.box(0, 2.971, 0.036, 1.917, 0.476, 0.071, C.tide, M.iron)
    return
  }
  nameSign(B, k, 0, 2.963, 0.104, S.cross)
  pivot(B, 0, 2.473, 0, PI * 0.5, () => nameSign(B, k, 0, 0, 0.119, S.name))
  pivot(B, 0, 2.473, 0, -PI * 0.5, () => nameSign(B, k, 0, 0, 0.119, S.name))
  pivot(B, 0, 2.963, 0, PI, () => nameSign(B, k, 0, 0, 0.104, S.cross))
}
export function gate(B, k) {
  plinth(B, k)
  B.tube(0, 0.318, 0, 0.093, 4.366, C.rail, M.iron, k === 2 ? 14 : 6, 0.074)
  let y = 3.216
  B.box(0, y, 0.116, 0.86, 0.251, 0.161, boot, M.iron)
  for (let i = 0; i < 2; i++) {
    let x = 0.235 * (i === 0 ? -1 : 1)
    disc(B, x, y, 0.206, 0.228, boot, M.iron, 18)
    disc(B, x, y, 0.221, 0.144, C.red, S.stopA + i, 16)
    if (k === 2) arc(B, x, y, 0.307, 0.169, 0.168, 0.01, 0.207, -1.473, 1.467, visor, M.iron, 13)
  }
  B.box(0, 4.094, 0.153, 0.899, 0.891, 0.073, green, M.iron)
  plate(B, 0, 4.094, 0.193, 0.885, 0.877, C.cream, S.tram)
  if (k === 2) {
    collar(B, 0, 4.532, 0, 0.09, 0.033, 13, C.steel, M.steel)
    for (let k of [-1, 1]) B.box(0, y + 0.131 * k, 0.021, 0.149, 0.039, 0.214, C.steel, M.steel)
    B.tube(0, 4.69, 0, 0.136, 0.191, C.night, M.iron, 13)
    jewel(B, 0, 4.893, 0, 0.137, 0.047, C.steel, M.steel, 12, 4)
  }
}
