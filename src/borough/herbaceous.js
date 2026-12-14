import { M, jewel } from '../bell/iron.js'
import { patch, pivot, pipe, pathOf } from '../craft.js'
import { S } from './patina.js'
import { hash } from '../land.js'
const { cos, sin, sqrt, PI, abs } = Math
const tau = PI * 2
const night = 0x264028,
  stem = 0x375126,
  grass = 0x5b7329,
  sap = 0x678e39,
  sage = 0x588045,
  cream = 0xfff5dc,
  olive = 0xa3a45c
// A small spray is a tapered, curved leaf split at the midrib. Keep
// the points on the midrib even in the cheaper four-triangle version.
function blade(B, k, a, x, y, z, w, l, r, h, c, curve = 0.22) {
  const dx = sin(a),
    dz = cos(a)
  const point = (t, v) => {
    const width = sin(PI * t) * w
    const out = t * r,
      side = width * v
    return [
      x + dx * out + dz * side,
      y + h * t + l * sin(t * PI) * curve - width * 0.32 * abs(v),
      z + dz * out - dx * side,
    ]
  }
  const n = k === 2 ? 4 : 2
  const split = k === 2 ? [-1, 0, 1] : [-1, 1]
  for (let side = 0; side < split.length - 1; side++)
    for (let i = 0; i < n; i++) {
      const a = i / n,
        b = (i + 1) / n
      const u = split[side],
        v = split[side + 1]
      B.quad(
        point(a, u),
        point(a, v),
        point(b, v),
        point(b, u),
        c,
        S.vine,
        w * 1.42,
        l / n,
        side ? 0.837 : 0.966,
      )
    }
}
function stalk(B, p, q, k) {
  const [x, y, z] = q
  if (k > 1) pipe(B, [p, [(p[0] + x) * 0.4, y * 0.71, (p[2] + z) * 0.38], q], 0.0043, stem, M.iron, 4)
  else
    B.quad(
      [p[0] - 0.009, p[1], p[2]],
      [p[0] + 0.009, p[1], p[2]],
      [x + 0.007, y, z],
      [x - 0.007, y, z],
      stem,
      S.vine,
      0.016,
      0.441,
    )
}
function blossom(B, x, y, z, k, r, tilt, head = 0) {
  const p = (a, d, up) => [x + r * d * cos(a), y + r * (up + d * cos(a) * tilt), z + r * d * sin(a)]
  const n = k === 2 ? (head ? 8 : 6) : 4
  const c = head ? 0xe3d7fa : cream
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n,
      t = tau / n
    const stalk = p(a, 0, 0),
      left = p(a - 0.46 * t, 0.617, 0.127),
      right = p(a + 0.46 * t, 0.617, 0.127)
    const end = p(a, 1, 0.326)
    if (k > 1) {
      const tip = p(a - 0.228 * t, 0.982, 0.315),
        lip = p(a + 0.228 * t, 0.982, 0.315)
      B.quad(stalk, left, p(a, 0.719, 0.034), right, c, S.bloom, 0.052, 0.056)
      B.quad(left, tip, lip, right, c, S.bloom, 0.061, 0.056)
    } else B.quad(stalk, left, end, right, c, S.bloom, 0.16, 0.11)
  }
  if (k > 1) jewel(B, x, y + r * 0.148, z, 0.282 * r, 0.231 * r, 0xeca629, M.ceramic, 6, 3)
}
export function perennial(B, k) {
  for (let i = 0; i < (k === 2 ? 17 : k ? 11 : 6); i++) {
    const t = i * 2.3999,
      w = 0.051 + hash(i, 61) * 0.029
    blade(
      B,
      k,
      t,
      0,
      0,
      0,
      w,
      0.376,
      0.247 + 0.137 * hash(i, 754),
      0.146 + 0.241 * hash(i, 824),
      [sap, grass, night, sage][i % 4],
      0.417,
    )
  }
  for (let i = 0; i < (k ? 5 : 3); i++) {
    const a = i * 2.4122,
      r = i ? 0.146 + 0.124 * hash(i, 672) : 0
    const x = sin(a) * r,
      z = cos(a) * r
    const y = 0.394 + 0.287 * hash(i, 811)
    if (k) stalk(B, [0.025 * sin(a), 0, 0.023 * cos(a)], [x, y, z], k)
    if (k === 2) {
      for (let j of [-1, 1])
        blade(B, 1, a + 1.5 * j, x * 0.43, y * 0.614, z * 0.41, 0.034, 0.133, 0.113, 0.067, sage)
    }
    blossom(B, x, y, z, k, 0.059 + hash(i, 337) * 0.034, (hash(i, 671) - 0.5) * 1.51, i % 2)
  }
}
export function lilyTurf(B, k) {
  const n = k === 2 ? 36 : k ? 15 : 7
  for (let i = 0; i < n; i++) {
    const a = i * 2.3885,
      width = (k === 2 ? 0.018 : k ? 0.04 : 0.071) + hash(i, 443) * 0.041
    const reach = 0.071 + 0.393 * hash(i, 935)
    const dx = 0.077 * sin(a),
      dz = 0.077 * cos(a)
    blade(
      B,
      k,
      a,
      dx,
      0,
      dz,
      width,
      0.592,
      reach,
      0.83 - reach - 0.267 * hash(i, 467),
      [sage, grass, night, sap, olive][i % 5],
      0.291 + hash(i, 286) * 0.212,
    )
  }
  for (let i = 0; i < (k ? 3 : 1); i++) {
    let a = 2.13 * i + 3.721,
      r = hash(i, 544) * 0.29
    const x = sin(a) * r,
      z = cos(a) * r,
      y = 0.717 + 0.243 * hash(i, 376)
    if (k) stalk(B, [x * 0.1, 0, z * 0.1], [x, y, z], k)
    if (k === 2) {
      for (let j = 0; j < 8; j++) {
        const angle = a + 2.34 * j
        const u = x + 0.05 * sin(angle),
          v = z + 0.049 * cos(angle)
        stalk(B, [x, y - 0.054, z], [u, y + j * 0.009, v], 1)
        blossom(B, u, y + j * 0.009, v, 1, 0.04, cos(a + 0.31 * j))
      }
    } else {
      for (let j = 0; j < (k ? 3 : 2); j++)
        blossom(
          B,
          x + 0.05 * sin(a + j * 2.12),
          y + 0.016 * j,
          z + 0.044 * cos(a + j * 2.145),
          0,
          0.058,
          j * 0.47,
        )
    }
  }
}
// Wisteria. The green shoot forks horizontally. The two racemes hang
// at different lengths and roll away from one another with the breeze.
export function vine(B, k) {
  const n = k === 2 ? 26 : k ? 14 : 7
  const main = (t) => [(t - 0.5) * 0.958, 0.071 * sin(t * 9), 0.052 * cos(t * 14)]
  if (k) pipe(B, pathOf(10, main), 0.013, 0x4d4527, M.wood, 5)
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      [x, y, z] = main(t)
    const a = 0.473 * sin(i * 0.411) + (i % 2 ? PI : 0)
    blade(
      B,
      k,
      a,
      x,
      y,
      z,
      k === 2 ? 0.077 : k === 1 ? 0.117 : 0.196,
      0.347,
      0.241 + 0.137 * hash(i, 17),
      0.172 - hash(i, 11) * 0.311,
      [grass, sap, night, sage][i % 4],
      0.169,
    )
  }
  for (let t of [0.254, 0.683]) {
    const [x, y, z] = main(t),
      length = t > 0.4 ? 0.371 : 0.589
    const tip = (u) => [x + 0.042 * sin(u * 3), y - length * u, z + 0.072 * u]
    if (k) pipe(B, pathOf(5, tip), 0.004, night, M.iron, 3)
    const n = k === 2 ? 27 : k ? 13 : 6
    for (let i = 0; i < n; i++) {
      let r = (i + 0.5) / n,
        a = i * 2.394
      const [u, v, w] = tip(r)
      const size = 0.145 * (1 - r * 0.68)
      const end = (angle, f, down) => [
        u + size * sin(angle) * f,
        v - size * down,
        w + size * cos(angle) * f,
      ]
      const c = i % 3 === 0 ? 0xd6bbf2 : 0xf3e7fe
      B.quad(
        [u, v, w],
        end(a - 0.679, 0.897, 0.42),
        end(a, 1, 0.919),
        end(a + 0.639, 0.906, 0.314),
        c,
        S.bloom,
        0.057,
        0.067,
      )
      if (k > 1)
        B.quad(
          end(a, 0.306, 0.105),
          end(a - 0.393, 0.769, 0.669),
          end(a, 0.793, 0.941),
          end(a + 0.433, 0.8, 0.506),
          cream,
          S.bloom,
          0.048,
          0.038,
        )
    }
  }
}
