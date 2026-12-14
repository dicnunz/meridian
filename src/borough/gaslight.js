import { C, M, disc, plate, jewel, spline, tau } from '../bell/iron.js'
import { pivot, turned, pipe } from '../craft.js'
import { S } from './patina.js'
import { plinth, collar } from './signalBox.js'
const { PI, sin, cos } = Math
const bronzed = 0x5f5941,
  night = 0x172e2e,
  paint = 0x294544,
  metal = 0x304744
function torch(B, x, y, z, k, root = false) {
  const shade = C.cream
  const r = root ? 0.307 : 0.251
  if (k === 0) {
    B.box(x, y, z, r * 1.659, r * 2.48, r * 1.659, shade, M.bulb)
    B.box(x, y + r * 1.22, z, r * 2.141, 0.106, r * 2.141, paint, M.iron)
    return
  }
  const s = root ? r / 0.251 : 1
  let n = k === 2 ? 14 : 7
  B.tube(x, y - 0.379 * s, z, r * 0.523, 0.687 * s, C.cream, M.bulb, n, r * 0.993)
  B.tube(x, y + 0.291 * s, z, r * 1.181, 0.067 * s, bronzed, M.iron, n)
  B.tube(x, y + 0.354 * s, z, r * 1.094, 0.14 * s, metal, M.iron, n, r * 0.274)
  B.tube(x, y - 0.405 * s, z, r * 0.686, 0.076 * s, paint, M.iron, n)
  if (k < 2) return
  if (root) {
    B.tube(x, y + 0.451 * s, z, r * 0.293, 0.135, paint, M.iron, 11, r * 0.119)
    jewel(B, x, y + 0.657, z, 0.058, 0.097, bronzed, M.brass, 9, 6)
  }
  for (let i = 0; i < 6; i++) {
    let a = (i * PI) / 3
    B.beam(
      [x + sin(a) * r * 0.591, y - 0.352 * s, z + cos(a) * r * 0.591],
      [x + sin(a) * r, y + 0.299 * s, z + cos(a) * r],
      0.024,
      night,
      M.iron,
    )
  }
  for (let t of [
    [-0.293, 0.611],
    [0.17, 0.957],
    [0.211, 0.994],
    [0.37, 1.13],
  ])
    collar(B, x, y + t[0] * s, z, r * t[1], 0.024, n, bronzed, M.brass)
}
export function lamp(B, k) {
  plinth(B, k)
  if (k === 0) {
    B.box(0, 2.112, 0, 0.165, 3.86, 0.165, paint, M.iron)
  } else {
    B.tube(0, 0.415, 0, 0.093, 3.487, paint, M.iron, k === 2 ? 13 : 7, 0.061)
    collar(B, 0, 3.562, 0, 0.111, 0.144, 12, bronzed, M.brass)
    B.tube(0, 3.663, 0, 0.098, 0.15, paint, M.iron, 11, 0.158)
    if (k === 2) {
      B.tube(0, 3.769, 0, 0.216, 0.073, metal, M.iron, 12)
      for (let v of [-1, 1]) {
        spline(
          B,
          [0.049 * v, 3.023, 0],
          [0.433 * v, 3.468, 0],
          [0.395 * v, 3.317, 0],
          [0.153 * v, 3.797, 0],
          0.022,
          paint,
          M.iron,
          7,
          5,
        )
        jewel(B, 0.263 * v, 3.389, 0, 0.061, 0.083, bronzed, M.brass, 9, 4)
      }
      for (let y of [0.876, 0.949, 1.961, 2.821, 2.985, 3.226])
        collar(B, 0, y, 0, 0.104, 0.036, 12, C.mould, M.brass)
    }
  }
  torch(B, 0, 4.269, 0, k, true)
}
export function swan(B, k) {
  plinth(B, k, true)
  if (k === 0) {
    B.box(0, 4.308, 0, 0.212, 8.218, 0.212, paint, M.iron)
    B.beam([0, 7.861, 0.007], [0, 8.549, 1.814], 0.137, metal, M.iron)
    B.beam([0, 8.549, 1.814], [0, 8.21, 2.68], 0.126, metal, M.iron)
    B.beam([0, 8.21, 2.68], [0, 7.611, 2.68], 0.089, metal, M.iron)
    B.box(0, 7.51, 2.68, 0.523, 0.263, 0.741, C.light, M.bulb)
    B.beam([0, 4.169, 0], [0, 4.67, -1.05], 0.091, metal, M.iron)
    torch(B, 0, 4.169, -1.051, k)
    return
  }
  let n = k === 2 ? 13 : 7
  B.tube(0, 0.589, 0, 0.113, 7.601, paint, M.iron, n, 0.072)
  B.tube(0, 8.14, 0, 0.111, 0.311, C.iron, M.iron, n, 0.051)
  // One curved arm above the carriageway, another to the shop side.
  spline(
    B,
    [0, 7.87, 0.047],
    [0, 8.519, 1.127],
    [0, 9.16, 2.65],
    [0, 8.03, 2.68],
    0.071,
    paint,
    M.iron,
    k === 2 ? 16 : 6,
    k === 2 ? 8 : 5,
  )
  spline(
    B,
    [0, 6.617, 0.065],
    [0, 7.629, 0.934],
    [0, 8.059, 1.256],
    [0, 8.512, 2.13],
    0.044,
    metal,
    M.iron,
    k === 2 ? 10 : 4,
    5,
  )
  B.tube(0, 7.75, 2.68, 0.052, 0.36, C.mould, M.brass, n)
  B.tube(0, 7.56, 2.68, 0.453, 0.213, night, M.iron, n, 0.096)
  B.tube(0, 7.494, 2.68, 0.459, 0.084, C.rail, M.steel, n)
  if (k === 1) B.tube(0, 7.327, 2.68, 0.324, 0.187, C.light, M.bulb, n, 0.412)
  else {
    jewel(B, 0, 7.495, 2.68, 0.406, 0.183, C.ivory, M.bulb, 15, 8)
    collar(B, 0, 7.756, 2.68, 0.134, 0.043, 12, bronzed, M.brass)
  }
  spline(
    B,
    [0, 4.67, -0.046],
    [0, 4.962, -0.563],
    [0, 4.924, -1.081],
    [0, 4.634, -1.051],
    0.051,
    paint,
    M.iron,
    k === 2 ? 9 : 4,
    6,
  )
  torch(B, 0, 4.169, -1.051, k)
  for (let y of [2.91, 4.602, 6.551, 7.884]) collar(B, 0, y, 0, 0.131, 0.073, n, bronzed, M.brass)
  if (k === 2) {
    spline(
      B,
      [0, 4.176, -0.069],
      [0, 4.54, -0.294],
      [0, 4.721, -0.347],
      [0, 4.795, -0.731],
      0.023,
      paint,
      M.iron,
      8,
      6,
    )
    jewel(B, 0, 8.51, 0, 0.103, 0.102, bronzed, M.brass)
    for (let i of [0, 1, 2]) {
      let m = i / 2
      B.beam(
        [0, 7.507 + 0.53 * m, 0.866 + 0.581 * m],
        [0, 8.338 + 0.19 * m, 0.866 + 0.581 * m],
        0.024,
        metal,
        M.iron,
      )
    }
    for (let y of [1.61, 1.732, 2.646, 3.397, 4.518, 5.931, 6.497, 7.747, 8.121])
      collar(B, 0, y, 0, 0.119, 0.028, 13, C.mould, M.brass)
    B.box(0, 1.202, -0.102, 0.116, 0.457, 0.022, C.rail, M.iron)
    for (let y of [1.011, 1.391]) B.box(0, y, -0.121, 0.033, 0.029, 0.017, C.steel, M.steel)
  }
}
export function trafficSign(B, k) {
  pivot(B, 0.182, 2.547, 0, PI * 0.5, () => {
    B.box(0, 0, 0, 0.536, 0.678, 0.035, C.steel, M.steel)
    plate(B, 0, 0, 0.0184, 0.517, 0.661, C.light, S.limit)
    if (k >= 1) {
      for (let y of [-0.232, 0.232]) {
        B.box(0, y, -0.057, 0.287, 0.041, 0.091, C.rail, M.steel)
        disc(B, 0, y, 0.0201, 0.009, C.mould, M.steel, 7)
      }
    }
  })
  if (k === 2) for (let y of [2.312, 2.781]) collar(B, 0, y, 0, 0.111, 0.041, 10, C.steel, M.steel)
}
export function banner(B, k) {
  let w = 0.687,
    h = 1.914
  let low = 3.292
  for (let a of [low - 0.016, low + h + 0.016]) {
    B.beam([0, a, 0], [0, a, 0.926], 0.039, C.iron, M.iron)
    if (k === 2) {
      collar(B, 0, a - 0.022, 0, 0.131, 0.067, 11, C.mould, M.brass)
      jewel(B, 0, a, 0.927, 0.036, 0.038, C.brass, M.brass, 8, 4)
    }
  }
  const n = k === 2 ? 10 : 2
  for (let side of [-1, 1])
    pivot(B, 0.004 * side, low, 0.517, PI * 0.5 * side, () => {
      for (let i = 0; i < n; i++) {
        let u = i / n,
          v = (i + 1) / n
        B.quad(
          [-w * 0.5, h * u, 0],
          [w * 0.5, h * u, 0],
          [w * 0.5, h * v, 0],
          [-w * 0.5, h * v, 0],
          C.light,
          S.banner,
        )
        B.st.splice(-8, 8, 0, u, 1, u, 1, v, 0, v)
      }
    })
}
