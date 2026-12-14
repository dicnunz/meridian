import { M, C, disc, jewel } from '../../bell/iron.js'
import { pivot, turned, pipe, pathOf } from '../../craft.js'
import { S } from '../patina.js'
const { PI, sin, cos } = Math
const tau = 2 * PI
const alabaster = 0xb8ac94,
  glaze = 0x305d56,
  brass = 0xac814b,
  dark = 0x211e1a,
  jade = 0x21443e,
  earth = 0x483721,
  clay = 0xab573b,
  honey = 0xffba69,
  reed = 0x354737
function rim(B, y, r, w, h, c, m, n) {
  turned(
    B,
    0,
    y,
    0,
    [
      [r - w, 0],
      [r, 0],
      [r, h],
      [r - w, h],
    ],
    c,
    m,
    n,
  )
}
// Circular containers are scaled in plan only, a rhythm of chamfered
// stone, a narrow shadow line and enamel tesserae beneath the coping.
export function bed(B, k) {
  const n = k === 2 ? 32 : k === 1 ? 18 : 10
  B.tube(0, 0.491, 0, 0.891, 0.086, earth, M.dirt, n)
  if (!k) {
    B.tube(0, 0, 0, 1, 0.563, alabaster, S.marble, n)
    return
  }
  const body = (q, c, m) => turned(B, 0, 0, 0, q, c, m, n)
  body(
    [
      [0.879, 0],
      [0.911, 0.037],
      [0.928, 0.12],
      [0.898, 0.137],
      [0.917, 0.367],
      [0.97, 0.42],
      [0.969, 0.519],
    ],
    alabaster,
    S.marble,
  )
  body(
    [
      [0.91, 0.124],
      [0.919, 0.14],
      [0.927, 0.222],
      [0.949, 0.304],
      [0.961, 0.349],
      [0.953, 0.388],
    ],
    glaze,
    S.porcelain,
  )
  rim(B, 0.117, 0.932, 0.033, 0.026, brass, M.brass, n)
  rim(B, 0.38, 0.963, 0.043, 0.048, brass, M.brass, n)
  rim(B, 0.434, 0.989, 0.066, 0.018, honey, M.bulb, n)
  body(
    [
      [0.943, 0.448],
      [0.978, 0.452],
      [0.992, 0.468],
      [0.999, 0.556],
      [0.971, 0.578],
      [0.868, 0.579],
      [0.845, 0.556],
      [0.843, 0.504],
    ],
    0xccc1ac,
    S.marble,
  )
  rim(B, 0.532, 1.002, 0.016, 0.008, brass, M.brass, n)
  if (k > 1) {
    for (let i = 0; i < 48; i++) {
      const a = (tau * i) / 48
      pivot(B, 0, 0, 0, a, () => {
        const pt = (x, y, z) => [x, 0.266 + y, 0.956 + z]
        const l = pt(-0.064, 0, 0),
          r = pt(0.064, 0, 0)
        const t = pt(0, 0.086, 0.009),
          b = pt(0, -0.084, -0.013)
        B.quad(l, b, r, t, i % 4 ? 0x619c83 : 0xe9ba7d, S.porcelain, 0.13, 0.172)
        if (i % 2 === 0) jewel(B, 0, 0.266, 0.963, 0.018, 0.018, brass, M.brass, 6, 3)
      })
    }
    for (let i = 0; i < 16; i++) {
      const a = (tau * i) / 16
      const p = (r) => [sin(a) * r, 0.58, cos(a) * r]
      B.beam(p(0.868), p(0.979), 0.008, 0x696059, M.iron)
    }
  }
}
export function jar(B, k) {
  const n = k === 2 ? 20 : k === 1 ? 12 : 7
  if (!k) {
    B.tube(0, 0.0, 0, 0.23, 0.653, clay, S.porcelain, n, 0.361)
    return
  }
  turned(
    B,
    0,
    0,
    0,
    [
      [0.241, 0.008],
      [0.254, 0.052],
      [0.238, 0.102],
      [0.226, 0.125],
      [0.245, 0.183],
      [0.281, 0.229],
      [0.344, 0.334],
      [0.371, 0.486],
      [0.361, 0.542],
      [0.339, 0.589],
      [0.369, 0.631],
      [0.365, 0.67],
      [0.298, 0.673],
      [0.304, 0.558],
    ],
    clay,
    S.porcelain,
    n,
  )
  B.tube(0, 0.583, 0, 0.306, 0.028, earth, M.dirt, n)
  rim(B, 0.414, 0.376, 0.025, 0.084, glaze, S.porcelain, n)
  rim(B, 0.372, 0.368, 0.027, 0.027, 0xdba968, M.ceramic, n)
  rim(B, 0.547, 0.369, 0.029, 0.011, 0xe6c481, M.ceramic, n)
  rim(B, 0.633, 0.371, 0.021, 0.043, 0xc48251, S.porcelain, n)
  if (k > 1) {
    for (let i = 0; i < 20; i++) {
      const a = (i * tau) / 20
      pivot(B, 0, 0, 0, a, () => {
        B.quad(
          [-0.041, 0.456, 0.374],
          [0, 0.42, 0.378],
          [0.041, 0.456, 0.374],
          [0, 0.493, 0.374],
          0xdca976,
          S.porcelain,
        )
      })
    }
    for (let t of [-1, 1])
      pipe(
        B,
        pathOf(11, (a) => [t * (0.352 + 0.089 * sin(a * PI)), 0.54 - 0.272 * a, 0]),
        0.019,
        clay,
        S.porcelain,
        8,
      )
  }
}
export function mastBed(B) {
  const n = 84
  turned(
    B,
    0,
    0,
    0,
    [
      [5.073, 0.0],
      [5.086, 0.177],
      [5.013, 0.22],
      [5.039, 0.491],
      [5.121, 0.598],
      [5.12, 0.666],
      [4.94, 0.696],
      [4.918, 0.442],
    ],
    jade,
    M.paint,
    n,
  )
  rim(B, 0.061, 5.128, 0.156, 0.073, brass, M.brass, n)
  rim(B, 0.098, 5.144, 0.064, 0.027, 0xffd077, M.bulb, n)
  rim(B, 0.184, 5.092, 0.189, 0.035, brass, M.brass, n)
  rim(B, 0.537, 5.128, 0.173, 0.052, brass, M.brass, n)
  rim(B, 0.61, 5.149, 0.226, 0.116, alabaster, S.marble, n)
  rim(B, 0.647, 5.157, 0.026, 0.022, 0xffd589, M.bulb, n)
  rim(B, 0.538, 4.943, 1.649, 0.058, earth, M.dirt, n)
  for (let i = 0; i < 64; i++) {
    pivot(B, 0, 0, 0, (i * tau) / 64, () => {
      B.box(0, 0.387, 5.054, 0.028, 0.319, 0.076, brass, M.brass)
      B.box(0, 0.411, 5.104, 0.042, 0.023, 0.034, 0xf5c881, M.bulb)
      if (i % 4 === 0) {
        B.tube(0, 0.702, 4.968, 0.041, 0.362, brass, M.brass, 8)
        B.tube(0, 0.852, 4.968, 0.073, 0.209, 0xffd184, M.bulb, 9)
        B.tube(0, 1.062, 4.968, 0.091, 0.036, jade, M.iron, 9, 0.063)
        B.tube(0, 1.098, 4.968, 0.06, 0.027, brass, M.brass, 8)
      }
    })
  }
}
