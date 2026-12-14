import { M, remap, jewel } from '../../bell/iron.js'
import { L } from './coating.js'
const { sin, cos, PI, max, abs } = Math
const gold = 0xddad61,
  brass = 0xb47b3d,
  white = 0xffffff,
  ivory = 0xf5e6c5,
  cast = 0x202529,
  iron = 0x3a4849,
  bronze = 0x775432
const both = [-1, 1]

import { mask } from './boards.js'
// The wall is z=0. A roller sits just behind the upper seam. Nine
// scallops continue the rhythm of the painted bands down the valance.
const point = (x, y, z) => [x - 0.5, y, z]
function seam(B, a, b, c, d, u, v, w, h, m) {
  B.quad(a, b, c, d, white, m)
  remap(B, u, v, u + w, v, u + w, v + h, u, v + h)
}
function valance(B, k, start, n, depth, stripe) {
  const cols = k === 2 ? n * 8 : k ? n * 4 : n * 2
  const fabric = stripe ? L.scallop : L.stripe
  const corner = (i, t) => {
    const u = i / cols
    const amount = abs(cos(u * PI * n))
    const drop = 0.149 + 0.079 * Math.sqrt(max(0, 1 - amount * amount))
    return [u - 0.5, start - t * drop, depth + 0.006 + 0.037 * t]
  }
  for (let i = 0; i < cols; i++) {
    let a = corner(i, 0),
      b = corner(i + 1, 0),
      c = corner(i + 1, 1),
      d = corner(i, 1)
    seam(B, a, b, c, d, i / cols, 0, 1 / cols, 1, fabric)
  }
}
function frame(B, k, curve, step) {
  if (k === 0) return
  const [y, z] = curve(1)
  const parts = k === 2 ? step : 3
  const rim = (u, v) => [u, curve(v)[0] - 0.027, curve(v)[1] - 0.017]
  B.box(0, y - 0.025, z - 0.024, 1.016, 0.047, 0.049, white, L.line)
  B.box(0, -0.026, 0.043, 1.028, 0.124, 0.097, cast, M.iron)
  for (let t of both) {
    let x = 0.479 * t
    for (let j = 0; j < parts; j++)
      B.beam(rim(x, j / parts), rim(x, (j + 1) / parts), 0.014, brass, M.brass)
    B.box(x, y * 0.5, 0.051, 0.022, -y + 0.191, 0.071, iron, M.iron)
    B.beam([x, y, 0.081], [x, y - 0.031, z - 0.007], 0.018, cast, M.iron)
    B.beam([x, y + 0.252, 0.079], [x, y - 0.031, z * 0.416], 0.014, iron, M.iron)
    B.beam([x, y, 0.28 * z], [x, y * 0.652, 0.72 * z], 0.014, bronze, M.copper)
    if (k === 2) {
      B.tube(x, y - 0.052, z - 0.022, 0.023, 0.069, gold, M.brass, 7)
      for (let a of [0, 1]) B.box(x, y * a, 0.09, 0.036, 0.082, 0.029, brass, M.brass)
    }
  }
}
function cover(B, k, curved, stripe) {
  const end = curved ? 10 : 3
  const step = k === 2 ? end : k ? (curved ? 6 : 2) : curved ? 3 : 1
  const curve = (t) =>
    curved
      ? [-0.727 * (1 - cos(t * PI * 0.5)), 0.041 + 1.036 * sin(t * PI * 0.5)]
      : [-0.659 * t - 0.037 * sin(t * PI), 0.018 + 1.269 * t]
  const p = (u, t) => {
    const [y, z] = curve(t)
    return point(u, y, z)
  }
  const material = stripe ? L.canvas : L.oilcloth
  // The transverse ribs can be simplified at streetcar distance. Give
  // even the coarse model the tangent of the original elliptical bow.
  const normal = (t) =>
    curved
      ? [0, 1.036 * cos(t * PI * 0.5), 0.727 * sin(t * PI * 0.5)]
      : [0, 1.269, 0.659 + 0.037 * PI * cos(t * PI)]
  for (let i = 0; i < step; i++) {
    let t = i / step,
      h = (i + 1) / step
    seam(B, p(0, t), p(1, t), p(1, h), p(0, h), 0.0, t, 1, 1 / step, material)
    B.soften(normal(t), normal(t), normal(h), normal(h))
    for (let s of [0, 1]) {
      let a = p(s, t),
        b = p(s, h),
        c = [s - 0.5, curve(1)[0], b[2]],
        d = [s - 0.5, curve(1)[0], a[2]]
      B.quad(a, b, c, d, 0xe7e3cd, L.enamel)
      if (k === 2) B.beam(a, b, 0.009, ivory, L.ink)
    }
  }
  const [y, z] = curve(1)
  valance(B, k, y, 9, z, stripe)
  frame(B, k, curve, step)
}
export function shade(B, k) {
  cover(B, k, false, true)
}
export function basket(B, k) {
  cover(B, k, true, true)
}
export function cornice(B, k) {
  cover(B, k, true, false)
}
export function doorCap(B, k) {
  const long = 1.52
  B.box(0, -0.079, 0.5 * long, 1, 0.143, long, white, L.line)
  B.box(0, -0.168, long, 0.988, 0.287, 0.099, white, L.enamel)
  mask(B, 0, -0.171, long + 0.051, 0.811, 0.236, L.offer)
  B.box(0, -0.329, long, 1.021, 0.043, 0.147, cast, M.iron)
  if (!k) return
  B.box(0, -0.161, 0.739, 0.983, 0.028, 1.384, ivory, M.paint)
  for (let v of [0.012, -0.301]) {
    B.box(0, v, long + 0.046, 1.01, 0.032, 0.053, gold, M.brass)
  }
  for (let j = 0; j < 4; j++) {
    let x = (j - 1.5) * 0.242
    B.box(x, -0.18, 0.772, 0.016, 0.032, 1.453, brass, M.brass)
    if (k === 2) for (let s of both) B.tube(x, -0.227, 0.774 + s * 0.342, 0.032, 0.034, ivory, L.amber, 8)
  }
  for (let i = 0; i < 3; i++) {
    const d = 0.064 + i * 0.699
    B.box(0, -0.196, d, 1.011, 0.034, 0.051, iron, M.iron)
  }
  for (let s of both) {
    let x = s * 0.486
    B.box(x, -0.152, 0.753, 0.029, 0.338, 1.48, white, L.enamel)
    B.box(x, -0.314, 0.766, 0.042, 0.031, 1.531, gold, M.brass)
    B.box(x, 0.019, 0.766, 0.033, 0.042, 1.543, cast, M.iron)
    B.box(x, 0.439, 0.023, 0.028, 0.968, 0.043, iron, M.iron)
    B.beam([x, 0.843, 0.037], [x, 0.021, 1.283], 0.015, iron, M.iron)
    if (k === 2) {
      B.beam([x, 0.517, 0.526], [x, 0.328, 0.812], 0.033, brass, M.brass)
      B.tube(x, 0.027, 1.284, 0.028, 0.063, gold, M.brass, 9)
      B.box(x, 0.837, 0.042, 0.039, 0.162, 0.051, brass, M.brass)
      for (let j = 0; j < 10; j++) {
        B.box(x, -0.211, 0.138 + j * 0.14, 0.041, 0.017, 0.012, gold, M.brass)
      }
    }
  }
}
export function portico(B, k) {
  const n = k === 2 ? 14 : k ? 8 : 4
  const front = (x) => 1.566 - 0.458 * (1 - Math.sqrt(max(0, 1 - 4 * x * x)))
  const left = -0.5
  const deep = front(left)
  B.box(0, -0.008, deep * 0.5, 1.001, 0.214, deep, white, L.line)
  for (let s of both) {
    B.box(s * 0.497, 0.0, deep * 0.5, 0.014, 0.334, deep, white, L.enamel)
    B.box(s * 0.497, -0.176, deep * 0.5, 0.021, 0.026, deep, gold, M.brass)
    if (k) {
      B.box(s * 0.497, 0.152, deep * 0.5, 0.021, 0.026, deep, gold, M.brass)
      B.beam([0.401 * s, 0.083, 0.946], [0.419 * s, 0.877, 0.083], 0.017, iron, M.iron)
      B.box(s * 0.419, 0.843, 0.042, 0.038, 0.31, 0.128, brass, M.brass)
    }
  }
  const frontPoint = (x, y, offset = 0) => [x, y, front(x) + offset]
  for (let i = 0; i < n; i++) {
    let a = i / n - 0.5,
      b = (i + 1) / n - 0.5
    for (let s of both) {
      let y = s * 0.151
      B.quad(
        [a, y, deep],
        [b, y, deep],
        frontPoint(b, y),
        frontPoint(a, y),
        s < 0 ? ivory : cast,
        s < 0 ? M.paint : M.iron,
      )
      if (k) B.beam(frontPoint(a, s * 0.167), frontPoint(b, s * 0.167), 0.023, gold, M.brass)
    }
    seam(
      B,
      frontPoint(a, 0.154),
      frontPoint(b, 0.154),
      frontPoint(b, -0.154),
      frontPoint(a, -0.154),
      i / n,
      0,
      1 / n,
      1,
      L.service,
    )
  }
  if (!k) return
  for (let j = 0; j < 3; j++) {
    const t = 0.186 + 0.395 * j
    B.box(0.0, -0.147, t, 0.994, 0.037, 0.093, brass, M.brass)
  }
  const count = k === 2 ? 19 : 9
  for (let i = 0; i < count; i++) {
    let u = (i + 0.5) / count - 0.5
    let z = front(u)
    if (k === 2) {
      B.tube(u, -0.213, z - 0.047, 0.018, 0.051, brass, M.brass, 7)
      jewel(B, u, -0.226, z - 0.047, 0.022, 0.031, ivory, L.amber, 8, 4)
    } else B.box(u, -0.191, z - 0.047, 0.023, 0.066, 0.068, ivory, L.amber)
  }
  B.box(0, -0.146, 0.5, 0.814, 0.049, 0.795, ivory, M.paint)
  for (let i of [-1, 0, 1]) B.box(i * 0.288, -0.173, 0.523, 0.037, 0.011, 0.717, ivory, L.amber)
}
