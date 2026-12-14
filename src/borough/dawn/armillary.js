import { patch, pipe, pathOf, turned, pivot, bevel } from '../../craft.js'
import { C, M, disc, jewel, circle, arc, stud } from '../../bell/iron.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
import { dawnPlates } from './graphics.js'
const { PI, sin, cos } = Math
const tau = 2 * PI
const brass = 0xb4874d,
  bronze = 0x744f29,
  brushed = 0xdcb675,
  carbon = 0x173132,
  jade = 0x27635c,
  pale = 0xe4d8c1,
  candle = 0xffbb68
const both = [-1, 1]
const ring = (B, y, r, t, c, m, n = 48, k = 7) => {
  pipe(
    B,
    pathOf(n, (a) => [sin(a * tau) * r, y, cos(a * tau) * r]),
    t,
    c,
    m,
    k,
  )
}
function inlay(B) {
  // 1024 square across the two right-hand columns of the bottom
  // half of the print sheet. Avoid four dark square corners.
  const y = 1.054,
    r = 0.978
  patch(
    B,
    68,
    1,
    (u, v) => {
      const x = sin(u * tau) * v,
        z = cos(u * tau) * v
      return [[r * x, y, r * z], [0, 1, 0], 0.75 + x * 0.2428, 0.25 - z * 0.2428]
    },
    0xffffff,
    S.cityLight,
  )
}
export function plinth(B) {
  let tiers = (p, c, m, n = 48) => turned(B, 0, 0, 0, p, c, m, n)
  B.tube(0, 0, 0, 1.284, 0.091, 0x64716c, M.iron, 52)
  tiers(
    [
      [1.293, 0.043],
      [1.302, 0.077],
      [1.261, 0.119],
      [1.23, 0.128],
      [1.193, 0.127],
      [1.162, 0.149],
      [1.147, 0.186],
      [1.13, 0.23],
      [0.982, 0.249],
    ],
    0xa99a80,
    S.marble,
  )
  tiers(
    [
      [1.174, 0.158],
      [1.175, 0.19],
      [1.153, 0.209],
      [1.136, 0.216],
    ],
    brass,
    M.brass,
  )
  tiers(
    [
      [1.13, 0.202],
      [1.125, 0.253],
      [0.991, 0.293],
      [0.785, 0.294],
      [0.732, 0.356],
      [0.641, 0.536],
      [0.673, 0.711],
      [0.821, 0.864],
      [1.042, 0.962],
      [1.016, 0.998],
    ],
    jade,
    M.paint,
  )
  ring(B, 0.264, 1.074, 0.027, brushed, M.brass)
  ring(B, 0.287, 0.803, 0.033, brass, M.brass)
  ring(B, 0.927, 0.984, 0.042, candle, M.emissive)
  B.tube(0, 0.935, 0, 1.052, 0.111, bronze, M.brass, 60)
  B.tube(0, 1.026, 0, 1.038, 0.021, carbon, M.paint, 60)
  ring(B, 1.041, 0.997, 0.026, brass, M.brass, 64)
  ring(B, 1.048, 0.974, 0.009, pale, M.bulb, 64, 5)
  inlay(B)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    pivot(B, 0, 0, 0, a, () => {
      pipe(
        B,
        [
          [0, 0.248, 1.039],
          [0, 0.324, 0.918],
          [0, 0.462, 0.742],
          [0, 0.559, 0.711],
          [0, 0.689, 0.742],
          [0, 0.828, 0.883],
          [0, 0.924, 1.012],
        ],
        0.041,
        brass,
        M.brass,
        8,
      )
      B.tube(0, 0.22, 0.976, 0.081, 0.081, bronze, M.brass, 8)
      if (i % 2 === 0) B.tube(0, 0.514, 0.701, 0.062, 0.199, candle, M.bulb, 10)
      if (i % 4 === 0) {
        bevel(B, 0, 0.604, 0.834, 0.598, 0.337, 0.058, 0.026, brass, M.brass, { coarse: true })
        B.box(0, 0.603, 0.867, 0.561, 0.301, 0.027, carbon, M.paint)
        board(B, dawnPlates.hours, 0, 0.602, 0.885, 0.54, 0.273, true)
        for (let s of both)
          for (let u of both) disc(B, s * 0.269, 0.607 + u * 0.14, 0.889, 0.006, brushed, M.brass, 7)
      }
    })
  }
  // A fixed needle at the center of the upper sphere casts a real
  // shadow onto the printed subdial on the half hour.
  B.tube(0, 1.056, 0, 0.132, 0.036, carbon, M.paint, 32)
  ring(B, 1.088, 0.129, 0.012, brushed, M.brass)
  tiers(
    [
      [0.091, 1.069],
      [0.087, 1.143],
      [0.063, 1.177],
      [0.048, 1.244],
      [0.027, 1.338],
      [0.018, 1.611],
    ],
    brass,
    M.brass,
    22,
  )
  jewel(B, 0, 1.563, 0, 0.098, 0.098, 0xffb536, M.bulb, 24, 12)
  B.tube(0, 1.59, 0, 0.013, 0.223, brass, M.brass, 12)
  jewel(B, 0, 1.819, 0, 0.031, 0.031, brushed, M.brass, 14, 6)
  // A tilted meridian and one oblique plane around the illuminated sun.
  for (let [a, b, r] of [
    [0.127, 0.529, 0.209],
    [1.409, -0.341, 0.251],
  ]) {
    pivot(B, 0, 1.563, 0, a, () => {
      pipe(
        B,
        pathOf(44, (t) => [r * sin(t * tau), r * cos(t * tau) * cos(b), r * cos(t * tau) * sin(b)]),
        0.008,
        brass,
        M.brass,
        7,
      )
    })
  }
}
export function hoursHand(B) {
  // The hand wheel turns with the clock pointer. The center dial and
  // the makers' plates are fixed to the base.
  ring(B, 1.015, 1.196, 0.041, 0xa66432, S.woodcut, 72, 10)
  ring(B, 1.048, 1.193, 0.017, brushed, M.brass, 72, 6)
  ring(B, 0.969, 1.19, 0.018, brass, M.brass, 72, 5)
  for (let i = 0; i < 24; i++) {
    pivot(B, 0, 0, 0, (i * tau) / 24, () => {
      B.box(0, 1.001, 1.106, 0.033, 0.039, 0.144, i % 2 ? bronze : brass, M.brass)
      if (i % 3 === 0) {
        pipe(
          B,
          [
            [0, 1.015, 1.157],
            [0, 1.015, 1.247],
          ],
          0.048,
          brass,
          M.brass,
          10,
        )
        pipe(
          B,
          [
            [0, 1.013, 1.229],
            [0, 1.024, 1.317],
          ],
          0.028,
          bronze,
          M.brass,
          10,
        )
        jewel(B, 0, 1.037, 1.326, 0.048, 0.048, 0x523320, S.woodcut, 9, 5)
      }
      if (i % 2 === 1) jewel(B, 0, 1.023, 1.213, 0.014, 0.016, candle, M.bulb, 7, 4)
      if (i % 3 === 0) B.box(0, 1.066, 1.193, 0.04, 0.011, 0.039, brass, M.brass)
    })
  }
  const lamp = 0xff813d
  pipe(
    B,
    [
      [0, 1.039, 1.096],
      [0, 1.086, 0.969],
      [0, 1.102, 0.836],
    ],
    0.014,
    brass,
    M.brass,
    8,
  )
  for (let s of both) B.beam([0, 1.102, 0.829], [0.071 * s, 1.103, 0.945], 0.018, brushed, M.brass)
  B.quad(
    [-0.065, 1.104, 0.942],
    [0, 1.11, 0.835],
    [0.065, 1.104, 0.942],
    [0, 1.104, 0.911],
    lamp,
    M.emissive,
  )
  jewel(B, 0, 1.099, 0.974, 0.036, 0.031, lamp, M.emissive, 11, 5)
  // A tiny orbital moon on the stepped gear.
  pipe(
    B,
    [
      [0, 1.546, 0],
      [0, 1.562, -0.324],
    ],
    0.006,
    brass,
    M.brass,
    6,
  )
  jewel(B, 0, 1.562, -0.34, 0.041, 0.042, 0xbdd7c5, M.ceramic, 12, 6)
}
export function shadowHand(B) {
  B.tube(0, 1.096, 0, 0.079, 0.027, brushed, M.brass, 26)
  B.box(0, 1.117, 0.329, 0.017, 0.016, 0.607, brass, M.brass)
  for (let s of both) B.beam([0, 1.119, 0.626], [s * 0.038, 1.119, 0.568], 0.012, brushed, M.brass)
  B.box(0, 1.124, 0.387, 0.008, 0.006, 0.425, 0xf5a648, M.emissive)
  B.box(0, 1.117, -0.109, 0.043, 0.022, 0.141, bronze, M.brass)
}
