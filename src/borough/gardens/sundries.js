import { M, tau, jewel } from '../../bell/iron.js'
import { turned, pipe, pathOf, pivot } from '../../craft.js'
import { S } from '../patina.js'
import { rng } from '../../land.js'
const { sin, cos } = Math
const golden = 0xd6963c,
  cork = 0x8f6633,
  ivory = 0xffecc0
export function preserves(b, k) {
  // The same parcel of shelf can hold two covered jars and a tall
  // cordial, set against the coloured canvas on the back of the cart.
  if (!k) {
    b.tube(-0.069, 0.0, 0, 0.064, 0.171, 0xd2993f, M.ceramic, 5)
    b.tube(0.075, 0.0, 0, 0.056, 0.287, 0x335348, M.ceramic, 5)
    return
  }
  const n = k === 2 ? 12 : 7
  for (let [x, z, col] of [
    [-0.09, 0.067, 0xb94329],
    [0.042, 0.087, 0xe8a633],
    [0.09, -0.057, 0x334f37],
    [-0.051, -0.091, 0x5c3622],
  ]) {
    const tall = z < 0
    const p = tall
      ? [
          [0.039, 0],
          [0.055, 0.013],
          [0.055, 0.179],
          [0.052, 0.208],
          [0.026, 0.239],
          [0.023, 0.326],
          [0.027, 0.331],
          [0.025, 0.346],
        ]
      : [
          [0.044, 0],
          [0.061, 0.011],
          [0.061, 0.128],
          [0.052, 0.151],
          [0.051, 0.157],
        ]
    turned(b, x, 0, z, p, col, S.porcelain, n)
    b.tube(
      x,
      tall ? 0.335 : 0.156,
      z,
      tall ? 0.026 : 0.056,
      tall ? 0.027 : 0.015,
      tall ? cork : golden,
      tall ? M.wood : M.brass,
      n,
    )
    b.tube(x, tall ? 0.071 : 0.041, z, tall ? 0.056 : 0.062, tall ? 0.104 : 0.057, ivory, M.flat, n)
    if (k === 2) {
      const y = tall ? 0.126 : 0.067
      jewel(b, x, y, z + 0.06, 0.016, 0.035, col, S.porcelain, 8, 4)
      b.box(x, y + 0.027, z + 0.06, 0.043, 0.003, 0.002, cork, M.flat)
      if (!tall) {
        // A tied fabric cap. Scalloped hem from the drawstring.
        const at = (i, t) => {
          const a = (i * tau) / 12,
            r = t ? 0.071 : 0.05
          return [x + r * sin(a), t ? 0.134 - (i % 2) * 0.016 : 0.174, z + r * cos(a)]
        }
        for (let j = 0; j < 12; j++)
          b.quad(at(j, 0), at(j + 1, 0), at(j + 1, 1), at(j, 1), j % 2 ? 0xd46746 : ivory, M.flat)
      }
    }
  }
}
export function asters(b, k) {
  const r = rng(822)
  const white = 0xfff8eb
  for (let i = 0; i < (k === 2 ? 54 : k ? 31 : 16); i++) {
    const u = (r() - 0.5) * 0.518,
      v = (r() - 0.5) * 0.464
    const a = r() * tau
    const q = [u + 0.096 * sin(a), 0.316 + 0.332 * r(), v + 0.097 * cos(a)]
    const s = 0.041 + 0.04 * r()
    if (k) {
      const d = [u, 0.061, v]
      b.quad(
        [u - 0.006, 0.061, v],
        [u + 0.006, 0.061, v],
        [q[0] + 0.003, q[1], q[2]],
        [q[0] - 0.003, q[1], q[2]],
        0x599235,
        S.vine,
      )
      const y = q[1] * 0.495,
        x = (q[0] + u) * 0.5,
        z = (q[2] + v) * 0.5
      for (let f of [-1, 1]) {
        b.quad(
          [x, y, z],
          [x + 0.072 * f, y + 0.076, z + 0.055],
          [x + 0.177 * f, y + 0.104, z - 0.052],
          [x + 0.093 * f, y + 0.017, z - 0.068],
          f > 0 ? 0x659233 : 0x499442,
          S.vine,
        )
      }
    }
    const at = (w, t, g) => [
      q[0] + s * t * cos(w),
      q[1] + g * s + 0.321 * s * t * cos(w + a),
      q[2] + s * t * sin(w),
    ]
    const pieces = k === 2 ? 8 : k ? 5 : 3
    for (let j = 0; j < pieces; j++) {
      const theta = (tau * j) / pieces + a
      b.quad(
        q,
        at(theta - 0.58, 0.821, 0.091),
        at(theta, 1.16, 0.367),
        at(theta + 0.551, 0.839, 0.13),
        white,
        S.bloom,
      )
    }
    if (k === 2) jewel(b, ...q, s * 0.394, s * 0.396, 0xf6b432, M.flat, 5, 2)
    else
      b.quad(
        at(0, 0.38, 0.182),
        at(1.57, 0.38, 0.182),
        at(3.14, 0.38, 0.182),
        at(4.71, 0.38, 0.182),
        0xeab644,
        M.flat,
      )
  }
}
export function hanging(b, k) {
  // Wicker hanging bowl, three chains, a mass of little trailing vines.
  if (k) {
    const n = k === 2 ? 13 : 8
    for (let i = 0; i < 3; i++) {
      const a = (i * tau) / 3
      if (k === 2)
        pipe(
          b,
          [
            [0, 0.698, 0],
            [0.256 * sin(a), 0.084, 0.256 * cos(a)],
          ],
          0.009,
          0x6d5c3a,
          M.brass,
          4,
        )
      else b.beam([0, 0.698, 0], [0.256 * sin(a), 0.084, 0.256 * cos(a)], 0.012, 0x605640, M.brass)
    }
    turned(
      b,
      0,
      0,
      0,
      [
        [0.013, -0.177],
        [0.142, -0.138],
        [0.213, -0.074],
        [0.266, 0.037],
        [0.266, 0.081],
        [0.234, 0.088],
      ],
      0x985836,
      M.wood,
      n,
    )
  } else b.tube(0, -0.147, 0, 0.119, 0.237, 0x905439, M.wood, 7, 0.24)
  jewel(b, 0, 0.102, 0, 0.269, 0.304, 0x3c6e2e, S.vine, k ? 11 : 6, k ? 6 : 4)
  const r = rng(671)
  const count = k === 2 ? 23 : k ? 11 : 5
  for (let i = 0; i < count; i++) {
    const a = i * 2.3999631
    const ly = 0.069 + 0.547 * r()
    const length = ly / (k === 2 ? 7 : 4)
    const at = (t, w, y = 0) => {
      const radius = 0.247 + 0.037 * t + 0.038 * sin(t * 0.911 + a)
      return [sin(a) * radius + w * cos(a), 0.15 - t * ly + y, cos(a) * radius - w * sin(a)]
    }
    if (k === 2)
      pipe(
        b,
        pathOf(6, (t) => at(t, 0)),
        0.005,
        0x5a7732,
        S.vine,
        3,
      )
    const n = k === 2 ? 7 : 3
    for (let j = 0; j < n; j++) {
      const t = j / n,
        u = (j + 1) / n
      const sign = j % 2 ? 1 : -1
      b.quad(
        at(t, 0),
        at(t, 0.057 * sign, 0.034),
        at(u, 0.137 * sign, 0.007),
        at(u, 0.023 * sign, 0.021),
        j % 2 ? 0x60843e : 0x337039,
        S.vine,
      )
      if (k && j % 3 === 0) jewel(b, ...at(t, 0.046 * sign), 0.026, 0.043, 0xfff7d4, S.bloom, 5, 3)
    }
  }
}
