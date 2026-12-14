import { C, M, PI, tau, circle, jewel, stud } from '../iron.js'
import { bandRings } from '../../orbit.js'
import { patch, pivot, bevel } from '../../craft.js'
import { moulding } from '../market/fixture.js'
import { slice, exhibit } from './bearing.js'
const { sin, cos } = Math
const { r, base, span, low, high } = slice
const half = span * 0.5
const cream = 0xe1d8b7,
  wash = 0xeeebd7,
  white = 0xece9d4,
  coral = 0xd66022,
  ivory = 0xe6c987
const casing = 0x183238,
  sky = 0x254647,
  black = 0x0c171e
const p = (s, x, a) => [x, base + s * sin(a), -s * cos(a)]
function contour(B, x, width, s, c, m, start = low, end = high, n = 36) {
  patch(
    B,
    n,
    1,
    (u, v) => {
      let a = start + u * (end - start)
      return [p(s, x + width * (v - 0.5), a), [0, sin(a), -cos(a)], s * (a - start), v * width]
    },
    c,
    m,
  )
}
function rim(B, x, r1, r2, c, m, start = low, end = high, n = 36) {
  patch(
    B,
    n,
    1,
    (u, v) => {
      let a = start + u * (end - start)
      return [p(r1 + (r2 - r1) * v, x, a), null, (a - start) * r1, v * (r2 - r1)]
    },
    c,
    m,
  )
}
function tube(B, x, width, s, c, m, n = 24) {
  contour(B, x, width, s, c, m, 0, tau, n)
  for (let k of [-1, 1]) rim(B, x + k * width * 0.5, 0.0, s, c, m, 0, tau, n)
}
function display(B, T) {
  B.block(0, 0.704, 0, 5.105, 1.416, 1.571)
  bevel(B, 0, 0.098, 0, 5.046, 0.196, 1.47, 0.046, casing, M.iron, { coarse: true })
  B.box(0, 0.186, 0, 4.992, 0.036, 1.438, C.brass, M.brass)
  B.box(0, 0.387, 0, 4.875, 0.412, 1.362, black, M.iron)
  B.box(0, 0.577, 0, 5.074, 0.072, 1.513, casing, M.iron)
  B.box(0, 0.614, 0, 5.106, 0.017, 1.562, C.copper, M.copper)
  B.box(0, 0.636, 0, 5.08, 0.033, 1.541, C.teak, M.wood)
  B.box(0, 0.654, 0, 5.041, 0.011, 1.483, 0x153239, M.iron)
  for (let h of [-1, 1]) {
    pivot(B, 0, 0.366, h * 0.688, h < 0 ? PI : 0, () => {
      for (let i of [-2, -1, 0, 1, 2]) {
        B.box(i * 0.947, 0, 0, 0.911, 0.282, 0.052, sky, M.iron)
        moulding(T, i * 0.947, 0, 0.043, 0.879, 0.238, C.copper, M.brass, 0.012, 0.023)
        for (let j = -9; j <= 9; j++) {
          const u = i * 0.947 + j * 0.042
          T.box(u, 0, 0.032, 0.016, 0.146, 0.018, C.iron, M.iron)
          T.box(u - 0.009, 0.001, 0.036, 0.006, 0.163, 0.016, C.mould, M.steel)
        }
      }
    })
    // Brass metric graticule in front. One short division is 1 km.
    for (let i = 0; i <= 100; i++) {
      const s = (i - 50) / 30
      let d = i % 10 === 0 ? 0.116 : i % 5 === 0 ? 0.068 : 0.032
      T.box(s, 0.661, h * (0.719 - 0.5 * d), 0.005, 0.004, d, i % 10 === 0 ? ivory : C.brass, M.brass)
    }
    for (let i = -8; i <= 8; i++) stud(T, i * 0.294, 0.566, h * 0.756, 0.013)
  }
  // Sloping enamel caption with a thin lip of polished nickel.
  const pitch = 0.537
  bevel(B, 0, 0.661, 0.781, 1.39, 0.379, 0.062, 0.029, casing, M.iron, { tilt: -pitch })
  for (let i of [-1, 1]) {
    B.box(i * 0.548, 0.635, 0.715, 0.051, 0.217, 0.089, C.brass, M.brass)
    B.tube(i * 0.897, 0.669, 0.624, 0.076, 0.041, C.copper, M.brass, 16, 0.069)
    B.tube(i * 0.897, 0.702, 0.624, 0.057, 0.052, i < 0 ? coral : C.tide, M.ceramic, 16, 0.047)
    B.tube(i * 0.897, 0.751, 0.624, 0.031, 0.01, i < 0 ? 0xffac40 : 0x60e097, M.lamp, 16)
    T.tube(i * 2.392, 0.663, 0.598, 0.088, 0.035, casing, M.iron, 16)
    T.tube(i * 2.392, 0.698, 0.598, 0.081, 0.008, C.brass, M.brass, 16)
    T.tube(i * 2.392, 0.706, 0.598, 0.063, 0.007, C.ivory, M.ceramic, 16)
    T.box(i * 2.392, 0.715, 0.598, 0.008, 0.006, 0.092, C.red, M.copper)
  }
  for (let j of [-1, 1]) {
    B.box(
      0,
      0.661 + 0.17 * cos(pitch) * j + 0.022,
      0.782 - 0.17 * sin(pitch) * j + 0.035,
      1.342,
      0.009,
      0.011,
      C.brass,
      M.brass,
    )
  }
}
function bearings(B, T, D) {
  for (const dir of [-1, 1]) {
    const at = dir * half
    // Split bearing at the end of the outer case. The drive assembly
    // remains open between its radial spokes.
    for (let i of [-1, 1]) {
      const x = dir * (half + 0.071)
      B.beam([x, 0.651, i * 0.411], [x, base, i * 0.083], 0.068, C.tide, M.iron)
      T.beam([x + 0.035, 0.651, i * 0.411], [x + 0.035, base, i * 0.083], 0.015, C.brass, M.brass)
      B.box(x, 0.669, i * 0.411, 0.157, 0.051, 0.191, C.copper, M.copper)
    }
    tube(B, dir * 1.761, 0.174, 0.153, casing, M.iron)
    tube(B, dir * 1.762, 0.112, 0.154, cream, M.paint)
    tube(B, dir * 2.082, 0.686, 0.061, white, M.paint, 14)
    for (let j = 0; j < 5; j++)
      tube(T, dir * (1.943 + j * 0.103), 0.013, 0.067, j === 0 ? coral : C.brass, M.brass, 14)
    tube(B, dir * 2.394, 0.073, 0.106, casing, M.steel)
    tube(T, dir * 2.435, 0.024, 0.078, C.copper, M.brass)
    tube(D, dir * 2.449, 0.014, 0.044, C.lamp, M.bulb)
    pivot(B, at, base, 0, PI * 0.5, () => {
      circle(B, 0, 0, 0, 0.512, 0.055, 0.051, wash, M.iron, 52)
      circle(B, 0, 0, dir * 0.028, 0.509, 0.012, 0.019, coral, M.iron, 52)
      circle(B, 0, 0, 0, 0.262, 0.017, 0.025, C.iron, M.iron, 36)
    })
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16
      B.beam(p(0.113, at, a), p(0.501, at, a), i % 2 ? 0.012 : 0.021, i % 2 ? C.copper : cream, M.steel)
      const q = at + dir * 0.026
      T.beam(p(0.141, q, a + 0.11), p(0.262, q, a), 0.009, C.steel, M.steel)
      for (let b of [-1, 1]) T.beam(p(0.26, q, a), p(0.498, q, a + b * 0.168), 0.006, C.steel, M.steel)
      jewel(
        T,
        ...p(0.508, q, a),
        0.017,
        0.017,
        i % 4 ? C.copper : 0xffac51,
        i % 4 ? M.copper : M.bulb,
        6,
        3,
      )
    }
    // A pair of long hinged solar leaves against the end bearing.
    for (let sign of [-1, 1]) {
      const co = 0.577 * sign,
        up = 0.817 * sign
      const panel = (u, v, n = 0) => [dir * (2.117 + u), base + v * up - co * n, v * co + up * n]
      B.beam(panel(0, 0.046), panel(0, 0.721), 0.022, C.steel, M.steel)
      for (let j = 0; j < 3; j++) {
        const a = 0.129 + j * 0.189,
          b = a + 0.177
        B.quad(
          panel(-0.179, a),
          panel(0.179, a),
          panel(0.179, b),
          panel(-0.179, b),
          0x283b60,
          M.ceramic,
          0.358,
          0.177,
        )
        for (let side of [-1, 1]) {
          T.beam(panel(side * 0.179, a), panel(side * 0.179, b), 0.009, cream, M.steel)
          T.beam(panel(-0.179, side < 0 ? a : b), panel(0.179, side < 0 ? a : b), 0.009, cream, M.steel)
        }
        for (let i = -3; i <= 3; i++) {
          const u = i * 0.0445
          D.beam(panel(u, a, 0.003), panel(u, b, 0.003), 0.003, 0x8885af, M.steel)
        }
        D.beam(panel(-0.176, a + 0.089, 0.003), panel(0.176, a + 0.089, 0.003), 0.003, 0xc9bb99, M.steel)
      }
    }
  }
}
function drum(B, T, D) {
  contour(B, 0, span, 0.529, cream, M.paint, low, high, 52)
  for (let a of [low, high]) {
    B.quad(
      p(r, half, a),
      p(r, -half, a),
      p(0.532, -half, a),
      p(0.532, half, a),
      ivory,
      M.brass,
      span,
      0.031,
    )
    T.beam(p(0.511, -half, a), p(0.511, half, a), 0.021, coral, M.paint)
    T.beam(p(0.491, -half, a), p(0.491, half, a), 0.009, 0xffcd8d, M.lamp)
  }
  for (let s of [-1, 1]) rim(B, half * s, 0.495, 0.531, C.copper, M.brass)
  for (let [km, w, k] of bandRings) {
    const x = km / 30,
      d = (2 * w) / 30,
      u = k / 30
    contour(B, x, d, u, Math.abs(km) < 1 ? coral : casing, M.steel)
    for (let side of [-1, 1]) {
      rim(B, x + side * d * 0.5, 0.528, u, C.tide, M.iron)
      contour(T, x + side * d * 0.41, d * 0.092, u + 0.004, white, M.paint)
    }
    for (let j = 0; j < 26; j++) {
      const a = low + ((high - low) * j) / 26,
        b = low + ((high - low) * (j + 1)) / 26
      T.beam(p(u + 0.005, x - d * 0.5, a), p(u + 0.005, x + d * 0.5, b), 0.008, C.steel, M.steel)
      if (j % 3 === 0) jewel(D, ...p(u + 0.009, x, a), 0.009, 0.009, coral, M.lamp, 6, 2)
    }
  }
  for (let i = 0; i < 15; i++) {
    let a = low + ((high - low) * (i + 0.5)) / 15
    T.beam(p(0.531, -half, a), p(0.531, half, a), 0.016, i % 3 ? C.mould : white, M.steel)
  }
  for (let k = -14; k <= 14; k++) {
    const x = (k * span) / 30
    if (k % 5 === 0) continue
    contour(T, x, 0.014, 0.538, k % 3 ? C.steel : coral, M.iron)
  }
  // A spine of warm light and the service galleries round its core.
  tube(B, 0, span, 0.017, C.lamp, M.bulb, 8)
  for (let i = -6; i <= 6; i++) {
    tube(T, i * 0.244, 0.031, 0.029, C.iron, M.steel, 8)
    tube(T, i * 0.244, 0.01, 0.033, C.brass, M.brass, 8)
  }
}
function surface(G) {
  patch(
    G,
    122,
    59,
    (u, v) => {
      const q = low + (high - low) * v
      return [p(r, (u - 0.5) * span, q), null, q / tau, u - 0.5]
    },
    0xffffff,
    0,
  )
  patch(
    G,
    1,
    1,
    (s, t) => [
      [
        (s - 0.5) * 1.318,
        0.661 + 0.022 + (t - 0.5) * 0.325 * cos(0.537),
        0.781 + 0.035 - (t - 0.5) * 0.325 * sin(0.537),
      ],
      null,
      s,
      t,
    ],
    0xffffff,
    1,
  )
}
export function sectionModel(stock, packs) {
  const { body, goods, fine } = packs
  const screen = stock('survey-drum', { cartography: true, max: 82, live: true, cast: false, local: 32 })
  for (let b of [body, goods, fine, screen]) b.origin(...exhibit)
  display(body, goods)
  bearings(body, goods, fine)
  drum(body, goods, fine)
  surface(screen)
  for (let b of [body, goods, fine, screen]) b.origin(0, 0, 0)
}
