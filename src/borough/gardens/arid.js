// Each plant has a stable phyllotaxis and spine layout across tiers.
import {
  F,
  turn,
  unit,
  radial,
  plus,
  alpha,
  cross,
  scale,
  bladeOf,
  lamina,
  lash,
  round,
  petal,
  socket,
} from './leafwork.js'
import { pipe, pathOf } from '../../craft.js'
import { tau } from '../../bell/iron.js'
const { cos, sin, PI, sqrt, max, min } = Math
const yellow = 0xedbe58,
  honey = 0xb58032,
  straw = 0xf2d392,
  olive = 0x55742a
function desertRose(b, k, p, dir, c, size) {
  const stalk = socket(dir)
  if (!k) {
    round(b, 0, p, size * 0.66, size * 0.67, c)
    return
  }
  for (let i = 0; i < (k > 1 ? 10 : 6); i++) {
    const t = i % 2
    petal(
      b,
      k,
      p,
      stalk,
      i * turn,
      size * (0.97 - 0.396 * t),
      size * 0.473,
      0.004,
      (0.61 + t * 0.22) * size,
      c,
      F.iris,
      { curl: -0.159, n: k === 3 ? 3 : 1, m: k === 3 ? 4 : 2, power: 0.58 },
    )
  }
  round(b, k === 3 ? 1 : 0, alpha(p, dir, size * 0.56), 0.223 * size, 0.183 * size, 0xffd849)
}
export function barrel(b, k) {
  // 23 fluted ribs which gather under the woolly apical disk.
  const lobes = 23,
    N = [12, 23, 69, 138][k],
    L = [6, 7, 15, 23][k]
  const R = 0.427,
    H = 0.816
  function pt(angle, t) {
    const r =
      R *
      (0.918 + 0.029 * sin(5 * angle + 0.23) + 0.074 * cos(lobes * angle)) *
      max(0.002, sin(PI * (0.127 + 0.872 * t))) ** 0.692
    return radial(angle, r, H * t - 0.03)
  }
  lamina(b, N, L, 0x6c8a24, F.barrel, (u, t) => pt((u + 1) * PI, t))
  if (k) {
    for (let j = 0; j < lobes; j++) {
      const a = (j * tau) / lobes
      const count = [0, 3, 7, 12][k]
      const S = sin(a),
        C = cos(a)
      for (let i = 0; i < count; i++) {
        let t = 0.063 + 0.872 * (i / count) ** 0.866
        let p = pt(a, t)
        let n = unit([S, (t - 0.454) * 1.56, C])
        const base = alpha(p, n, 0.003)
        if (k === 3) {
          const q = alpha(p, n, 0.009)
          // Small radial fans of pale spines on the ridges.
          for (let l = 0; l < 6; l++) {
            const angle = (l * PI) / 3 + 0.441 * sin(i * 14.21 + j * 8.103) + 0.069 * cos(l + j * 6.22)
            const size = 0.028 + 0.021 * sin(j * 4.6 + i * 1.32 + l * 5.33) ** 2
            const point = alpha(q, n, 0.03)
            point[0] += size * C * cos(angle)
            point[1] += size * sin(angle)
            point[2] -= size * S * cos(angle)
            const strip = 0.0021
            b.quad(
              [q[0] + strip * C, q[1], q[2] - strip * S],
              [q[0] - strip * C, q[1], q[2] + strip * S],
              point,
              point,
              l % 2 ? yellow : straw,
              F.spine,
            )
            b.quad([q[0], q[1] + strip, q[2]], [q[0], q[1] - strip, q[2]], point, point, straw, F.spine)
          }
        }
        if (k >= 2) lash(b, base, alpha(base, n, 0.052), 0.0037, i % 3 ? yellow : honey, F.spine)
      }
      if (k === 2)
        pipe(
          b,
          pathOf(8, (t) => pt(a, t)),
          0.0041,
          honey,
          F.spine,
          3,
        )
    }
  }
  round(b, k, [0, H - 0.049, 0], 0.173, 0.067, 0xe1b74e, F.spine)
  if (k >= 2) {
    for (let i = 0; i < (k === 3 ? 58 : 14); i++) {
      const f = i / (k === 3 ? 58 : 14),
        r = 0.152 * sqrt(f),
        v = i * turn
      const q = radial(v, r, H + 0.003 - 0.023 * f)
      round(b, 0, q, 0.018, 0.017 + 0.02 * (1 - f), i % 2 ? straw : yellow, F.spine)
    }
  }
  for (let i = 0; i < (k ? 6 : 2); i++) {
    const a = (tau * i) / 6 - 0.138
    desertRose(
      b,
      min(2, k),
      radial(a, 0.129, 0.793),
      [sin(a) * 0.3, 1, cos(a) * 0.3],
      i % 2 ? 0xffd74b : 0xfba51c,
      0.047,
    )
  }
}
export function agave(b, k) {
  const n = [11, 19, 33, 42][k]
  const colour = [0x668963, 0x5d8565, 0x89a067, 0x88a982, 0x759970, 0x83a789]
  for (let i = 0; i < n; i++) {
    const f = i / n,
      t = f * PI * 0.52 - 0.023
    const r = 0.683 * cos(t) * (1 + sin(i * 3.814) * 0.092)
    const h = 0.095 + 0.691 * sin(t) + 0.061 * sin(i * 7.341)
    const p = radial(i * turn, 0.048 * (1 - f), -0.025 + 0.214 * f)
    const w = 0.119 + 0.048 * cos(i * 0.697) ** 2 - 0.071 * f
    const a = i * turn + 0.019 * cos(i * 4.71)
    const edge = bladeOf(
      b,
      k,
      p,
      a,
      r,
      h,
      w,
      0.137 * cos(t) - 0.087 * sin(t),
      colour[i % colour.length],
      F.sword,
      {
        cup: 0.529,
        wide: 0.006,
        power: 0.789,
        wave: 0.031,
        twist: sin(i * 0.7) * 0.288,
        curve: -0.061 * cos(t),
        spline: -0.063 * (1 - f),
        side: 0.061 * sin(7.41 * i),
        m: [3, 4, 7, 13][k],
        n: [1, 2, 4, 6][k],
      },
    )
    if (k === 3)
      for (let e of [-1, 1])
        pipe(
          b,
          pathOf(11, (t) => edge(e, t)),
          0.0019,
          0xd7c460,
          F.spine,
          3,
        )
  }
}
const branches = [
  // parent, azimuth of pad face, angle, height, width
  [-1, -0.022, 0.051, 0.472, 0.252],
  [0, 0.114, -0.618, 0.391, 0.272],
  [0, 1.341, 0.647, 0.423, 0.282],
  [0, -0.367, 0.222, 0.468, 0.292],
  [1, -0.853, 0.093, 0.426, 0.257],
  [3, -0.269, 0.657, 0.366, 0.243],
  [3, -0.326, -0.425, 0.417, 0.235],
  [5, 0.529, -0.247, 0.417, 0.249],
  [4, -0.173, 0.433, 0.347, 0.219],
  [2, 0.788, 0.711, 0.328, 0.212],
  [6, -0.667, -0.303, 0.346, 0.189],
]
export function opuntia(b, k) {
  let roots = []
  for (let [j, [parent, a, d, h, w]] of branches.entries()) {
    const top = parent < 0 ? [0, -0.031, 0] : roots[parent]
    const X = radial(a + PI / 2, cos(d), -sin(d))
    const Y = radial(a, sin(d) * 0.213, cos(d))
    const T = unit(alpha(Y, radial(a + PI / 2), sin(d)))
    const Z = unit(cross(X, T))
    const point = (u, v, z) => alpha(alpha(alpha(top, X, u * w * 0.5), T, h * v), Z, z)
    roots.push(point(0, 0.88, 0))
    const n = [6, 8, 14, 21][k],
      m = [5, 6, 11, 15][k]
    function pad(u, t) {
      const r = max(0.002, sin(t * PI)) ** 0.638
      const width = r * (0.686 + 0.522 * t)
      return point(sin(u) * width, t, r * 0.037 * cos(u))
    }
    lamina(b, n, m, [0x4b7536, 0x59834a, 0x62763c, 0x709249][j % 4], F.flat, (u, v) => pad((u + 1) * PI, v))
    if (k > 1) {
      for (let i = 0; i < (k === 3 ? 38 : 12); i++) {
        const t = 0.146 + i * (0.776 / (k === 3 ? 38 : 12))
        const p = pad(turn * i, t)
        const N = unit(plus(scale(X, 0.27 * sin(turn * i)), scale(Z, cos(turn * i))))
        lash(b, p, alpha(p, N, 0.008), 0.0047, honey, F.spine)
        if (k === 3 && i % 2 === 0) {
          let q = alpha(p, N, 0.029)
          q[1] += 0.013
          lash(b, p, q, 0.0015, straw, F.spine)
        }
      }
    }
    if (j === 10 || j === 7 || j === 8 || j === 9) {
      const p = point(0.11, 0.969, 0.009)
      const r = j === 9 ? 0.041 : 0.057
      round(b, k, p, r * 0.636, r, 0xb22136, F.bud)
      desertRose(b, k, alpha(p, T, r * 0.724), T, j === 8 ? 0xe78926 : 0xef5936, r)
      if (j === 7 || j === 10) {
        round(b, k, point(-0.62, 0.849, -0.019), 0.042, 0.054, 0xd2324e, F.bud)
        round(b, k, point(-0.37, 0.932, 0.025), 0.031, 0.059, 0xbb2237, F.bud)
      }
    }
  }
}
export const arid = [barrel, agave, opuntia]
