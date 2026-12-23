import { chalk, slate, gilt, iron, oiled, red, cream } from './joiner.js'
import { dryDock, rail, banister, chrome, rope, teak, lifering, ensign, halo, black } from './shipwright.js'
import { roundel } from './towers.js'
const { PI, sin, cos } = Math
const white = 0xffffff
export function capstan(f, x, y, z, r) {
  f.turned(
    x,
    y,
    z,
    [
      [0, r * 1.19],
      [r * 0.37, r * 1.22, slate, 7],
      [r * 0.6, r, chrome, 1],
      [r * 0.85, r * 0.78, chrome, 1],
      [r * 1.31, r * 0.721, iron, 7],
      [r * 1.63, r * 0.854, iron, 7],
      [r * 1.686, r * 0.972, chrome, 1],
      [r * 2.031, r * 0.967, chrome, 1],
      [r * 2.274, 0, black, 7],
    ],
    f.detail ? 14 : 7,
  )
  if (f.detail)
    for (let j = 1; j <= 3; j++)
      f.turned(
        x,
        y + r * (0.736 + j * 0.233),
        z,
        [
          [0, r * 0.828],
          [r * 0.167, r * 0.828, rope, 2],
        ],
        10,
      )
}
function canvas(f) {
  const n = f.detail ? 21 : 9
  for (let i = 0; i < n; i++) {
    const a = -4.483 + (i * 5.253) / n,
      b = a + 5.253 / n
    const p = (z, j) => {
      const t = (j * PI) / 4
      return [
        0.204 * sin(t) * (1 - 0.164 * cos(z * 12.88)),
        3.312 + 0.267 * cos(t) * (0.946 + 0.198 * sin(z * 15.41 - t)),
        z,
      ]
    }
    const l = f.detail ? 1 : 2
    for (let j = 0; j < 8; j += l)
      f.quad(p(a, j), p(b, j), p(b, j + l), p(a, j + l), white, -11, b - a, 0.131)
  }
  for (let z of [-4.467, 0.778]) f.box(0, 3.284, z, 0.364, 0.459, 0.066, white, -11)
  if (f.detail)
    for (let j = 0; j < 8; j++) {
      const z = -4.236 + j * 0.641
      for (let k = 0; k < 8; k++) {
        const p = (t) => [0.216 * sin(t), 3.27 + 0.381 * cos(t), z]
        f.beam(p((k * PI) / 4), p(((k + 1) * PI) / 4), 0.044, rope, 2)
      }
    }
}
export function sloop(f, m) {
  dryDock(f, m)
  f.box(0, 1.39, 0.282, 1.863, 0.678, 4.392, chalk, 50)
  f.box(0, 1.773, 0.271, 1.913, 0.147, 4.419, 0xdfcfb1, 50)
  f.box(0, 1.489, 1.357, 0.171, 0.864, 0.494, slate, 7)
  f.turned(
    0,
    1.791,
    0.943,
    [
      [0, 0.109],
      [10.251, 0.102, chrome, 1],
      [13.927, 0.058, chrome, 1],
      [14.19, 0, cream, 3],
    ],
    f.mid ? 11 : 5,
  )
  f.light(0, 15.92, 0.942, 2.878, cream)
  if (!m.raised) {
    f.beam([0, 3.011, 0.951], [0, 3.092, -4.551], 0.136, chrome, 1)
    if (f.mid) canvas(f)
    else f.box(0, 3.292, -1.824, 0.357, 0.407, 5.337, white, -11)
  }
  const peak = [0, 15.618, 0.946],
    front = rail(m, 0, 0.981, 0, 0.04)
  f.beam(front, peak, 0.074, chalk, 11)
  f.beam(peak, [0, 1.457, -6.088], 0.034, slate, 1)
  for (let s of [-1, 1]) {
    f.beam([1.441 * s, 1.297, 0.012], [0, 14.317, 0.959], 0.026, slate, 1)
    if (!f.mid) continue
    for (let j = 0; j < 2; j++) {
      const h = 7.34 + j * 4.336,
        w = 1.388 - j * 0.284
      f.beam([0, h, 0.953], [w * s, h - 0.061, 0.584], 0.056, chrome, 1)
      f.beam([w * s, h - 0.061, 0.584], peak, 0.021, chrome, 1)
      f.beam([w * s, h - 0.061, 0.584], rail(m, s, 0.024, 0.928), 0.028, slate, 1)
      if (!j) {
        f.box(w * s, h, 0.624, 0.139, 0.15, 0.217, s > 0 ? red : 0x59c79c, 3)
        f.light(w * s, h, 0.624, 1.595, s > 0 ? red : 0x59c79c)
      }
    }
    f.box(s * 1.14, 1.325, -3.416, 0.439, 0.191, 2.906, 0x9a562c, 2)
    f.box(s * 1.138, 1.456, -3.246, 0.367, 0.141, 2.468, 0x304d65, 11)
    f.box(s * 1.283, 1.587, -3.382, 0.076, 0.232, 2.652, chalk, 50)
    f.box(s * 0.926, 1.577, 0.247, 0.058, 0.219, 4.172, black, 55)
    f.box(s * 0.967, 1.419, 0.257, 0.066, 0.046, 4.229, teak, 54)
    for (let j = -2; j <= 2; j++) f.box(s * 0.973, 1.566, 0.251 + j * 0.812, 0.067, 0.278, 0.079, chalk, 50)
    banister(f, m, s, -0.986, 0.979, f.detail ? 19 : 9, 0.614)
    if (f.detail) {
      for (let t of [0.719, 0.539, -0.287, -0.686]) capstan(f, ...rail(m, s, t, 0.787, -0.021), 0.077)
      for (let x of [1.139, 0.769]) f.box(x * s, 1.859, 0.404, 0.044, 0.036, 2.141, teak, 54)
      f.beam(rail(m, s, 0.121, 0.877), [0, 7.141, 0.947], 0.021, black, 7)
      f.beam(rail(m, s, -0.123, 0.911), [s * 0.711, 4.51, 0.951], 0.031, rope, 2)
      f.box(0.826 * s, 1.621, -5.74, 0.134, 0.121, 0.219, red, 7)
    }
  }
  if (!f.mid) return
  f.box(0, 1.259, -4.119, 1.753, 0.113, 2.727, teak, 54)
  f.box(0, 1.558, -1.94, 0.784, 0.642, 0.141, oiled, 54)
  f.box(0, 1.867, -1.419, 0.928, 0.131, 1.186, teak, 54)
  f.box(0, 1.857, 1.826, 0.671, 0.171, 0.831, slate, 7)
  f.box(0, 1.959, 1.832, 0.58, 0.038, 0.741, 0x173147, 55)
  f.box(0, 1.337, -5.959, 2.091, 0.193, 0.519, chalk, 50)
  f.box(0, 1.779, -6.073, 2.119, 0.053, 0.058, chrome, 1)
  f.beam([0, 1.363, -6.021], [0, 2.91, -6.153], 0.043, chrome, 1)
  f.beam([0, 1.356, 3.755], [0, 1.922, 4.72], 0.072, chrome, 1)
  if (!m.raised) {
    f.beam([0, 3.264, -4.128], peak, 0.023, rope, 2)
    f.beam([0, 1.288, -4.512], [0, 3.161, -4.076], 0.036, slate, 1)
  }
  ensign(f, 0.024, 2.889, -6.133, 0.944, 0.59, 0xc45839, 13)
  if (f.detail) {
    if (!m.raised) {
      f.box(0, 1.641, -4.34, 0.217, 0.767, 0.319, chalk, 50)
      f.arc(0, 2.043, -4.113, 0.469, 0.469, 0.047, 0.056, chrome, 1, 24, 0, 2 * PI)
      roundel(f, 0, 2.043, -4.123, 0.084, slate, 7, 12)
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3
        f.beam([0, 2.045, -4.09], [sin(a) * 0.479, 2.045 + cos(a) * 0.479, -4.09], 0.029, chrome, 1)
      }
    }
    const old = f.pivot(0.659, 1.776, -6.094, PI)
    lifering(f, 0, 0, 0, 0.354)
    f.origin(...old)
    for (let k = 0; k < 7; k++) f.box(0, 1.317 + k * 0.083, -2.016, 0.743, 0.017, 0.032, teak, 54)
    for (let j = 0; j < 15; j++) {
      const y = 2.74 + j * 0.76
      f.box(0.012, y, 0.942, 0.307, 0.052, 0.288, slate, 7)
    }
    capstan(f, 0, 1.411, 4.025, 0.152)
    halo(f, 0, 1.947, 4.72, 0.114)
    for (let i = 0; i < 3; i++)
      f.cable(
        [0.186 + i * 0.073, 2.26, 0.9],
        [0.242 - i * 0.138, 1.338, -2.631],
        0.316,
        0.035,
        i % 2 ? red : gilt,
        11,
        8,
      )
  }
}
