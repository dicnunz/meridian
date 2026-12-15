import {
  F,
  turn,
  radial,
  unit,
  plus,
  sub,
  alpha,
  bladeOf,
  petal,
  socket,
  lash,
  round,
  petiole,
} from './leafwork.js'
import { pipe, pathOf } from '../../craft.js'
import { tau } from '../../bell/iron.js'
const { PI, sin, cos, min, max, abs } = Math
const dark = 0x205036,
  apple = 0x76a041,
  pear = 0xb7bb52,
  moss = 0x6f6e35,
  bark = 0x745236
const pollen = 0xfabc37,
  linen = 0xffedd9,
  cream = 0xf8e5bc,
  crimson = 0xb0234c
const old = 0x788560
function roots(b, k) {
  if (!k) return
  const many = [0, 5, 12, 17][k]
  for (let j = 0; j < many; j++) {
    let a = j * turn
    const points = pathOf([1, 4, 7, 14][k], (t) => {
      const r = 0.044 + 0.19 * t + 0.023 * sin(t * 6.3 + j)
      const v = a + sin(t * 5.793 + a) * 0.419
      const h = 0.026 + 0.016 * sin(17 * t) - 0.179 * t ** 5
      return radial(v, r, h)
    })
    pipe(
      b,
      points,
      (t) => 0.0069 - 0.003 * t,
      (i, u) => (u > points.length - 3 ? apple : 0xa9b899),
      F.cord,
      k > 1 ? 5 : 3,
    )
  }
}
function column(b, k, P, Q, r, c = apple) {
  petiole(b, k, P, Q, r, c, F.cord)
}
function mothFlower(b, k, p, d, size, type) {
  const ax = socket(d)
  const purple = type === 2,
    dance = type === 1
  const background = purple ? 0xb65183 : dance ? 0xbd5817 : 0xe2d8bc
  const middle = purple ? 0xf594b6 : dance ? 0xffc617 : 0xfef3e3
  const lip = purple ? 0xa01656 : dance ? 0xffcd26 : 0xf49d72
  if (k <= 0) {
    const q = alpha(p, ax.N, 0.019)
    for (let j = 0; j < 3; j++)
      petal(b, k, q, ax, (j * tau) / 3, size, size * 0.827, 0.001, size * 0.193, middle, F.petal)
    return
  }
  // Three narrow sepals behind two larger petals. Cattleya has a
  // deep ruffled lip. The yellow fan of Gomesa hangs downwards.
  for (let i = 0; i < 3; i++) {
    const a = (i * tau) / 3
    const w = (purple ? 0.303 : dance ? 0.271 : 0.447) * size
    petal(b, k, p, ax, a, size * 0.982, w, 0, size * 0.127, background, F.petal, {
      wide: -0.208,
      power: 0.531,
      cup: 0.138,
      curl: -0.143,
      twist: 0.121 * i,
    })
  }
  for (let e of [-1, 1]) {
    const a = e * (dance ? 0.97 : 1.221)
    const w = (dance ? 0.367 : purple ? 0.571 : 0.652) * size
    const n = dance ? max(1, k - 1) : k
    petal(b, n, p, ax, a, size * 1.05, w, 0.005, size * 0.237, middle, dance ? F.iris : F.petal, {
      cup: 0.241,
      curl: 0.169,
      twist: -0.19 * e,
      rag: purple ? 0.129 : 0.044,
      bend: 0.149 * e,
      power: purple ? 0.691 : 0.462,
      wide: -0.571,
    })
  }
  const r = dance ? 1.341 : purple ? 0.73 : 0.478
  const w = dance ? 0.905 : purple ? 0.729 : 0.354
  petal(
    b,
    k,
    p,
    ax,
    PI,
    size * r,
    size * w,
    size * 0.181,
    dance ? size * 0.386 : size * 0.572,
    lip,
    F.vein,
    {
      curl: 0.364,
      power: 0.446,
      cup: purple ? 0.631 : 0.317,
      rag: dance ? 0.094 : 0.129,
      n: k === 3 ? 10 : k === 2 ? 6 : 3,
      m: k === 3 ? 9 : k === 2 ? 5 : 3,
      wide: -0.848,
    },
  )
  if (k >= 2) {
    for (let e of [-1, 1]) {
      const lo = alpha(p, ax.U, e * 0.062 * size)
      petal(
        b,
        k - 1,
        lo,
        ax,
        2.518 * e,
        size * 0.331,
        size * 0.127,
        size * 0.193,
        size * 0.332,
        dance ? 0x7f4321 : crimson,
        F.petal,
        { bend: e * 0.633 },
      )
    }
    const f = alpha(p, ax.N, size * 0.348)
    column(b, k, p, f, size * 0.138, cream)
    round(b, min(k - 1, 2), f, size * 0.195, size * 0.142, linen, F.bud)
    round(b, 0, alpha(f, ax.N, size * 0.172), size * 0.071, size * 0.098, pollen, F.seed)
  }
}
function amabilis(b, k) {
  roots(b, k)
  for (let j = 0; j < [4, 6, 9, 9][k]; j++) {
    const a = (j % 2 ? 1 : -1) * 1.635 + 0.556 * sin(j * 7.842)
    const n = j / 9
    bladeOf(
      b,
      k,
      [0, n * 0.094, 0],
      a,
      0.417 - 0.139 * n,
      -0.141 + 0.281 * n,
      0.133 - 0.042 * n,
      0.119 + 0.031 * sin(j),
      [dark, 0x286941, 0x265731, 0x376934][j % 4],
      F.blade,
      { cup: 0.216, twist: 0.48 * cos(turn * j), wide: 0.17, power: 0.424, pitch: 0.314 * sin(7.327 * j) },
    )
  }
  for (let e of [-1, 1]) {
    const h = e === 1 ? 0.761 : 0.538
    const tip = [0.193 * e, h, 0.19]
    const path = (t) => [
      e * (0.069 + 0.061 * sin(6.138 * t) + t * 0.117),
      h * (t + 0.086 * sin(2.033 * t)),
      0.198 * t * t,
    ]
    pipe(b, pathOf(k >= 2 ? 11 : 5, path), (t) => 0.007 - 0.002 * t, 0x586033, F.cord, k === 3 ? 7 : 4)
    const post = [e * 0.098, h * 0.817, 0.097]
    if (k) column(b, k, [0.098 * e, 0, 0.097], post, 0.0051, bark)
    for (let i = 0; i < 4; i++) {
      const t = 0.394 + 0.151 * i
      const p = path(t)
      let side = i % 2 ? e : -e
      let dir = unit([side * 0.427 + 0.148 * e, 0.046 + 0.177 * cos(i * 7.11), 1])
      const to = plus(p, [0.092 * side, 0.012, 0.062 + 0.021 * sin(i)])
      column(b, k, p, to, 0.0039, old)
      mothFlower(b, k, to, dir, 0.098 - 0.006 * i, 0)
    }
    for (let t of [0.917, 1]) round(b, k, path(t), 0.021, 0.032, t > 0.92 ? pear : cream, F.bud)
  }
}
function gomesa(b, k) {
  roots(b, k)
  for (let j = 0; j < [7, 11, 13, 15][k]; j++) {
    let a = j * turn
    const h = 0.191 + 0.213 * abs(sin(j * 4.21))
    const p = radial(a, 0.078 + 0.039 * sin(j * 4.17), 0.126 + 0.072 * sin(4.271 * j))
    if (k)
      round(
        b,
        min(k - 1, 1),
        radial(a, 0.082 + 0.039 * sin(j * 4.17), p[1] * 0.443),
        0.023,
        p[1] * 0.61,
        0x779131,
        F.bud,
      )
    bladeOf(b, k, p, a, 0.246 + cos(j * 8.34) * 0.133, h, 0.038, 0.163, 0x3c711c, F.sword, {
      wave: 0.017,
      power: 0.555,
      cup: 0.43,
      pitch: sin(j * turn),
    })
  }
  for (let j = 0; j < 3; j++) {
    const a = j * turn,
      h = 0.784 + 0.251 * sin(j * 5.62)
    const P = radial(a, 0.053, 0.064),
      Q = radial(a, 0.234, h)
    column(b, k, P, Q, 0.0057)
    for (let i = 0; i < (k ? 5 : 3); i++) {
      const q = a + (i % 2 ? 1.461 : -1.196)
      const n = 0.376 + 0.149 * i
      const stem = alpha(P, sub(Q, P), n)
      const tip = plus(stem, radial(q, 0.247 - 0.021 * i, 0.154))
      column(b, k, stem, tip, 0.0035)
      for (let f = 0; f < (k ? 3 : 2); f++) {
        const mid = alpha(stem, sub(tip, stem), 0.377 + f * 0.311)
        const d = radial(q + 0.734 * (f % 2 ? 1 : -1), 0.047, 0.02)
        const base = plus(mid, d)
        lash(b, mid, base, 0.0021, moss, F.cord)
        const slip = unit([0.673 * sin(q), 0.069 + 0.11 * cos(f), 1 + 0.615 * cos(q)])
        mothFlower(b, k === 3 ? 2 : k === 2 ? 1 : k && f === 2 ? 1 : 0, base, slip, 0.052 - 0.003 * i, 1)
      }
    }
    round(b, 0, Q, 0.011, 0.024, pear, F.bud)
  }
}
function cattleya(b, k) {
  roots(b, k)
  for (let i = 0; i < [6, 9, 13, 13][k]; i++) {
    const a = i * turn,
      h = 0.126 + 0.063 * sin(2.42 * i)
    const p = radial(a, 0.074, 0.012)
    const q = radial(a, 0.081 + 0.011 * sin(7.361 * i), h * 0.595)
    const end = radial(a, 0.119 + 0.039 * cos(i * 9.32), h)
    if (k) {
      pipe(b, [p, q, end], (t) => 0.011 + 0.011 * sin(PI * t), 0x698031, F.stem, k === 3 ? 8 : 5)
      if (k > 1) round(b, k - 1, end, 0.011, 0.014, 0x5e8735, F.bud)
    } else petiole(b, k, p, end, 0.012, apple)
    bladeOf(
      b,
      k,
      end,
      a,
      0.226 + 0.094 * cos(i * 3.827),
      0.144 + abs(sin(i * turn)) * 0.173,
      0.086,
      0.089,
      i % 4 === 0 ? 0x316b27 : 0x214f2a,
      F.blade,
      { power: 0.587, twist: 0.631 * cos(i), cup: 0.187 },
    )
  }
  for (let i = 0; i < 4; i++) {
    const a = i * turn + 0.186
    const P = radial(a, 0.091, 0.06),
      base = radial(a, 0.133, 0.413 + 0.076 * sin(i * turn))
    column(b, k, P, base, 0.009)
    for (let j = 0; j < 2; j++) {
      const e = j ? 1 : -1
      const p = plus(base, radial(a + e * 1.11, 0.135, 0.114 + e * 0.075))
      column(b, k, base, p, 0.0073, 0x577627)
      const d = unit([0.581 * sin(a + e * 1.061), 0.13 + 0.16 * sin(i), 0.886 + 0.327 * cos(a)])
      mothFlower(b, k, p, d, 0.129 - 0.015 * j, 2)
    }
  }
}
export const orchids = [amabilis, gomesa, cattleya]
