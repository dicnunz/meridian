import { F, turn, radial, plus, bladeOf, lash, lamina, petiole, petal, socket } from './leafwork.js'
import { pipe, pathOf } from '../../craft.js'
const { PI, sin, cos, max, abs } = Math
const dark = 0x20432b,
  lime = 0x6e903f,
  cane = 0xbc9141,
  emerald = 0x266339
export function strelitzia(b, k) {
  // Fan of leaves, curved spathes and paired blades of violet and orange.
  for (let i = 0; i < [6, 9, 12, 12][k]; i++) {
    const s = i % 2 ? 1 : -1
    const a = PI * 0.5 * s + 0.328 * sin(14.317 * i)
    const h = 0.451 + 0.421 * abs(sin(4.75 * (i + 1))) + 0.172 * sin(i * 1.7)
    const r = 0.114 + 0.269 * abs(sin(8.814 * i))
    const p = [0, -0.043, (i / 11 - 0.5) * 0.211]
    const q = plus(p, radial(a, r, h))
    petiole(b, k, p, q, 0.017, 0x517444)
    bladeOf(
      b,
      k,
      q,
      a,
      0.177 + 0.29 * abs(cos(6.93 * i)),
      0.372 + 0.341 * sin(1.962 * i),
      0.107 + 0.041 * sin(0.33 + i * 0.843),
      0.137,
      [0x205038, 0x39693e, 0x478256, 0x25573c][i % 4],
      F.blade,
      {
        cup: 0.228,
        power: 0.531,
        twist: 0.517 * sin(i * 0.712),
        pitch: 0.347 * cos(0.816 * i),
        wide: -0.17,
        side: 0.081 * sin(i * 0.89),
        rib: lime,
      },
    )
  }
  for (let i = 0; i < 3; i++) {
    const a = turn * i - 0.572
    const P = radial(a, 0.239 + 0.153 * sin(i * 7.1), [1.471, 1.033, 1.717][i])
    const Q = plus(P, radial(a, 0.03, -0.123))
    petiole(b, k, [0, -0.02, 0], Q, 0.013, 0x697f37)
    petiole(b, k, Q, P, 0.014, 0x738340)
    const co = cos(a),
      si = sin(a)
    const pos = (x, y, z) => [P[0] + co * x + si * z, P[1] + y, P[2] + co * z - si * x]
    const edge = pos(0, 0.039, 0.289)
    if (!k) {
      lash(b, P, edge, 0.027, 0xb34418, F.iris)
      lash(b, P, pos(0, 0.133, 0.087), 0.048, 0xf07d17, F.iris)
      continue
    }
    // The dark green bract open along its top, with a bright scarlet rim.
    for (let e of [-1, 1]) {
      lamina(b, k === 3 ? 6 : 2, k === 3 ? 13 : 5, e === 1 ? 0x667d44 : 0x5f7137, F.blade, (u, v) => {
        const t = (u + 1) * PI * 0.408,
          d = (0.7 + sin(PI * v)) * (1 - v)
        return pos(e * 0.041 * sin(t) * d, 0.062 * v + 0.037 * d * (0.373 - cos(t)), 0.296 * v)
      })
      if (k > 1)
        pipe(
          b,
          pathOf(10, (t) => pos(0.024 * e * (1 - t), 0.023 + 0.046 * t + 0.024 * sin(PI * t), 0.273 * t)),
          0.004,
          0xd1502f,
          F.iris,
          5,
        )
    }
    const axis = socket(radial(a, 1, 0.316))
    for (let j = 0; j < 5; j++) {
      const d = (j - 2) * 0.387
      const base = pos(0.006 * sin(j), 0.009, 0.079 + 0.016 * d)
      const x = sin(d) * 0.094,
        z = 0.108 * cos(d),
        h = 0.167 - 0.03 * abs(j - 2)
      const c = j === 2 ? 0xffac21 : j % 2 ? 0xf6720c : 0xf88415
      lamina(b, k === 3 ? 4 : 2, k === 3 ? 11 : 5, c, F.iris, (u, v) => {
        const w = 0.019 * (0.16 + 0.84 * max(0.0, sin(PI * v)) ** 0.743) * u
        const r = 0.002 + w
        const d = 0.017 * sin(v * PI)
        return [
          base[0] + co * (v * x + w) + si * (v * z - d),
          base[1] + v * h + 0.022 * sin(v * PI) - r * 0.189,
          base[2] + co * (v * z - d) - si * (v * x + w),
        ]
      })
    }
    for (let e of [-1, 1]) {
      const p = pos(0.01 * e, 0.038, 0.106)
      petal(b, k, p, axis, e * 1.82, 0.039, 0.011, 0, 0.126, e > 0 ? 0x3c27ae : 0x352276, F.iris, {
        wide: 0.46,
        curl: 0.6,
      })
      petal(b, k, p, axis, e * 0.276, 0.127, 0.012, 0, -0.115, 0x412295, F.iris, { wide: 0.27, curl: 0.59 })
    }
  }
}
export function monstera(b, k) {
  const p = [0, -0.033, 0],
    apex = [0.046, 1.116, 0.074]
  petiole(b, k, p, apex, 0.031, 0x4b5b2e)
  for (let i = 0; i < [6, 10, 14, 14][k]; i++) {
    const a = i * turn,
      n = i / 13,
      height = 0.37 + 0.99 * n + 0.121 * cos(i * 7.613)
    const arm = 0.37 - 0.225 * n + 0.177 * abs(cos(i * 9.179))
    const edge = radial(a, arm, height)
    petiole(b, k, [0, n * 0.8, 0], edge, 0.013 + 0.007 * n, 0x587731)
    const broad = 0.236 + 0.107 * sin(0.39 * i) ** 2,
      span = 0.499 + 0.103 * cos(i * 0.237)
    const reach = -0.121 + 0.263 * n + 0.296 * sin(i * 0.461)
    const co = cos(a),
      si = sin(a)
    const tilt = 0.247 * cos(2.432 * i)
    const curve = (u, t) => {
      const bend = 0.172 * sin(PI * t),
        x = broad * u * max(0.01, sin(t * PI)) ** 0.516 * (1.17 - 0.429 * t)
      // The lower lobes extend behind the petiole insertion.
      const fork = max(0.0, 1 - t * 2.169)
      const z = t * span - 0.322 * fork * sin(t * PI) ** 0.54 * u * u
      const y = t * reach + bend + x * tilt + 0.12 * abs(x) + x * x * 0.14 * sin(t * 31.4 + i)
      return [edge[0] + x * co + z * si, edge[1] + y, edge[2] - x * si + z * co]
    }
    const c = [0x235c30, 0x215430, 0x397038, 0x19412e, 0x50873a][i % 5]
    lamina(b, [1, 2, 6, 10][k], [3, 6, 9, 16][k], c, i < 2 ? F.blade : F.split, curve)
    if (k >= 2)
      pipe(
        b,
        pathOf(11, (v) => curve(0, v)),
        (t) => 0.009 - 0.007 * t,
        0x6f943d,
        F.cord,
        k === 3 ? 6 : 4,
      )
    if (k === 3 && i % 2 === 0)
      pipe(
        b,
        [[0, n * 0.716, 0], radial(a, 0.067, 0.426 * n), radial(a, 0.074, -0.01)],
        0.004,
        0x876139,
        F.bark,
        5,
      )
  }
}
function crown(b, k, p, a, v) {
  const c = [0x3f6c2a, 0x4c762d, 0x2f663e, 0x617e39][v % 4]
  const co = cos(a),
    si = sin(a)
  const r = 0.709 + 0.353 * sin(0.87 * v) ** 2
  const f = 0.576 + 0.441 * cos(v * 2.11),
    h = 0.438 + 0.047 * sin(v)
  const at = (t) => [p[0] + r * t * si, p[1] + f * t + h * sin(PI * t), p[2] + r * t * co]
  const n = [5, 10, 16, 21][k]
  if (k >= 2) pipe(b, pathOf(10, at), (t) => 0.019 - 0.014 * t, cane, F.stem, 5)
  else for (let j = 0; j < 5; j++) lash(b, at(j / 5), at((j + 1) / 5), 0.009, cane)
  for (let i = 0; i < n; i++)
    for (let e of [-1, 1]) {
      const t = 0.092 + (0.9 * i) / n,
        P = at(t)
      const w = 0.129 + 0.231 * sin(PI * t) ** 0.767
      const tilt = sin(53.921 * i + v * 7.19 + e) * 0.113
      const end = 0.18 + 0.19 * t + 0.063 * cos(v + i * 4.392)
      lamina(b, k >= 2 ? 2 : 1, [1, 1, 2, 4][k], c, F.plume, (u, x) => {
        const tip = 0.217 * t * t
        const dx = w * e * x
        const z = end * x + (0.022 + 0.011 * sin(PI * x)) * u * (1 - x ** 5) * (1 + Number(k === 0) * 1.222)
        const y = (0.017 + tilt - tip - (0.071 * i) / n) * x + 0.092 * sin(PI * x) + 0.011 * abs(u)
        return [P[0] + co * dx + si * z, P[1] + y, P[2] + co * z - si * dx]
      })
    }
}
export function canePalm(b, k) {
  for (let j = 0; j < 2; j++) {
    const a = j === 0 ? 2.063 : -1.166
    const h = j === 0 ? 2.025 : 1.157
    const tip = radial(a, 0.29, h)
    const at = (v) => [tip[0] * v, tip[1] * v - 0.031, tip[2] * v]
    if (k >= 1) {
      pipe(b, pathOf(9, at), (t) => 0.0455 - 0.013 * t, 0xb09341, F.bark, k === 3 ? 12 : 6)
      for (let i = 0; i < (k === 1 ? 6 : 19); i++) {
        const v = i / (k === 1 ? 6 : 19),
          p = at(v),
          q = at(v + 0.009)
        pipe(b, [p, q], 0.049 - 0.013 * v, 0x675737, F.bark, k === 3 ? 10 : 5)
      }
    } else petiole(b, k, [0, 0, 0], tip, 0.048, cane, F.bark)
    for (let i = 0; i < [5, 7, 9, 11][k] - j * 2; i++) {
      crown(b, k, tip, i * turn + a, 11 * j + i)
    }
  }
}
export function fern(b, k) {
  for (let j = 0; j < [5, 8, 12, 12][k]; j++) {
    const a = j * turn,
      r = 0.178 + 0.138 * sin(j * 0.467) ** 2,
      h = 0.093 + 0.147 * cos(j * 3.618) ** 2
    const p = radial(a, 0.069, 0.052)
    const c = [0x407037, 0x6f9233, 0x394f22, 0x588043][j % 4]
    const at = bladeOf(b, k, p, a, r, h, k === 0 ? 0.062 : 0.025, 0.087, c, F.plume, {
      m: [3, 4, 6, 9][k],
      n: k > 1 ? 2 : 1,
    })
    if (k)
      for (let i = 0; i < (k === 1 ? 4 : 9); i++) {
        const v = 0.1 + (0.837 * i) / (k === 1 ? 4 : 9)
        const f = at(0, v)
        for (let e of [-1, 1]) {
          bladeOf(b, k, f, a + 1.137 * e, 0.052 + 0.039 * sin(PI * v), 0.009, 0.014, 0.011, c, F.plume, {
            n: 1,
            m: k === 3 ? 3 : 1,
            power: 0.52,
          })
        }
      }
  }
}
export const tropics = [strelitzia, monstera, canePalm]
