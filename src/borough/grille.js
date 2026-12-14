import { pipe, turned, bevel } from '../craft.js'
import { C, M, tau, plate } from '../bell/iron.js'
import { S } from './patina.js'

const { cos, sin } = Math
// Slots run radially into the collar. The subgrade behind them is a
// separate dark disc so that the grating can be seen from a low camera.
export function grate(b, k) {
  const n = k === 2 ? 46 : k === 1 ? 22 : 11
  const disk = (r, y, c, m, t) => {
    const at = (j) => [sin((tau * j) / t) * r, y, cos((tau * j) / t) * r]
    for (let i = 0; i < t / 2; i++) b.quad(at(2 * i), at(2 * i + 1), at(2 * i + 2), [0, y, 0], c, m)
  }
  if (!k) {
    disk(0.694, 0.019, 0x554f42, M.flat, 12)
    return
  }
  disk(0.708, 0.014, 0x252620, M.flat, n)
  disk(0.343, 0.019, 0x4c3627, M.dirt, n)
  if (k === 1) {
    turned(
      b,
      0,
      0,
      0,
      [
        [0.704, -0.039],
        [0.704, 0.049],
        [0.542, 0.048],
        [0.34, 0.039],
      ],
      0x565b4f,
      M.iron,
      n,
    )
    return
  }
  turned(
    b,
    0,
    0,
    0,
    [
      [0.718, -0.043],
      [0.718, 0.029],
      [0.701, 0.054],
      [0.668, 0.054],
      [0.653, 0.049],
      [0.653, 0.01],
    ],
    0x877f6a,
    M.iron,
    n,
  )
  for (let r of [0.623, 0.516, 0.406, 0.354]) {
    const h = r === 0.354 ? 0.056 : 0.046
    const w = r === 0.354 ? 0.032 : 0.017
    turned(
      b,
      0,
      0,
      0,
      [
        [r + w, 0.009],
        [r + w, h - 0.008],
        [r + w - 0.005, h],
        [r - w + 0.005, h],
        [r - w, h - 0.008],
        [r - w, 0.009],
      ],
      0x53584e,
      M.iron,
      38,
    )
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40
    b.origin(0, 0, 0, a)
    const l = i % 2 === 0
    b.box(
      0,
      0.0226,
      l ? 0.499 : 0.547,
      l ? 0.038 : 0.022,
      l ? 0.044 : 0.038,
      l ? 0.334 : 0.237,
      0x464a41,
      M.iron,
    )
    if (i % 5 === 0) {
      b.box(0, 0.047, 0.563, 0.073, 0.011, 0.052, 0x3c4039, M.iron)
      b.tube(0, 0.051, 0.568, 0.015, 0.009, 0xb39a68, M.brass, 6)
    }
  }
  b.origin(0, 0, 0)
}
export function guard(b, k) {
  const p = k === 2 ? 14 : k === 1 ? 8 : 5
  for (let i = 0; i < p; i++) {
    const a = (i * tau) / p,
      u = cos(a),
      v = sin(a)
    const low = [0.355 * u, 0.041, 0.355 * v],
      top = [0.313 * u, 1.044, 0.313 * v]
    if (k === 2) {
      pipe(
        b,
        [low, [0.297 * u, 0.241, 0.297 * v], [0.302 * u, 0.875, 0.302 * v], top],
        0.0126,
        C.iron,
        M.iron,
        6,
      )
      let s = a + tau / p / 2
      pipe(
        b,
        [
          top,
          [0.31 * cos(s), 1.092, 0.31 * sin(s)],
          [0.313 * cos(a + tau / p), 1.044, 0.313 * sin(a + tau / p)],
        ],
        0.00967,
        C.iron,
        M.iron,
        5,
      )
    } else b.beam(low, top, k ? 0.026 : 0.037, C.iron, M.iron)
  }
  for (let y of k ? [0.201, 0.77, 0.996] : [0.942]) {
    let r = y > 0.9 ? 0.312 : 0.301
    turned(
      b,
      0,
      y,
      0,
      [
        [r + 0.013, -0.029],
        [r + 0.013, 0.028],
        [r - 0.015, 0.027],
        [r - 0.015, -0.029],
      ],
      C.tide,
      M.iron,
      8 + 6 * k,
    )
    if (k === 2 && y > 0.9)
      turned(
        b,
        0,
        y,
        0,
        [
          [r + 0.016, -0.0061],
          [r + 0.016, 0.0061],
        ],
        C.brass,
        M.brass,
        30,
      )
  }
  if (k >= 1) {
    b.box(0, 0.654, 0.322, 0.36, 0.19, 0.024, C.brass, M.brass)
    plate(b, 0, 0.654, 0.335, 0.339, 0.17, 0xffffff, S.species)
  }
}
export function marker(b, k) {
  const x = 0.362
  b.box(x, 0.273, -0.305, 0.043, 0.518, 0.044, C.iron, M.iron)
  if (k === 2) bevel(b, x, 0.58, -0.309, 0.386, 0.201, 0.04, 0.012, C.brass, M.brass)
  else b.box(x, 0.58, -0.309, 0.386, 0.201, 0.04, C.brass, M.brass)
  plate(b, x, 0.58, -0.287, 0.366, 0.184, 0xffffff, S.species)
  if (k === 2) {
    for (let i of [-1, 1])
      for (let j of [-1, 1])
        b.box(x + 0.177 * i, 0.58 + 0.085 * j, -0.286, 0.008, 0.008, 0.005, C.brass, M.brass)
    b.tube(x, 0.067, -0.305, 0.047, 0.053, C.steel, M.steel, 8, 0.025)
  }
}
