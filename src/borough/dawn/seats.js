import { bevel, patch, turned, pivot, pipe, pathOf } from '../../craft.js'
import { C, M, disc, arc, circle, spline, jewel } from '../../bell/iron.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
import { dawnPlates } from './graphics.js'
const { PI, sin, cos } = Math
const jade = 0x1b4743,
  iron = 0x223031,
  dark = 0x11252a,
  bronze = 0x7b5a37,
  brass = 0xbd8e4c,
  amber = 0xf7be72,
  lime = 0xd5c5ab,
  teak = 0x955132
const both = [-1, 1],
  tau = PI * 2
export function sofa(B, k) {
  const slat = (x, y, z, w, h, d, r, c, tilt = 0) => {
    if (k === 2) bevel(B, x, y, z, w, h, d, r, c, S.woodcut, { coarse: true, tilt })
    else B.box(x, y, z, w, h, d, c, S.woodcut)
  }
  if (k) {
    // A gently sloping back and rounded boards allow highlights
    // to trace the two edges of each slat at sunset.
    for (let i = 0; i < 5; i++) {
      slat(
        0,
        0.471 + (i === 4 ? -0.006 : 0),
        -0.16 + 0.105 * i,
        2.369,
        0.056,
        0.096,
        0.012,
        i === 1 ? 0x803f1f : i === 3 ? 0xa9693b : teak,
      )
      slat(
        0,
        0.577 + i * 0.092,
        -0.2 - 0.018 * i,
        2.369,
        0.083,
        0.051,
        0.012,
        i === 2 ? 0x804627 : i === 4 ? 0xa86636 : teak,
        -0.179,
      )
    }
    B.box(0, 0.359, 0.219, 2.146, 0.107, 0.059, jade, M.paint)
    B.box(0, 0.374, 0.251, 2.159, 0.031, 0.009, brass, M.brass)
    B.box(0, 0.31, 0.209, 2.031, 0.039, 0.052, amber, M.bulb)
    B.box(0, 0.402, -0.174, 2.175, 0.065, 0.067, iron, M.iron)
    B.box(0, 1.028, -0.296, 2.423, 0.064, 0.078, jade, M.paint)
    B.box(0, 1.048, -0.283, 2.428, 0.018, 0.099, brass, M.brass)
    if (k > 1) {
      B.box(0, 0.822, -0.206, 0.183, 0.186, 0.046, bronze, M.brass)
      board(B, dawnPlates.emblem, 0, 0.819, -0.182, 0.172, 0.172)
    }
  } else {
    B.box(0, 0.445, 0, 2.376, 0.11, 0.591, teak, S.woodcut)
    B.box(0, 0.775, -0.239, 2.37, 0.532, 0.076, teak, S.woodcut)
  }
  for (let t of both) {
    const x = t * 0.977
    B.box(x, 0.084, 0.018, 0.149, 0.162, 0.546, iron, M.iron)
    B.box(x, 0.209, -0.069, 0.094, 0.333, 0.143, jade, M.paint)
    B.box(x, 0.426, 0.039, 0.092, 0.061, 0.621, jade, M.paint)
    if (k) {
      B.box(x, 0.151, 0.016, 0.154, 0.033, 0.561, brass, M.brass)
      B.box(x, 0.053, 0.023, 0.171, 0.031, 0.62, iron, M.iron)
      B.beam([x, 0.123, -0.109], [x, 0.418, 0.291], 0.061, jade, M.paint)
      B.beam([x, 0.386, -0.182], [x, 1.049, -0.336], 0.073, iron, M.iron)
      const u = 1.09 * t
      B.box(u, 0.414, 0.019, 0.072, 0.091, 0.627, jade, M.paint)
      spline(
        B,
        [u, 0.409, 0.243],
        [u, 0.615, 0.339],
        [u, 0.641, 0.389],
        [u, 0.731, 0.207],
        0.023,
        brass,
        M.brass,
        k === 2 ? 11 : 4,
        6,
      )
      pipe(
        B,
        [
          [u, 0.42, -0.197],
          [u, 0.695, -0.103],
          [u, 0.733, -0.011],
          [u, 0.733, 0.218],
        ],
        0.026,
        jade,
        M.paint,
        6,
      )
      slat(u, 0.74, 0.021, 0.081, 0.061, 0.513, 0.021, 0x803e27)
      if (k === 2) {
        B.box(u, 0.707, 0.011, 0.074, 0.012, 0.492, brass, M.brass)
        for (let i = 0; i < 5; i++) {
          B.tube(x, 0.494, -0.151 + 0.105 * i, 0.009, 0.007, brass, M.brass, 7)
          disc(B, x, 0.572 + i * 0.092, -0.168 - 0.018 * i, 0.011, brass, M.brass, 7)
        }
        for (let y of [0.255, 0.362]) disc(B, x, y, -0.029, 0.017, brass, M.brass, 9)
      }
    }
  }
}
export function lantern(B, k) {
  let n = k === 2 ? 18 : k === 1 ? 11 : 6
  const band = (y, r, h, c = brass) => B.tube(0, y, 0, r, h, c, M.brass, n)
  B.tube(0, 0.0, 0, 0.17, 0.081, iron, M.iron, n)
  if (!k) {
    B.tube(0, 0, 0, 0.068, 2.816, jade, M.iron, 6)
    B.tube(0, 2.422, 0, 0.144, 0.58, amber, M.bulb, 6, 0.197)
    B.tube(0, 2.973, 0, 0.26, 0.197, bronze, M.brass, 6, 0.054)
    return
  }
  turned(
    B,
    0,
    0,
    0,
    [
      [0.147, 0.053],
      [0.141, 0.167],
      [0.123, 0.219],
      [0.119, 0.438],
      [0.107, 0.541],
      [0.076, 0.609],
      [0.072, 0.798],
      [0.044, 2.284],
      [0.083, 2.382],
      [0.086, 2.466],
    ],
    jade,
    M.paint,
    n,
  )
  for (let [y, r, h] of [
    [0.101, 0.149, 0.031],
    [0.217, 0.134, 0.029],
    [0.389, 0.127, 0.052],
    [0.563, 0.114, 0.038],
    [0.771, 0.087, 0.097],
    [1.959, 0.063, 0.052],
    [2.356, 0.095, 0.053],
  ])
    band(y, r, h)
  turned(
    B,
    0,
    2.364,
    0,
    [
      [0.051, 0.032],
      [0.094, 0.081],
      [0.139, 0.114],
      [0.158, 0.151],
      [0.16, 0.166],
    ],
    bronze,
    M.brass,
    n,
  )
  turned(
    B,
    0,
    2.497,
    0,
    [
      [0.093, 0.0],
      [0.136, 0.026],
      [0.171, 0.212],
      [0.189, 0.504],
      [0.167, 0.557],
    ],
    0xffd39a,
    M.bulb,
    n,
  )
  turned(
    B,
    0,
    2.987,
    0,
    [
      [0.136, 0.0],
      [0.239, 0.013],
      [0.24, 0.065],
      [0.191, 0.098],
      [0.073, 0.191],
      [0.048, 0.207],
    ],
    jade,
    M.paint,
    n,
  )
  band(3.035, 0.248, 0.017)
  band(3.177, 0.061, 0.099)
  jewel(B, 0, 3.298, 0, 0.049, 0.081, brass, M.brass, 9, 5)
  if (k > 1) {
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      pivot(B, 0, 0, 0, a, () => {
        B.tube(0, 0.071, 0.136, 0.014, 0.031, brass, M.steel, 7)
        pipe(
          B,
          [
            [0, 0.239, 0.117],
            [0, 0.429, 0.117],
          ],
          0.008,
          iron,
          M.iron,
          5,
        )
        pipe(
          B,
          [
            [0, 2.443, 0.08],
            [0, 2.554, 0.161],
            [0, 2.796, 0.189],
            [0, 3.044, 0.204],
          ],
          0.012,
          iron,
          M.iron,
          5,
        )
        if (i % 2 === 0)
          spline(
            B,
            [0, 2.096, 0.042],
            [0, 2.199, 0.241],
            [0, 2.563, 0.384],
            [0, 2.708, 0.171],
            0.014,
            jade,
            M.paint,
            8,
            5,
          )
      })
    }
    band(2.577, 0.171, 0.012)
    band(2.944, 0.202, 0.021)
    B.box(0, 0.946, 0.069, 0.086, 0.127, 0.021, bronze, M.brass)
    board(B, dawnPlates.emblem, 0, 0.948, 0.082, 0.079, 0.082)
  }
}
export function post(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.199, 0],
      [0.197, 0.071],
      [0.149, 0.129],
      [0.131, 0.329],
      [0.104, 0.46],
      [0.085, 0.619],
      [0.051, 3.491],
      [0.077, 3.689],
      [0.039, 4.063],
    ],
    jade,
    M.paint,
    21,
  )
  for (let [y, r] of [
    [0.14, 0.16],
    [0.414, 0.129],
    [0.607, 0.093],
    [2.311, 0.075],
    [3.453, 0.071],
    [3.675, 0.092],
    [4.019, 0.075],
  ])
    B.tube(0, y, 0, r, 0.066, brass, M.brass, 13)
  B.tube(0, 3.068, 0, 0.145, 0.196, amber, M.bulb, 12)
  for (let t of both) B.tube(0, 3.151 + 0.099 * t, 0, 0.17, 0.019, bronze, M.brass, 15)
  for (let i = 0; i < 4; i++) {
    pivot(B, 0, 3.352, 0, (i * PI) / 2, () => {
      B.box(0, 0, 0.337, 0.021, 0.024, 0.687, brass, M.brass)
      jewel(B, 0, 0.001, 0.689, 0.042, 0.042, amber, M.bulb)
      // Arrow tips mark true north in red. The weathercock is free.
      if (i === 2)
        for (let t of both) B.beam([0, 0, 0.679], [0.084 * t, 0.007, 0.511], 0.021, 0x9d371d, M.paint)
    })
  }
}
export function vane(B) {
  const c = 0x9e5c34
  B.tube(0, -0.091, 0, 0.059, 0.18, brass, M.brass, 14)
  B.box(0, 0, 0, 1.877, 0.031, 0.027, bronze, M.brass)
  for (let k of [-1, 1]) {
    const y = 0.168 * k
    B.quad(
      [-0.893, 0, 0.004 * k],
      [-1.002, y, 0.004 * k],
      [-0.593, y, 0.004 * k],
      [-0.467, 0, 0.004 * k],
      jade,
      M.paint,
      0.51,
      0.162,
    )
    B.quad(
      [1.109, 0, 0.004 * k],
      [0.734, y * 0.72, 0.004 * k],
      [0.782, 0, 0.004 * k],
      [0.782, 0, 0.004 * k],
      c,
      M.brass,
      0.371,
      0.151,
    )
    B.beam([-0.986, y, 0], [-0.588, y, 0], 0.009, brass, M.brass)
    B.beam([-0.584, y, 0], [-0.46, 0, 0], 0.009, brass, M.brass)
    B.beam([1.104, 0, 0], [0.735, y * 0.72, 0], 0.009, brass, M.brass)
  }
  jewel(B, 0, 0.019, 0, 0.082, 0.093, bronze, M.brass, 13, 6)
}
export function cups(B) {
  B.tube(0, -0.073, 0, 0.051, 0.185, bronze, M.brass, 15)
  jewel(B, 0, 0.147, 0, 0.053, 0.078, amber, M.bulb)
  for (let i = 0; i < 3; i++)
    pivot(B, 0, 0, 0, (i * tau) / 3, () => {
      B.box(0, 0, 0.242, 0.016, 0.018, 0.518, brass, M.brass)
      patch(
        B,
        14,
        4,
        (s, t) => {
          const a = s * tau,
            r = 0.113 * cos((t * PI) / 2),
            v = sin((t * PI) / 2)
          const p = [v * 0.113, r * sin(a), 0.498 + r * cos(a)]
          return [p, [v, cos((t * PI) / 2) * sin(a), cos((t * PI) / 2) * cos(a)], s * 0.69, t * 0.21]
        },
        0x9e572c,
        M.brass,
      )
      pivot(B, 0, 0, 0.498, PI / 2, () => circle(B, 0, 0, 0, 0.114, 0.008, 0.012, brass, M.brass, 14))
    })
}
