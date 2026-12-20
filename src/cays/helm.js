// Riveted bridge controls. The moving log reads the resultant of
// longitudinal travel and the athwartships thrust, not shaft speed.
import { slate, chalk, iron, gilt, cream, amber, red } from './joiner.js'
import { panel } from './placards.js'
import { strip } from './diagram.js'
import { brass } from './shipwright.js'
import { gloss, oak, walnut, dark, lemon, trim } from './saloon.js'
const { sin, cos, PI } = Math
const tau = PI * 2,
  green = 0x56d89f,
  vermilion = 0xd34327
function dial(f, x, y, z, r, mark) {
  const n = f.near ? 28 : 16
  f.arc(x, y, z, r * 0.864, r * 0.864, r * 0.141, r * 0.187, brass, 84, n, 0, tau)
  f.arc(x, y, z + 0.007, 0.0001, 0.0001, r * 0.881, 0.001, mark === 1 ? 0x162732 : 0xefe3bf, 83, n, 0, tau)
  if (!f.detail) return
  const point = (a, t, h = 0) => [x + r * t * sin(a), y + r * t * cos(a), z + h]
  const max = f.near ? 24 : 8
  const c = mark === 1 ? chalk : dark
  for (let i = 0; i <= max; i++) {
    const a = 4.71 * (i / max - 0.5)
    const start = point(a, i % 3 === 0 ? 0.599 : 0.703, 0.016)
    f.beam(start, point(a, 0.826, 0.016), r * (i % 3 === 0 ? 0.044 : 0.018), i > max - 5 ? vermilion : c, 7)
    if (f.near && i % 6 === 0) {
      const at = point(a, 0.496, 0.017)
      f.box(...at, 0.057 * r, 0.057 * r, 0.014, c, 1)
    }
  }
  f.beam(
    [x, y, z + 0.024],
    point(mark === 0 ? 0 : mark === 1 ? -0.831 : 0.912, 0.719, 0.024),
    0.009,
    vermilion,
    mark === 0 ? 96 : 3,
  )
  f.box(x, y, z + 0.035, 0.025, 0.025, 0.029, gilt, 84)
}
function wheel(f) {
  const n = f.near ? 36 : 20
  const y = 2.289,
    z = 0.542
  const at = (a, r, h) => [r * sin(a), y + r * cos(a), z + h]
  f.arc(0, y, z, 0.292, 0.292, 0.046, 0.049, walnut, 54, n, 0, tau)
  f.arc(0, y, z + 0.014, 0.336, 0.336, 0.008, 0.021, lemon, 84, n, 0, tau)
  f.arc(0, y, z + 0.011, 0.286, 0.286, 0.006, 0.027, gilt, 84, n, 0, tau)
  f.arc(0, y, z - 0.191, 0.0001, 0.0001, 0.053, 0.246, slate, 1, 12, 0, tau)
  f.arc(0, y, z - 0.018, 0.001, 0.001, 0.078, 0.089, gilt, 84, n, 0, tau)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    f.beam(at(a, 0.056, 0.02), at(a, 0.399, 0.02), 0.022, gilt, 84)
    f.beam(at(a, 0.337, 0.02), at(a, 0.421, 0.02), 0.035, trim, 54)
    if (!f.near) continue
    for (let r of [0.089, 0.224, 0.287, 0.336, 0.403]) {
      f.beam(at(a, r - 0.009, 0.02), at(a, r + 0.009, 0.02), 0.041, brass, 84)
    }
    f.box(...at(a, 0.052, 0.078), 0.009, 0.009, 0.011, gloss, 1)
  }
  f.arc(0, y, z + 0.071, 0.001, 0.001, 0.031, 0.024, iron, 7, n, 0, tau)
}
function quadrant(f, x, s) {
  f.mould(x, 2.451, 0.153, 0.25, 0.292, 0.216, 0.058, gloss, 7, 2)
  f.arc(x, 2.577, 0.04, 0.047, 0.047, 0.049, 0.19, gilt, 84, 12)
  f.arc(x, 2.577, 0.042, 0, 0, 0.057, 0.194, walnut, 54, 12)
  f.beam([x, 2.611, 0.106], [x + s * 0.037, 2.776, 0.194], 0.029, brass, 84)
  f.turned(
    x + s * 0.037,
    2.753,
    0.194,
    [
      [0, 0.022],
      [0.012, 0.041, lemon, 84],
      [0.053, 0.044, s > 0 ? red : oak, 50],
      [0.071, 0.018, s > 0 ? vermilion : trim, 50],
      [0.073, 0, lemon, 84],
    ],
    12,
  )
  for (let j = 0; j < 3; j++)
    f.box(x + (j - 1) * 0.062, 2.503, 0.266, 0.039, 0.053, 0.019, j === 2 ? amber : green, 3)
}
function paneling(f, s, id) {
  // Side lockers with drawers, tug latches and a folded first aid kit.
  const x = s * 1.53
  f.box(x, 1.933, -0.273, 0.647, 0.804, 0.867, oak, 54)
  f.box(x, 2.339, -0.272, 0.671, 0.081, 0.874, lemon, 84)
  if (!f.detail) return
  for (let j = 0; j < 3; j++) {
    f.box(x, 1.689 + j * 0.231, 0.182, 0.601, 0.199, 0.036, trim, 54)
    f.box(x, 1.711 + j * 0.231, 0.221, 0.151, 0.036, 0.044, gilt, 84)
    for (let sign of [-1, 1])
      f.box(x + sign * 0.079, 1.711 + j * 0.231, 0.202, 0.029, 0.023, 0.062, bronze, 84)
  }
  if (s > 0) {
    f.mould(x, 2.478, -0.14, 0.428, 0.201, 0.327, 0.041, chalk, 50, 2)
    f.box(x, 2.583, -0.149, 0.045, 0.014, 0.147, red, 50)
    f.box(x, 2.584, -0.149, 0.144, 0.016, 0.046, red, 50)
    f.box(x, 2.494, 0.042, 0.129, 0.035, 0.036, iron, 1)
  } else {
    f.mould(x, 2.454, -0.21, 0.459, 0.167, 0.27, 0.031, dark, 7, 2)
    for (let j = 0; j < 7; j++) f.box(x + 0.093, 2.41 + j * 0.014, -0.071, 0.2, 0.008, 0.02, 0x667171, 1)
    f.box(x - 0.089, 2.478, -0.068, 0.114, 0.088, 0.01, 0x92e9c4, 3)
    f.tube(x + 0.168, 2.511, -0.237, 0.012, 0.362, iron, 1, 8, 0.006)
    f.tube(x - 0.133, 2.511, -0.171, 0.037, 0.052, gilt, 84, 8)
    f.box(x - 0.408, 2.49, -0.313, 0.09, 0.233, 0.247, black, 0)
    if (f.near)
      for (let j = 0; j < 47; j++) {
        const q = (j - 0.5) * 0.734
        f.beam(
          [x - 0.408 + 0.024 * cos(q), 2.431 - 0.006 * j, -0.171 + 0.024 * sin(q)],
          [x - 0.408 + 0.024 * cos(q + 0.74), 2.425 - 0.006 * j, -0.171 + 0.024 * sin(q + 0.74)],
          0.017,
          iron,
          1,
        )
      }
  }
}
const bronze = 0xb88951,
  black = 0x222122
