import { chalk, iron, cream, gilt, slate, oiled, red } from './joiner.js'
import { dryDock, brass, black, chrome, halo, rail, ensign, teak } from './shipwright.js'
import { tau } from './book.js'
import { roundel } from './towers.js'
const { abs, PI, sin, cos, min } = Math
const velvet = 0x96292c,
  white = 0xffffff

// A forward comb, a spare paddle, a carved rowlock and a pair of deep
// wine velvet seats. Each gunwale follows a different side of the curve.
export function wherry(f, m) {
  dryDock(f, m, true)
  f.box(0, 0.369, 0, 0.786, 0.311, 1.409, oiled, 2)
  pad(f, 0, 0.539, -0.063, 0.907, 0.163, 0.879, velvet)
  pad(f, 0, 0.862, -0.526, 0.942, 0.841, 0.182, velvet)
  f.box(0.021, 0.414, -3.663, 0.411, 0.223, 1.23, oiled, 2)
  if (!f.mid) {
    f.box(0, 1.263, 5.31, 0.083, 0.965, 0.176, chrome, 1)
    return
  }
  // The steel comb and an S-shaped stock.
  const outline = [
    [0.91, 0.218],
    [0.701, 0.112],
    [0.484, 0.062],
    [0.182, 0.123],
    [0.081, 0.328],
    [0.173, 0.578],
    [0.363, 0.768],
    [0.391, 1.057],
    [0.316, 1.189],
    [0.099, 1.298],
    [-0.192, 1.241],
    [-0.226, 1.151],
    [0.034, 1.059],
    [0.149, 0.942],
    [0.103, 0.746],
    [-0.112, 0.552],
    [-0.18, 0.286],
    [-0.096, 0.087],
  ]
  for (let i = 1; i < outline.length; i++) {
    const point = (j, x) => [x, 0.963 + outline[j][1] * 0.817, 5.31 + outline[j][0] * 0.267]
    f.quad(point(i - 1, -0.027), point(i - 1, 0.027), point(i, 0.027), point(i, -0.027), chrome, 1)
    if (f.detail)
      for (let s of [-0.027, 0.027])
        f.quad(point(i - 1, s), point(i, s), [s, 1.193, 5.341], [s, 1.193, 5.341], chrome, 1)
  }
  for (let j = 0; j < 6; j++) f.box(0, 1.389 + j * 0.068, 5.477, 0.061, 0.041, 0.287, chrome, 1)
  f.beam([0, 0.047, 5.273], [0, 1.391, 5.362], 0.06, chrome, 1)
  f.beam([0.03, 0.676, -5.132], [0.042, 1.679, -5.496], 0.064, brass, 1)
  f.beam([-0.311, 0.34, -2.947], [-0.351, 1.218, -3.669], 0.096, oiled, 2)
  f.beam([-0.351, 1.218, -3.669], [-0.392, 1.297, -3.883], 0.11, teak, 2)
  f.beam([-0.392, 1.297, -3.883], [-0.381, 1.416, -3.919], 0.088, teak, 2)
  f.beam([-0.47, 0.766, 3.717], [0.252, 0.576, 0.538], 0.066, teak, 2)
  f.quad(
    [-0.52, 0.83, 3.633],
    [-0.379, 0.824, 3.633],
    [-0.477, 0.971, 4.593],
    [-0.638, 0.918, 4.621],
    teak,
    2,
  )
  for (let s of [-1, 1]) {
    f.box(s * 0.468, 0.711, -0.154, 0.096, 0.164, 0.73, oiled, 2)
    f.box(s * 0.471, 0.813, -0.174, 0.111, 0.073, 0.786, brass, 1)
    f.box(s * 0.46, 0.612, 0.114, 0.084, 0.261, 0.097, gilt, 1)
    f.arc(s * 0.219, 1.142, -0.642, 0.245, 0.198, 0.054, 0.217, brass, 1, 9)
    roundel(f, s * 0.219, 1.147, -0.446, 0.176, velvet, 11, 12)
    if (f.detail) {
      for (let j = 0; j < 3; j++) {
        f.box(s * (j + 0.5) * 0.14, 0.942, -0.425, 0.028, 0.393, 0.024, 0xa74c35, 11)
        f.box(s * (j + 0.5) * 0.14, 0.986, -0.394, 0.035, 0.034, 0.044, gilt, 1)
      }
      f.box(s * 0.439, 1.073, -0.421, 0.037, 0.428, 0.028, gilt, 1)
      for (let i = 0; i < 21; i++) {
        const t = i * 0.0921 - 0.975
        const p = rail(m, s, t, 0.964)
        f.beam(p, rail(m, s, t + 0.088, 0.964), 0.032, brass, 1)
        if (i % 3 === 0) f.box(...p, 0.063, 0.068, 0.12, brass, 1)
      }
    }
  }
  for (let t of [-0.543, -0.247, 0.33, 0.564]) {
    const a = rail(m, -1, t, 0.912),
      b = rail(m, 1, t, 0.912)
    f.beam(a, b, 0.121, black, 2)
    if (f.detail) f.beam([a[0], a[1] + 0.073, a[2]], [b[0], b[1] + 0.073, b[2]], 0.031, brass, 1)
  }
  if (f.detail) {
    for (let i = 0; i < 24; i++) {
      const t = (i - 11.5) * 0.069
      const a = rail(m, -1, t, 0.732),
        b = rail(m, 1, t, 0.732)
      f.beam([a[0], a[1] * 0.437, a[2]], [b[0], b[1] * 0.437, b[2]], 0.023, oiled, 2)
    }
    for (const [a, b] of [
      [3.59, 4.3],
      [-4.13, -4.887],
    ]) {
      f.beam([0, 0.766, a], [0, 0.858, b], 0.039, brass, 1)
    }
  }
  f.box(0.033, 0.684, 3.98, 0.051, 0.56, 0.054, iron, 1)
  halo(f, 0.033, 0.966, 3.98, 0.103)
}
function rim(f, x, y, z, r) {
  f.arc(x, y, z, r, r, 0.032, 0.048, teak, 54, 24, 0.0, tau)
  roundel(f, x, y, z + 0.011, 0.067, chrome, 1, 12)
  for (let j = 0; j < 3; j++) {
    const a = ((2 * j + 1) * PI) / 3
    f.beam([x, y, z + 0.026], [x + sin(a) * r, y + cos(a) * r, z + 0.041], 0.036, chrome, 1)
  }
}
function windscreen(f) {
  const n = f.detail ? 20 : 8
  const point = (i, k) => {
    const a = (i / n - 0.5) * PI
    return [
      (1.006 - 0.151 * k) * sin(a),
      0.801 + 0.464 * k - 0.049 * sin(a) ** 2,
      0.639 + 0.855 * cos(a) - k * 0.271,
    ]
  }
  for (let j = 0; j < n; j++) {
    const a = point(j, 0),
      b = point(j + 1, 0),
      c = point(j + 1, 1),
      d = point(j, 1)
    f.quad(a, b, c, d, 0x326d78, 55)
    f.beam(c, d, 0.038, chrome, 1)
    if (f.detail) f.beam(a, b, 0.042, chrome, 1)
  }
  for (let j of [0, n / 2, n]) f.beam(point(j, 0), point(j, 1), 0.051, chrome, 1)
}
export function lido(f, m) {
  dryDock(f, m, true)
  const mint = 0x659e9d
  f.box(0, 0.623, -1.475, 1.842, 0.488, 0.564, 0x783821, 54)
  pad(f, 0, 0.707, -1.398, 1.671, 0.243, 0.619, mint)
  pad(f, 0, 0.734, -1.979, 1.629, 0.221, 0.679, mint)
  pad(f, 0, 0.891, -1.729, 1.793, 0.475, 0.12, 0xe2e1ca)
  f.box(0.023, 0.842, 1.901, 1.482, 0.186, 1.492, white, -54)
  f.box(0, 0.711, 1.219, 1.87, 0.376, 0.138, white, -54)
  if (!f.mid) return
  windscreen(f)
  for (let s of [-1, 1]) {
    const x = s * 0.436
    f.box(x, 0.479, 0.271, 0.749, 0.311, 0.604, oiled, 2)
    pad(f, x, 0.642, 0.213, 0.73, 0.15, 0.621, chalk)
    pad(f, x, 0.804, -0.146, 0.742, 0.571, 0.153, mint)
    pad(f, x, 1.051, -0.149, 0.653, 0.165, 0.182, chalk)
    f.box(x, 0.936, -0.057, 0.686, 0.062, 0.034, chalk, 11)
    f.box(x, 0.697, 1.14, 0.585, 0.217, 0.027, black, 7)
    f.box(x * 1.868, 0.831, -0.482, 0.183, 0.143, 1.739, white, -54)
    f.box(x * 1.87, 0.618, -0.439, 0.122, 0.437, 1.673, oiled, 2)
    f.box(x * 1.88, 0.893, -0.271, 0.092, 0.031, 1.233, chrome, 1)
    if (f.detail) {
      for (let k = -2; k <= 2; k++) f.box(x + k * 0.134, 0.714, 0.228, 0.022, 0.014, 0.541, mint, 11)
      for (let k = -1; k <= 1; k++) {
        const o = f.pivot(x + k * 0.163, 0.749, 1.122, PI)
        roundel(f, 0, 0, 0, 0.069, chrome, 1, 14)
        roundel(f, 0, 0, 0.011, 0.052, k ? black : cream, k ? 7 : 14, 14)
        f.beam([0, 0, 0.018], [s * 0.034, 0.037, 0.019], 0.008, red, 7)
        f.origin(...o)
      }
      for (let i = -2; i <= 2; i++)
        f.box(0.862 * s, 0.743, -2.593 + i * 0.125, 0.281, 0.051, 0.038, chrome, 1)
      f.box(s * 0.436, 0.45, -4.112, 0.213, 0.193, 0.211, slate, 7)
      f.box(s * 0.436, 0.45, -4.19, 0.166, 0.128, 0.073, black, 7)
    }
    const p = rail(m, s, 0.532, 0.852, 0.017)
    f.box(...p, 0.118, 0.079, 0.283, chrome, 1)
    f.box(p[0], p[1] + 0.061, p[2], 0.091, 0.067, 0.149, s < 0 ? red : 0x67c498, 3)
  }
  f.box(0, 0.882, 2.437, 0.783, 0.081, 0.875, white, -54)
  f.beam([0, 0.828, 1.26], [0, 1.041, 3.813], 0.041, chrome, 1)
  f.box(0, 1.004, 3.463, 0.171, 0.211, 0.382, chrome, 1)
  halo(f, 0, 1.137, 3.463, 0.077, cream, chrome)
  f.beam([0, 0.782, -3.643], [0, 1.65, -3.887], 0.037, chrome, 1)
  ensign(f, 0, 1.648, -3.887, 0.677, 0.411, 0xb3362a, 13)
  if (f.detail) {
    const old = f.pivot(-0.441, 0.816, 0.832, PI)
    rim(f, 0, 0, 0, 0.176)
    f.beam([0, 0, 0], [0, -0.063, -0.416], 0.052, chrome, 1)
    f.origin(...old)
    for (let i = -4; i <= 4; i++) {
      const a = 1 - abs(i) / 8
      f.beam([i * 0.127, 0.945, 1.225], [i * 0.127, 0.931, 1.814 + 1.18 * a], 0.011, paleTeak, 2)
    }
  }
}
const paleTeak = 0xd9b286

