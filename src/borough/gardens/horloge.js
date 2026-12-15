import { turned, bevel, pipe, pathOf, pivot } from '../../craft.js'
import { M, tau, circle, jewel } from '../../bell/iron.js'
import { S } from '../patina.js'
import { board } from '../engraving.js'
const { sin, cos, PI } = Math
const maroon = 0x6c302a,
  copper = 0x9a6139,
  gold = 0xc59c57,
  pewter = 0xb5945c,
  collar = 0x603722,
  turquoise = 0x256457,
  paint = 0x194137,
  dark = 0x101c1b,
  limestone = 0xcebb94,
  white = 0xfef3ca
export const faceHeight = 6.356
export const handDepth = 0.983
export function standClock(s) {
  s.post(0, 0, 1.227, 0.58)
  s.post(0, 0, 0.866, 2.24)
  s.post(0, 0, 0.467, 5.32)
  s.wall(0, 0, 1.86, 1.86, 7.54, 0, 5.06)
  s.shade(0, 0, 1.943, 0.718)
  s.light(0, 5.74, 0, 1.031)
  s.place('horloge')
  for (let i = 0; i < 4; i++) {
    let t = (i * tau) / 4
    s.place('hands', sin(t) * handDepth, faceHeight, cos(t) * handDepth, t)
  }
}
function plinth(b, k) {
  const n = k === 2 ? 38 : k ? 24 : 12
  const drum = (p, c, m) => turned(b, 0, 0, 0, p, c, m, n)
  const base = [
    [1.237, -0.087],
    [1.237, 0.137],
    [1.061, 0.137],
    [1.061, 0.263],
    [0.954, 0.319],
    [0.866, 0.381],
    [0.866, 0.487],
    [0.837, 0.535],
    [0.761, 0.564],
  ]
  drum(
    k
      ? base
      : [
          [1.237, -0.037],
          [1.217, 0.256],
          [0.82, 0.59],
        ],
    limestone,
    S.marble,
  )
  drum(
    k
      ? [
          [0.822, 0.536],
          [0.787, 0.636],
          [0.754, 0.683],
          [0.738, 0.783],
          [0.592, 0.876],
          [0.592, 1.82],
          [0.68, 1.876],
          [0.682, 1.988],
          [0.667, 2.061],
          [0.45, 2.181],
          [0.312, 2.399],
          [0.263, 3.982],
          [0.299, 4.232],
          [0.396, 4.29],
          [0.377, 4.497],
          [0.736, 4.927],
          [0.742, 5.298],
        ]
      : [
          [0.828, 0.539],
          [0.596, 0.876],
          [0.624, 1.981],
          [0.312, 2.437],
          [0.295, 4.363],
          [0.732, 5.298],
        ],
    paint,
    M.iron,
  )
  if (!k) return
  for (let [y, r] of [
    [0.627, 0.786],
    [0.783, 0.746],
    [1.821, 0.671],
    [2.035, 0.687],
    [2.247, 0.411],
    [2.428, 0.33],
    [4.212, 0.332],
    [4.293, 0.396],
    [4.451, 0.423],
  ]) {
    drum(
      [
        [r - 0.051, y - 0.036],
        [r + 0.017, y - 0.022],
        [r + 0.017, y + 0.037],
        [r - 0.106, y + 0.058],
      ],
      gold,
      M.brass,
    )
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    pivot(b, 0, 0, 0, a, () => {
      const c = i % 2 === 0 ? turquoise : pewter
      if (k === 2) {
        b.beam([0, 2.473, 0.301], [0, 4.161, 0.269], 0.043, c, M.copper)
        b.box(0, 1.351, 0.599, 0.061, 0.943, 0.041, gold, M.brass)
        jewel(b, 0, 1.356, 0.61, 0.043, 0.243, pewter, M.brass, 7, 4)
        if (i % 2 === 0) jewel(b, 0, 2.06, 0.646, 0.074, 0.093, c, M.brass, 7, 3)
      }
      if (i % 2 === 0) {
        const path = pathOf(k === 2 ? 15 : 9, (t) => [
          0,
          4.293 + 0.913 * t,
          0.291 + 0.632 * sin(t * PI * 0.611),
        ])
        pipe(b, path, 0.049, c, M.brass, k === 2 ? 6 : 4)
      }
    })
  }
}
function dial(b, k) {
  const z = 0.937
  board(b, 25, 0, faceHeight, z, 1.688, 1.688, true)
  const n = k === 2 ? 44 : k ? 26 : 15
  if (k) {
    circle(b, 0, faceHeight, z + 0.004, 0.836, 0.076, 0.096, copper, M.copper, n)
    circle(b, 0, faceHeight, z + 0.056, 0.812, 0.026, 0.032, gold, M.brass, n)
    circle(b, 0, faceHeight, z + 0.036, 0.886, 0.052, 0.062, turquoise, M.copper, n)
    if (k === 2) {
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        jewel(b, 0.859 * sin(a), faceHeight + 0.859 * cos(a), z + 0.073, 0.019, 0.041, gold, M.brass, 6, 3)
      }
      for (let sign of [-1, 1])
        for (let s of [-1, 1]) {
          const x = 0.761 * sign,
            y = faceHeight + 0.752 * s
          jewel(b, x, y, 0.964, 0.077, 0.154, pewter, M.brass, 7, 5)
        }
    }
  }
}
export function clockTower(b, k) {
  plinth(b, k)
  b.box(0, faceHeight, 0, 1.836, 2.038, 1.836, paint, M.iron)
  for (let s of [-1, 1]) {
    const y = faceHeight + 1.004 * s
    b.box(0, y, 0, 2.05, 0.153, 2.05, dark, M.iron)
    b.box(0, y + 0.031 * s, 0, 2.097, 0.041, 2.097, gold, M.brass)
    if (k)
      for (let q of [-1, 1]) {
        const p = [0.928 * s, 0.928 * q]
        b.tube(p[0], faceHeight - 0.918, p[1], 0.096, 1.836, copper, M.copper, k === 2 ? 11 : 6)
        for (let v of [-1, 1]) b.tube(p[0], faceHeight + 0.817 * v, p[1], 0.116, 0.097, gold, M.brass, 8)
      }
  }
  for (let i = 0; i < 4; i++) {
    pivot(b, 0, 0, 0, (i * tau) / 4, () => {
      dial(b, k)
      for (let j = 0; j < (k ? 7 : 1); j++) {
        const n = k ? 7 : 1,
          t = j / n,
          m = (j + 1) / n
        const at = (s, x) => [
          x * (1.124 - 0.921 * s),
          faceHeight + 1.123 + 0.854 * s - 0.176 * sin(s * PI),
          1.124 - 0.921 * s,
        ]
        b.quad(at(t, -1), at(t, 1), at(m, 1), at(m, -1), turquoise, M.copper)
      }
      if (k)
        for (let x of [0, 0.5, -0.5, 1]) {
          const line = pathOf(10, (t) => [
            x * (1.124 - 0.921 * t),
            faceHeight + 1.123 + 0.854 * t - 0.176 * sin(t * PI),
            1.124 - 0.921 * t,
          ])
          pipe(b, line, 0.024, gold, M.brass, k === 2 ? 5 : 3)
        }
    })
  }
  const y = faceHeight + 1.932
  turned(
    b,
    0,
    y,
    0,
    [
      [0.266, 0],
      [0.259, 0.096],
      [0.193, 0.117],
      [0.181, 0.27],
      [0.052, 0.481],
      [0.021, 0.86],
    ],
    gold,
    M.brass,
    k ? 15 : 7,
  )
  jewel(b, 0, y + 0.469, 0, 0.112, 0.204, copper, M.brass, k ? 11 : 6, 5)
}
export function hands(b, k) {
  for (let i = 0; i < 2; i++) {
    const m = i ? 130 : 129,
      l = i ? 0.696 : 0.524,
      w = i ? 0.033 : 0.051
    b.box(0, 0.111, 0.012 + i * 0.016, w * 1.4, 0.512, 0.012, dark, m)
    b.quad(
      [-w, 0.291, 0.017 + i * 0.016],
      [w, 0.291, 0.017 + i * 0.016],
      [0, l, 0.017 + i * 0.016],
      [-w, 0.291, 0.017 + i * 0.016],
      dark,
      m,
    )
    if (k) {
      circle(b, 0, l * 0.654, 0.017 + i * 0.016, w * 1.433, w * 0.617, 0.008, dark, m, 12)
      jewel(b, 0, -0.09, 0.017 + i * 0.016, w * 1.146, 0.119, dark, m, 7, 3)
    }
  }
  jewel(b, 0, 0, 0.046, 0.082, 0.156, gold, M.brass, k ? 12 : 6, 4)
}
