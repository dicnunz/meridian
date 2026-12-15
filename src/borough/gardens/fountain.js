// Flight. The two lips are 450 mm wide when seen from below. Each
// lobed petal has a brass throat following the curve of the bowl.
import { patch, pipe, pathOf, turned, pivot, bevel } from '../../craft.js'
import { tau, M, jewel } from '../../bell/iron.js'
import { board } from '../engraving.js'
import { S } from '../patina.js'
import { art } from './signage.js'
const { sin, cos, PI, max, min, sqrt } = Math
const pale = 0xe0d0b3,
  sand = 0xbaac93,
  coal = 0x273837,
  bronze = 0x675339,
  jade = 0x28756b,
  shadow = 0x184846,
  gold = 0xdbac58,
  brown = 0xa67b37,
  shine = 0xf3cb78
const point = (a, r, y) => [sin(a) * r, y, cos(a) * r]
const around = (b, a, r, h, f) => pivot(b, ...point(a, r, h), a, f)

function masonry(b, k, n) {
  const foot = [
    [6.055, -0.121],
    [6.055, 0.064],
    [6.021, 0.117],
    [5.826, 0.117],
    [5.741, 0.224],
    [5.741, 0.429],
    [5.818, 0.522],
    [5.818, 0.57],
  ]
  const rim = [
    [5.412, 0.539],
    [5.861, 0.541],
    [5.913, 0.571],
    [5.956, 0.648],
    [5.966, 0.751],
    [5.916, 0.791],
    [5.329, 0.794],
    [5.288, 0.751],
    [5.288, 0.661],
    [5.32, 0.579],
    [5.412, 0.539],
  ]
  turned(
    b,
    0,
    0,
    0,
    k
      ? foot
      : [
          [6.055, -0.04],
          [6.055, 0.18],
          [5.762, 0.18],
          [5.762, 0.553],
        ],
    coal,
    S.marble,
    n,
  )
  turned(
    b,
    0,
    0,
    0,
    k
      ? rim
      : [
          [5.692, 0.527],
          [5.971, 0.527],
          [5.971, 0.756],
          [5.279, 0.783],
          [5.279, 0.519],
        ],
    pale,
    S.marble,
    n,
  )
  if (!k) return
  turned(
    b,
    0,
    0,
    0,
    [
      [5.781, 0.226],
      [5.781, 0.45],
    ],
    sand,
    S.marble,
    n,
  )
  for (let y of [0.228, 0.452]) {
    turned(
      b,
      0,
      0,
      0,
      [
        [5.749, y - 0.032],
        [5.812, y - 0.029],
        [5.812, y + 0.021],
        [5.767, y + 0.027],
      ],
      brown,
      M.brass,
      n,
    )
  }
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48
    b.quad(
      point(a, 5.325, 0.796),
      point(a + 0.00161, 5.325, 0.796),
      point(a + 0.00161, 5.915, 0.793),
      point(a, 5.915, 0.793),
      0x736248,
      S.marble,
    )
    b.quad(
      point(a, 5.97, 0.748),
      point(a + 0.00161, 5.97, 0.748),
      point(a + 0.00161, 5.96, 0.628),
      point(a, 5.96, 0.628),
      bronze,
      M.iron,
    )
    if (j % 6 === 0) {
      around(b, a, 5.658, 0.794, () => {
        for (let i = 0; i < 8; i++) {
          const theta = (i * tau) / 8 + 0.129
          b.quad(
            [0, 0.004, 0],
            point(theta - 0.516, 0.061, 0.004),
            point(theta, i % 2 ? 0.114 : 0.203, 0.004),
            point(theta + 0.516, 0.061, 0.004),
            i % 2 ? brown : gold,
            M.brass,
          )
        }
        jewel(b, 0, 0.001, 0, 0.034, 0.016, bronze, M.brass, 7, 3)
      })
    }
    if (j % 12 === 0)
      around(b, a, 5.846, 0.352, () => {
        bevel(b, 0, 0, 0, 0.891, 0.469, 0.125, 0.034, brown, M.brass, { segments: 3 })
        board(b, art.flight, 0, 0, 0.064, 0.834, 0.415)
        for (let u of [-0.376, 0.376])
          for (let v of [-0.174, 0.174]) jewel(b, u, v, 0.066, 0.013, 0.02, shine, M.brass, 6, 3)
      })
    else if (k === 2 && j % 2)
      around(b, a, 5.784, 0.337, () => {
        b.quad(
          [-0.27, 0, 0.004],
          [0, -0.105, 0.005],
          [0.27, 0, 0.004],
          [0, 0.105, 0.005],
          jade,
          S.porcelain,
        )
        jewel(b, 0, 0, 0.009, 0.042, 0.117, brown, M.brass, 8, 4)
      })
  }
}
function dish(b, k, n, r, y) {
  const band = [
    [0.21, -0.64],
    [0.282, -0.396],
    [0.451, -0.313],
    [0.551, -0.291],
    [0.731, -0.211],
    [0.913, -0.104],
    [1, -0.029],
    [0.976, 0.019],
    [0.876, 0.012],
    [0.836, -0.036],
    [0.683, -0.174],
    [0.424, -0.226],
    [0.156, -0.181],
  ]
  const scale = r * 0.583
  const profile = k
    ? band
    : [
        [0.186, -0.64],
        [0.476, -0.32],
        [0.877, -0.097],
        [1, 0.016],
        [0.932, 0.043],
        [0.331, -0.162],
      ]
  const wave = (a) => 1 + 0.021 * cos(12 * a)
  patch(
    b,
    n,
    profile.length - 1,
    (s, t, i, j) => {
      const [w, z] = profile[j]
      const a = s * tau
      let q = profile[max(0, j - 1)],
        m = profile[min(profile.length - 1, j + 1)]
      const radial = (m[1] - q[1]) * scale
      return [
        point(a, r * w * wave(a), y + z * scale),
        [sin(a) * radial, (q[0] - m[0]) * r, cos(a) * radial],
        s * tau * r,
        t * scale,
      ]
    },
    (i, j) => (j === 5 ? gold : j === 4 ? bronze : j % 2 ? jade : shadow),
    (i, j) => (j === 5 ? M.brass : M.copper),
  )
  if (k) {
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24
      const c = j % 2 ? bronze : gold
      pipe(
        b,
        band.slice(1, 7).map(([w, z]) => point(a, w * r * wave(a), y + z * scale - 0.014)),
        0.019 * r,
        c,
        M.brass,
        k === 2 ? 5 : 3,
      )
    }
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      around(b, a, r * 1.009, y - 0.012, () => {
        b.box(0, -0.051, 0.011, 0.173, 0.123, 0.158, brown, M.brass)
        if (k === 2) {
          for (let i of [-1, 1]) b.box(i * 0.081, 0.046, 0.012, 0.012, 0.101, 0.148, gold, M.brass)
          jewel(b, 0, -0.061, 0.093, 0.043, 0.082, shine, M.brass, 6, 3)
        }
      })
    }
  }
}
// Three swifts in burnished bronze. A leading edge, individual flight
// feathers and two long, separate tail feathers on each bird.
function swift(b, k, v) {
  const size = k === 2 ? 13 : k ? 9 : 6
  patch(
    b,
    size,
    k === 2 ? 9 : 5,
    (s, t) => {
      const a = s * tau
      const z = 0.491 - 0.937 * t,
        r = 0.133 * sqrt(max(0.0, sin(PI * t))) * (1 + 0.13 * cos(4.3 * t))
      return [[sin(a) * r, 0.094 * z + cos(a) * r * 0.847, z], [sin(a), cos(a), 0.928 * cos(PI * t)], s, t]
    },
    gold,
    M.brass,
  )
  jewel(b, 0, 0.089, 0.387, 0.121, 0.215, brown, M.brass, k ? 11 : 6, k ? 6 : 4)
  for (let sign of [-1, 1]) {
    const beak = [
      [0, 0.086, 0.676],
      [0.059 * sign, 0.097, 0.427],
      [0, 0.057, 0.464],
      [0, 0.136, 0.424],
    ]
    b.quad(beak[0], beak[1], beak[2], beak[0], shine, M.brass)
    b.quad(beak[0], beak[1], beak[3], beak[0], gold, M.brass)
    if (k === 2) jewel(b, sign * 0.087, 0.125, 0.448, 0.023, 0.049, coal, M.iron)
    b.quad(
      [0, 0, -0.21],
      [sign * 0.14, -0.011, -0.293],
      [sign * 0.337, -0.166, -0.973],
      [sign * 0.16, -0.071, -0.671],
      gold,
      M.brass,
    )
    const bend = 0.42 + 0.088 * v + 0.171 * sign
    const pin = (t, g) => {
      const w = 0.491 * (1 - t * t) + 0.084 * t
      return [
        sign * (0.074 + 0.952 * t + 0.04 * g),
        sin(PI * t * 0.794) * bend + 0.137 * t + 0.104 * g,
        0.247 + 0.104 * sin(PI * t * 1.17) - 0.611 * t * t - w * g,
      ]
    }
    const n = k === 2 ? 14 : k ? 7 : 4
    for (let j = 0; j < n; j++) {
      const t = j / n,
        u = (j + 1) / n
      b.quad(pin(t, 0), pin(u, 0), pin(u, 0.712), pin(t, 0.712), j % 3 ? gold : brown, M.brass)
      b.quad(
        pin(t, 0.712),
        pin(u, 0.712),
        pin(u - 0.15 / n, 1.063),
        pin(t + 0.07 / n, 0.987),
        j % 2 ? shine : gold,
        M.brass,
      )
    }
    if (k)
      pipe(
        b,
        pathOf(n, (t) => pin(t, 0)),
        0.023,
        gold,
        M.brass,
        5,
      )
  }
}
function stem(b, k, n) {
  const trunk = [
    [1.481, 0.41],
    [1.456, 0.619],
    [1.311, 0.757],
    [1.285, 0.819],
    [1.171, 0.882],
    [1.094, 1.012],
    [0.93, 1.071],
    [0.642, 1.387],
    [0.528, 1.772],
    [0.516, 1.958],
    [0.624, 2.185],
    [0.632, 2.251],
    [0.424, 2.369],
    [0.314, 2.668],
    [0.247, 2.813],
    [0.271, 3.279],
    [0.384, 3.476],
    [0.284, 3.798],
    [0.177, 3.861],
    [0.147, 4.214],
    [0.083, 4.42],
  ]
  const profile = k
    ? trunk
    : [
        [1.447, 0.436],
        [1.169, 1.036],
        [0.59, 1.31],
        [0.541, 2.217],
        [0.289, 2.49],
        [0.227, 3.93],
        [0.074, 4.42],
      ]
  turned(
    b,
    0,
    0,
    0,
    profile,
    (i, j) => (j % 5 === 1 ? pale : j % 3 === 0 ? sand : jade),
    (i, j) => (j % 5 === 1 || j % 3 === 0 ? S.marble : M.copper),
    n,
  )
  if (k) {
    for (let j = 0; j < 16; j++) {
      const a = (tau * j) / 16
      jewel(b, ...point(a, 1.129, 0.952), 0.081, 0.118, j % 2 ? brown : shine, M.brass, 7, 4)
      if (k === 2)
        pipe(
          b,
          trunk.slice(6, 10).map(([r, y]) => point(a, r, y)),
          0.043,
          brown,
          M.brass,
          6,
        )
    }
  }
  dish(b, k, n, 2.164, 2.163)
  dish(b, k, n, 1.172, 3.756)
  if (k)
    for (let [r, y] of [
      [1.159, 0.901],
      [0.563, 2.309],
      [0.29, 3.837],
    ]) {
      turned(
        b,
        0,
        0,
        0,
        [
          [r, y - 0.025],
          [r + 0.018, y],
          [r, y + 0.022],
        ],
        0xc48739,
        M.bulb,
        n,
      )
    }
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3
    const end = 4.731 + i * 0.797
    const spiral = (t) =>
      point(a + 2.472 * t, t * t * (1.148 - 0.197 * i), 4.187 + t * (end - 4.187) + 0.198 * sin(t * PI))
    pipe(b, pathOf(k ? 18 : 7, spiral), 0.063 - i * 0.008, jade, M.copper, k === 2 ? 9 : 5)
    pivot(b, ...spiral(1), a + 3.27, () => swift(b, k, i))
  }
  if (k) {
    const r = 0.427
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5
      pipe(
        b,
        pathOf(k === 2 ? 19 : 9, (t) => point(a + 2.434 * t, r * sin(t * PI), 4.017 + 1.919 * t)),
        0.029,
        brown,
        M.brass,
        k === 2 ? 6 : 4,
      )
    }
  }
}
export const jetCount = 16
export function fountain(b, k) {
  masonry(b, k, k === 2 ? 144 : k ? 96 : 48)
  stem(b, k, k === 2 ? 96 : k ? 48 : 24)
  for (let j = 0; j < jetCount; j++) {
    const a = (tau * (j + 0.5)) / jetCount
    const r = 4.735
    const x = r * sin(a),
      z = r * cos(a)
    if (k) {
      turned(
        b,
        x,
        0,
        z,
        [
          [0.194, 0.527],
          [0.147, 0.626],
          [0.113, 0.634],
          [0.084, 0.751],
          [0.066, 0.784],
          [0.039, 0.784],
          [0.032, 0.751],
        ],
        gold,
        M.brass,
        k === 2 ? 14 : 7,
      )
      jewel(b, x, 0.652, z, 0.096, 0.04, 0x544331, M.copper, 7, 3)
      if (k === 2)
        for (let i = 0; i < 5; i++) {
          jewel(
            b,
            x + 0.13 * sin(a + (i * tau) / 5),
            0.626,
            z + 0.13 * cos(a + (i * tau) / 5),
            0.017,
            0.018,
            bronze,
            M.brass,
            6,
            3,
          )
        }
    }
    jewel(b, x, 0.637, z, 0.144, 0.034, 0x93d9f9, M.bulb, k ? 9 : 4, k ? 4 : 2)
  }
}