function pad(f, x, y, z, w, h, d, c) {
  if (!f.detail) {
    f.box(x, y, z, w, h, d, c, 11)
    return
  }
  const r = min(0.069, 0.42 * h, 0.43 * d)
  const u = w * 0.5 - r,
    v = d * 0.5 - r
  const side = f.near ? 4 : 2
  const pts = []
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2,
      s = i < 2 ? 1 : -1,
      t = i === 0 || i === 3 ? 1 : -1
    for (let k = 0; k <= side; k++) {
      const angle = a + (PI * k * 0.5) / side
      pts.push([x + s * u, z + t * v, sin(angle), cos(angle)])
    }
  }
  const levels = [
    [0, -h * 0.5, 0, -1],
    [r * 0.887, -h * 0.5 + 0.4 * r, 0.867, -0.5],
    [r, -h * 0.5 + r, 1, 0],
    [r, h * 0.5 - r, 1, 0],
    [r * 0.877, h * 0.5 - 0.362 * r, 0.867, 0.5],
    [0, h * 0.5, 0, 1],
  ]
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length]
    const pt = (p, j) => [p[0] + p[2] * levels[j][0], y + levels[j][1], p[1] + p[3] * levels[j][0]]
    const n = (q, j) => [q[2] * levels[j][2], levels[j][3], q[3] * levels[j][2]]
    for (let j = 0; j < 5; j++) {
      f.quad(pt(a, j), pt(b, j), pt(b, j + 1), pt(a, j + 1), c, 11, 0.25, 0.1)
      f.soften(n(a, j), n(b, j), n(b, j + 1), n(a, j + 1))
    }
  }
  f.patch(x, y + h * 0.5, z, 2 * u, 2 * v, c, 11)
  f.patch(x, y - h * 0.5, z, 2 * u, 2 * v, c, 11)
}
