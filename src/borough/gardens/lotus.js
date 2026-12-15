import { F, turn, radial, lamina, bladeOf, lash, petiole, petal, socket, round } from './leafwork.js'
import { tau, jewel } from '../../bell/iron.js'
import { pipe, pathOf, turned } from '../../craft.js'
const { cos, sin, abs } = Math
const green = 0x64772d,
  lime = 0xb5ab42,
  cream = 0xffefa8,
  seed = 0xe08823
function collar(b, k, spot, r, lotus) {
  const n = lotus ? [6, 9, 24, 52][k] : [7, 10, 26, 42][k],
    f = lotus ? 0.09 : 0.23
  const depth = lotus ? 0.051 : 0.003
  function at(a, t) {
    const D = r * t
    const d = sin(a * 7) * 0.028 + 0.018 * sin(a * 14 + 0.7)
    return [
      spot[0] + D * sin(a) * (1 + d),
      spot[1] + depth * t * t + D * (lotus ? 0.187 : 0.018) * sin(a * 3 + 0.37) * t,
      spot[2] + D * cos(a) * (1 + d),
    ]
  }
  const c = lotus ? 0x497641 : 0x3b6935
  const angle = (t) => (lotus ? t * tau : f + t * (tau - 2 * f))
  lamina(b, n, [1, 2, 3, 5][k], c, lotus ? F.lotus : F.pad, (u, t) =>
    at(angle((u + 1) * 0.5), 0.003 + t * 0.997),
  )
  if (k === 3) {
    pipe(
      b,
      pathOf(n, (t) => at(angle(t), 1)),
      0.002,
      0x8d9537,
      F.cord,
      4,
    )
    for (let i = 0; i < 10; i++) {
      const a = angle(i / 10)
      pipe(
        b,
        pathOf(4, (v) => at(a, 0.021 + v * 0.814)),
        (t) => 0.0027 - t * 0.002,
        0x6f9538,
        F.cord,
        4,
      )
    }
  }
}
function bloom(b, k, P, h, r, pink) {
  const q = [P[0], h, P[2]],
    basis = socket([0.094, 0.987, -0.087])
  petiole(b, k, P, q, 0.0071, green)
  const ranks = pink ? [11, 9, 6] : [13, 11, 7]
  for (let j = 0; j < (k ? ranks.length : 2); j++) {
    const N = k ? ranks[j] : 6
    for (let i = 0; i < N; i++) {
      const a = (tau * (i + 0.4 * j)) / N + 0.13
      const colour = pink ? [0xf29cad, 0xf9cacb, 0xffe3c6] : [0x7357c9, 0x9685d6, 0xceafe5]
      const L = r * (1.1 - j * 0.276)
      const tilt = (pink ? 0.494 : 0.233) + j * 0.192 + 0.144 * sin(i * 3.723)
      petal(
        b,
        k,
        q,
        basis,
        a,
        L,
        r * (pink ? 0.353 : 0.186) * (1 - 0.116 * j),
        r * (0.039 * j - 0.065),
        tilt * r,
        colour[j],
        F.petal,
        {
          curl: pink ? -0.264 : -0.121,
          cup: 17 / 71,
          power: pink ? 0.531 : 0.972,
          off: 0.052 * r,
          twist: 0.086 * cos(4.184 * i),
          n: [1, 1, 2, 4][k],
          m: [1, 2, 3, 6][k],
        },
      )
    }
  }
  const top = h + r * 0.477
  if (pink) {
    turned(
      b,
      q[0],
      h,
      q[2],
      [
        [r * 0.069, 0],
        [r * 0.123, r * 0.124],
        [r * 0.223, r * 0.343],
        [r * 0.193, r * 0.366],
        [0.0001, r * 0.358],
      ],
      0xeeb344,
      F.seed,
      k === 3 ? 17 : 8,
    )
    if (k >= 2)
      for (let i = 0; i < 7; i++)
        round(
          b,
          1,
          [q[0] + r * 0.139 * sin((i * tau) / 7), h + 0.368 * r, q[2] + r * 0.139 * cos((i * tau) / 7)],
          0.018 * r,
          0.017 * r,
          0x996029,
        )
  } else
    jewel(
      b,
      q[0],
      h + r * 0.197,
      q[2],
      0.33 * r,
      0.184 * r,
      0xf7a528,
      F.seed,
      k >= 2 ? 12 : 6,
      k >= 2 ? 7 : 3,
    )
  if (k > 1)
    for (let i = 0; i < (k === 3 ? 38 : 13); i++) {
      const a = i * turn,
        r0 = r * (0.221 + 0.128 * abs(sin(i * 1.367)))
      const lo = [q[0] + r * 0.236 * cos(a), h + 0.071 * r, q[2] + r * 0.236 * sin(a)]
      const hi = [q[0] + r0 * cos(a), top + 0.091 * r * sin(a * 4), q[2] + r0 * sin(a)]
      lash(b, lo, hi, 0.018 * r, lime, F.iris)
      if (k === 3) round(b, 0, hi, 0.026 * r, 0.049 * r, cream, F.seed)
    }
}
export function floating(b, k) {
  collar(b, k, [0.216, 0.004, 0.063], 0.183, false)
  collar(b, k, [-0.149, 0.011, -0.093], 0.242, false)
  bloom(b, k, [0.088, -0.041, -0.174], 0.115, 0.143, false)
}
export function broadLotus(b, k) {
  const P = [0, -0.007, 0]
  for (let i = 0; i < 4; i++) {
    const a = i * turn - 0.218
    const r = i === 2 ? 0.341 : 0.279
    const q = radial(a, 0.289 + 0.063 * sin(3.187 * i), 0.217 + 0.096 * i + 0.075 * sin(7.47 * i))
    petiole(b, k, P, q, 0.0083, green)
    collar(b, k, q, r, true)
  }
  bloom(b, k, [0.086, -0.093, 0.053], 0.748, 0.206, true)
}
export function papyrus(b, k) {
  for (let j = 0; j < [5, 8, 11, 11][k]; j++) {
    let a = j * turn
    const r = 0.143 + 0.172 * sin(j * 9.11) ** 2,
      y = 0.76 + 0.768 * cos(j * 4.061) ** 2
    const q = radial(a, r, y),
      p = radial(a, 0.046, -0.051)
    petiole(b, k, p, q, 0.0087, 0x748431)
    const n = [8, 13, 28, 47][k]
    for (let i = 0; i < n; i++) {
      const w = i * turn + j * 0.445
      const reach = (0.131 + 0.161 * sin(w * 7.323) ** 2) * (1 - (0.5 * i) / n)
      const h = (i / n - 0.281) * 0.301
      const pen = bladeOf(
        b,
        k,
        q,
        w,
        reach,
        h,
        k === 0 ? 0.027 : k === 1 ? 0.017 : 0.0058,
        0.073,
        i % 3 === 1 ? 0x87962c : 0x486b2c,
        F.plume,
        { n: 1, m: [1, 2, 3, 4][k], power: 0.392 },
      )
      if (k === 3 && i % 4 === 0) {
        const o = pen(0, 1)
        for (let l = 0; l < 5; l++)
          bladeOf(b, 1, o, w + l * turn, 0.023, 0.018, 0.004, 0.016, 0xaf9e27, F.plume, {
            m: 1,
            n: 1,
            power: 0.58,
          })
      }
    }
  }
}
export const aquatic = [floating, broadLotus, papyrus]
