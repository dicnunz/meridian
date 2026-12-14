import { C, M, disc, remap } from '../../bell/iron.js'
import { pivot } from '../../craft.js'
import { S } from '../patina.js'
import { board, panelUV } from '../engraving.js'
import { dawnPlates as signs } from './graphics.js'
const { PI, sin, cos } = Math
const both = [-1, 1],
  tau = 2 * PI
const foam = 0xf7e9d1,
  rail = 0x443931,
  iron = 0x293332,
  steel = 0xa9b2ad,
  leaf = 0x1b4943,
  light = 0xffd194,
  timber = 0x975531,
  brass = 0xc29047,
  bronze = 0x81592e,
  midnight = 0x101718,
  lime = 0x9bb59a
function indicator(B, x, y, z, w) {
  const h = w / 2
  B.box(x, y, z, w + 0.092, h + 0.09, 0.086, brass, M.brass)
  B.box(x, y, z + 0.046, w + 0.044, h + 0.046, 0.029, midnight, M.iron)
  board(B, signs.height, x, y, z + 0.064, w, h, true)
  for (let [u, left, right, k, n] of [
    [0.194, 0, 2, 0.201, 0],
    [0.499, 2, 5, 0.246, 0],
    [0.815, 5, 6, 0.136, 0],
  ]) {
    const center = x + (u - 0.5) * w
    const a = center - k * w * 0.5,
      b = center + k * w * 0.5
    const low = y - 0.268 * h,
      high = low + 0.296 * h
    const d = z + 0.068
    B.quad([a, low, d], [b, low, d], [b, high, d], [a, high, d], 0xffffff, S.dashboard)
    remap(B, left / 6, 0, right / 6, 0, right / 6, 1, left / 6, 1)
  }
  for (let a of both)
    for (let b of both)
      disc(B, x + a * (w * 0.5 + 0.022), y + b * (h * 0.5 + 0.022), z + 0.049, 0.008, midnight, M.iron, 8)
}
// The two opposite ends have independent glazed doors. A car can
// approach from below or above with a view through to the landing.
export function carriage(B, G) {
  B.box(0, -0.261, 0, 3.062, 0.487, 3.933, leaf, M.paint)
  B.box(0, -0.174, 0, 3.079, 0.089, 3.951, brass, M.brass)
  B.box(0, -0.07, 0, 3.041, 0.129, 3.931, 0x483426, S.woodcut)
  for (let i = 0; i < 14; i++)
    B.box((i - 6.5) * 0.213, -0.019, 0, 0.209, 0.037, 3.807, i % 3 ? 0x815132 : 0x895938, S.woodcut)
  const a = 0.957
  B.quad([-a, 0.004, a], [a, 0.004, a], [a, 0.004, -a], [-a, 0.004, -a], 0xffffff, S.city)
  panelUV(B, signs.floor, 2, 2)
  B.box(0.0, 3.232, 0, 3.133, 0.41, 4.091, iron, M.iron)
  B.box(0.0, 3.119, 0, 3.142, 0.031, 4.107, brass, M.brass)
  B.box(0.0, 3.002, 0, 3.063, 0.127, 4.014, leaf, M.paint)
  B.box(0.0, 2.931, 0.0, 2.963, 0.027, 3.771, 0xe2d6b7, M.lime)
  B.box(0.0, 2.892, 0, 1.765, 0.062, 2.737, bronze, M.brass)
  B.box(0.0, 2.851, 0, 1.65, 0.026, 2.641, 0xffd39a, M.emissive)
  for (let i = -3; i <= 3; i++) B.box(0, 2.834, i * 0.371, 1.686, 0.03, 0.027, 0x654c32, M.iron)
  for (let s of both) B.box(0.487 * s, 2.834, 0, 0.029, 0.03, 2.706, rail, M.iron)
  for (let s of both) {
    const z = 1.963 * s
    // The side frame is cut out for the clear sheets.
    for (let x of [-0.868, 0.868]) {
      B.box(x, 3.524, z * 0.84, 0.428, 0.193, 0.508, rail, M.iron)
      for (let dz of [-0.06, 0.06]) B.tube(x, 3.601, z * 0.84 + dz, 0.047, 0.252, steel, M.steel, 12)
    }
    for (let t of both) {
      const x = 1.404 * t
      B.box(x, 1.516, z, 0.181, 3.179, 0.218, leaf, M.paint)
      B.box(x, 1.494, z - 0.116 * s, 0.119, 3.196, 0.05, brass, M.brass)
      B.box(x, 1.558, z - 0.146 * s, 0.074, 3.09, 0.017, timber, S.woodcut)
      B.box(x, 1.428, z + 0.115 * s, 0.092, 2.661, 0.058, brass, M.brass)
      const y = 2.773
      B.box(x, 2.822, z - 0.161 * s, 0.186, 0.228, 0.054, bronze, M.brass)
      B.box(x, 2.768, z - 0.191 * s, 0.121, 0.118, 0.044, C.lamp, M.emissive)
      B.box(x, 1.502, t * 0.009 + 1.879 * s, 0.132, 0.414, 0.312, iron, M.iron)
      for (let k = 0; k < 3; k++)
        B.box(x, 1.463 + k * 0.087, 1.714 * s, 0.097, 0.022, 0.017, brass, M.brass)
      if (t === 1) B.box(0.0, 0.018, s * 1.794, 2.897, 0.036, 0.032, brass, M.brass)
    }
    B.box(0, 0.235, z - 0.023 * s, 2.853, 0.513, 0.136, timber, S.woodcut)
    B.box(0, 0.471, z - 0.05 * s, 2.847, 0.059, 0.138, brass, M.brass)
    B.box(0, 0.066, z - 0.085 * s, 2.783, 0.104, 0.107, iron, M.iron)
    B.box(0, 2.761, z - 0.044 * s, 2.81, 0.336, 0.143, leaf, M.paint)
    for (let k = 0; k < 11; k++)
      B.box((k - 5) * 0.241, 2.74, z - 0.123 * s, 0.19, 0.026, 0.011, midnight, M.iron)
    B.box(0, 2.571, z - 0.053 * s, 2.81, 0.046, 0.174, brass, M.brass)
    B.box(0, 2.547, z - 0.091 * s, 2.668, 0.019, 0.083, light, M.emissive)
    const d = z - 0.044 * s
    G.quad(
      [-1.34, 0.459, d],
      [1.34, 0.459, d],
      [1.34, 2.586, d],
      [-1.34, 2.586, d],
      0xffffff,
      0,
      2.68,
      2.127,
    )
    for (let t of [-1, 0, 1]) {
      const x = t * 1.123
      B.box(x, 1.107, z - 0.16 * s, 0.05, 0.128, 0.321, bronze, M.brass)
      B.box(x, 1.153, z - 0.271 * s, 0.141, 0.041, 0.231, rail, M.steel)
    }
    let near = z - 0.288 * s
    B.box(0.0, 1.204, near, 2.714, 0.093, 0.143, timber, S.woodcut)
    B.box(0.0, 1.242, near, 2.724, 0.022, 0.155, brass, M.brass)
    B.box(0.0, 1.174, near - 0.073 * s, 2.628, 0.014, 0.013, C.lamp, M.emissive)
    if (s === 1) pivot(B, 0, 0.273, 1.855, PI, () => board(B, signs.cab, 0, 0, 0.018, 0.64, 0.315))
    else pivot(B, 0, 0.273, -1.855, 0, () => board(B, signs.cab, 0, 0, 0.018, 0.64, 0.315))
  }
  // Opposed sliding thresholds. One slim indicator is readable
  // from either side of the passenger, including in the rain.
  for (let s of both) {
    pivot(B, 1.441 * s, 0, 0, (-s * PI) / 2, () => {
      for (let t of both) {
        B.box(t * 1.752, 1.526, 0.013, 0.418, 2.984, 0.139, leaf, M.paint)
        B.box(t * 1.478, 1.44, 0.028, 0.148, 2.905, 0.081, bronze, M.brass)
        B.box(t * 1.366, 1.45, 0.043, 0.108, 2.918, 0.057, brass, M.brass)
        B.box(t * 1.386, 0.832, 0.087, 0.342, 0.079, 0.086, C.maple, S.woodcut)
        B.box(t * 1.686, 1.692, 0.101, 0.268, 1.462, 0.113, iron, M.iron)
        for (let y of [1.187, 1.457]) {
          disc(B, t * 1.686, y, 0.168, 0.083, brass, M.brass, 18)
          disc(B, t * 1.686, y, 0.173, 0.062, night, M.iron, 14)
          disc(B, t * 1.686, y, 0.177, 0.036, y < 1.2 ? 0xfab03d : 0x80e5d4, M.emissive, 16)
        }
        board(B, signs.emblem, t * 1.686, 1.991, 0.176, 0.236, 0.242, true)
        if (t === 1) B.box(0, 0.008, 0.0, 3.243, 0.031, 0.163, steel, M.steel)
        B.box(0.0, 0.025, t * 0.042, 2.79, 0.006, 0.013, midnight, M.iron)
        B.box(t * 1.236, 2.755, 0.061, 0.171, 0.117, 0.077, brass, M.brass)
        B.box(t * 1.236, 2.741, 0.104, 0.138, 0.076, 0.047, C.lamp, M.emissive)
      }
      B.box(0, 2.734, 0.0, 3.804, 0.434, 0.147, leaf, M.paint)
      B.box(0, 2.516, 0, 3.713, 0.043, 0.161, brass, M.brass)
      indicator(B, -0.027, 2.716, 0.131, 0.712)
    })
    for (let t of both) {
      const x = 1.414 * s,
        z = 1.277 * t
      G.quad(
        [x, 0.023, z],
        [x, 0.023, 1.717 * t],
        [x, 2.518, 1.717 * t],
        [x, 2.518, z],
        0xffffff,
        0,
        0.44,
        2.49,
      )
    }
  }
}
const night = 0x112423
// A plug with glass in the centre and a timber kick plate below.
export function slide(B, G) {
  for (let i of both) {
    const side = i * 0.454
    B.box(0, 1.256, side, 0.042, 2.509, 0.017, brass, M.brass)
    B.box(0.0, 1.232, side * 0.978, 0.039, 2.437, 0.006, iron, M.iron)
  }
  B.box(0, 0.128, 0, 0.067, 0.242, 0.883, leaf, M.paint)
  B.box(0, 0.246, 0, 0.069, 0.028, 0.877, brass, M.brass)
  B.box(0.0, 2.388, 0, 0.067, 0.241, 0.889, leaf, M.paint)
  B.box(0.0, 2.254, 0, 0.068, 0.031, 0.902, brass, M.brass)
  for (let t of both) {
    B.box(0.039 * t, 1.057, 0, 0.019, 0.067, 0.83, bronze, M.brass)
    B.box(0.044 * t, 1.085, 0, 0.031, 0.03, 0.831, brass, M.brass)
    for (let j = 0; j < 5; j++)
      B.box(0.031 * t, 1.362, (j - 2) * 0.163, 0.009, 0.023, 0.055, C.ivory, M.bone)
  }
  G.quad(
    [0, 0.177, -0.451],
    [0, 0.177, 0.451],
    [0, 2.387, 0.451],
    [0, 2.387, -0.451],
    0xffffff,
    0,
    0.878,
    2.21,
  )
}