export function helms(f, id) {
  if (!f.mid) return
  for (let sign of [-1, 1]) {
    const old = f.pivot(0, 0, sign * 6.302, sign > 0 ? PI : 0)
    f.mould(0, 1.974, -0.101, 2.458, 0.924, 1.021, 0.054, walnut, 54, 2)
    f.box(0, 2.392, -0.119, 2.533, 0.067, 1.139, lemon, 84)
    f.mould(0, 2.488, -0.125, 2.529, 0.223, 0.849, 0.066, gloss, 7, 2)
    f.mould(0, 2.647, -0.014, 1.327, 0.243, 0.341, 0.068, trim, 54, 3)
    f.arc(0, 2.692, 0.154, 0.149, 0.149, 0.102, 0.211, oak, 54, f.detail ? 24 : 9)
    f.arc(0, 2.692, 0.153, 0.026, 0.026, 0.189, 0.206, dark, 7, f.detail ? 24 : 9)
    dial(f, 0, 2.692, 0.363, 0.181, 0)
    if (!f.detail) {
      f.arc(0, 2.374, 0.391, 0.299, 0.299, 0.035, 0.031, walnut, 54, 14, 0, tau)
      f.origin(...old)
      continue
    }
    wheel(f)
    for (let s of [-1, 1]) {
      f.arc(0.411 * s, 2.665, 0.154, 0.009, 0.009, 0.138, 0.195, walnut, 54, 22, 0, tau)
      dial(f, 0.411 * s, 2.665, 0.346, 0.126, s)
      paneling(f, s, id)
      for (let j = 0; j < 5; j++) {
        const x = (0.693 + 0.094 * j) * s
        f.box(x, 2.603, 0.231, 0.084, 0.028, 0.092, j === 2 ? 0xb54124 : dark, 1)
        f.box(
          x,
          2.611,
          0.228,
          0.025,
          0.069,
          0.039,
          j === 2 ? red : j === 4 ? green : cream,
          j % 2 === 0 ? 3 : 1,
        )
      }
      for (let j = 0; j < 2; j++) f.box(s * 0.824, 2.09 - 0.249 * j, 0.427, 0.711, 0.208, 0.041, oak, 54)
      f.box(0.808 * s, 2.126, 0.454, 0.147, 0.058, 0.039, brass, 84)
      f.box(0.808 * s, 1.881, 0.454, 0.147, 0.058, 0.039, brass, 84)
      if (s > 0) {
        f.box(0.963, 2.505, 0.319, 0.475, 0.164, 0.074, black, 1)
        panel(f, 67, 0.963, 2.507, 0.366, 0.438, 0.142)
      } else {
        f.box(-0.913, 2.512, 0.338, 0.618, 0.193, 0.056, trim, 54)
        strip(f, id, -0.913, 2.512, 0.371, 0.587)
      }
    }
    quadrant(f, 0.684, 1)
    quadrant(f, -0.684, -1)
    f.box(0, 2.128, 0.405, 0.391, 0.152, 0.061, dark, 1)
    if (f.near) panel(f, 67, 0, 2.133, 0.441, 0.378, 0.121)
    f.origin(...old)
  }
}
