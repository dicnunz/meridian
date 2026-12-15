// A strip may follow a curved, cupped or twisted blade. Derive the
// surface normal from adjacent samples and preserve the UV of the
// growing edge, so the veins bend with the surface.
import { patch, pipe, pathOf } from '../../craft.js'
import { jewel } from '../../bell/iron.js'
const { sin, cos, PI, hypot, abs, min, max } = Math
export const F = {
  stem: 20,
  blade: 21,
  split: 22,
  plume: 23,
  sword: 24,
  spine: 25,
  pad: 26,
  barrel: 27,
  flat: 28,
  iris: 29,
  petal: 30,
  vein: 31,
  seed: 32,
  cord: 33,
  bark: 34,
  bud: 35,
  nectar: 36,
  lotus: 37,
  petiole: 38,
}
export const turn = 2.39996322973
export const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a, r) => [a[0] * r, a[1] * r, a[2] * r]
export const alpha = (a, b, d) => [a[0] + b[0] * d, a[1] + b[1] * d, a[2] + b[2] * d]
export const unit = (p) => scale(p, 1 / (hypot(...p) || 1))
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const radial = (a, r = 1, h = 0) => [r * sin(a), h, r * cos(a)]
export const up = [0, 1, 0]
export function lamina(b, n, m, c, kind, fn) {
  const r = []
  for (let j = 0; j <= m; j++) {
    const a = []
    for (let i = 0; i <= n; i++) a.push(fn((2 * i) / n - 1, j / m))
    r.push(a)
  }
  patch(
    b,
    n,
    m,
    (s, t, i, j) => {
      const a = sub(r[j][min(n, i + 1)], r[j][max(i - 1, 0)])
      const d = sub(r[min(m, j + 1)][i], r[max(j - 1, 0)][i])
      return [r[j][i], unit(cross(d, a)), s, t]
    },
    c,
    kind,
  )
}
export function lash(b, p, q, r, c, kind = F.stem, bend = 0, n = 5) {
  if (!bend) b.beam(p, q, r * 1.8, c, kind)
  else
    pipe(
      b,
      pathOf(n, (t) => [
        p[0] * (1 - t) + t * q[0],
        p[1] * (1 - t) + t * q[1] + bend * sin(t * PI),
        p[2] * (1 - t) + t * q[2],
      ]),
      r,
      c,
      kind,
      6,
    )
}
export function petiole(b, k, p, q, r, c, kind = F.stem) {
  if (k > 1) pipe(b, [p, q], r, c, kind, 7)
  else b.beam(p, q, 1.83 * r, c, kind)
}
// w is a half width. Positive arch lifts the midrib. A leaf can
// droop below its root, flex away from the stalk, and roll at its tip.
export function bladeOf(b, k, p, a, len, y, w, arch, c, kind = F.blade, form = {}) {
  const {
    power = 0.728,
    cup = 0.18,
    twist = 0,
    wave = 0.067,
    side = 0,
    curve = 0,
    wide = 0.17,
    pitch = 0,
    spline = 0,
  } = form
  const co = cos(a),
    si = sin(a)
  const m = form.m ?? [2, 4, 8, 14][k],
    n = form.n ?? [1, 2, 4, 6][k]
  function pt(u, v) {
    const wavelet = sin(PI * v)
    const d = len * (v - curve * wavelet)
    const f = powLeaf(v, power, wide)
    const width = w * f
    const tilt = pitch + twist * v
    const x = width * u * cos(tilt) + side * wavelet
    const lift =
      width * (u * sin(tilt) + u * u * (cup + wave * sin(v * 22 + u * 1.81))) +
      arch * wavelet +
      spline * sin(v * PI * 2)
    return [p[0] + d * si + x * co, p[1] + v * y + lift, p[2] + d * co - x * si]
  }
  lamina(b, n, m, c, kind, pt)
  if (form.rib && k > 1)
    pipe(
      b,
      pathOf(m, (t) => pt(0, t)),
      (t) => w * (0.043 - 0.033 * t),
      form.rib,
      F.cord,
      k === 3 ? 6 : 4,
    )
  return pt
}
export function powLeaf(v, p = 0.667, wide = 0.12) {
  return max(0.007, sin(PI * (v + wide * v * (1 - v)))) ** p
}
// Flower faces can be horizontal, vertical or inclined. Return
// an orthonormal basis with one axis aligned to the flower tube.
export function socket(direction) {
  const N = unit(direction)
  const U = unit(cross(abs(N[1]) < 0.989 ? up : [0, 0, 1], N))
  const V = cross(N, U)
  return { N, U, V, rad: (a, d = 1) => alpha(scale(U, sin(a) * d), V, cos(a) * d) }
}
export function petal(b, k, P, basis, a, length, w, stem, rim, c, kind = F.petal, opts = {}) {
  const {
    curl = 0.26,
    rag = 0.031,
    off = 0,
    bend = 0,
    power = 0.61,
    wide = -0.45,
    cup = 0.23,
    asym = 0,
    twist = 0,
  } = opts
  const D = basis.rad(a),
    Q = basis.rad(a + PI / 2),
    N = basis.N
  const n = opts.n ?? [1, 2, 4, 6][k],
    m = opts.m ?? [1, 3, 5, 7][k]
  lamina(b, n, m, c, kind, (u, v) => {
    const t = m === 1 ? 0.52 : powLeaf(v, power, wide),
      f = sin(PI * v)
    const x = w * t * (u + asym * u * u) + w * bend * f
    const y =
      stem +
      rim * v +
      curl * length * f +
      w * t * (u * u * cup + rag * sin(v * 21 + u * 7.1) + twist * u * v)
    const z = off + length * (v - 0.067 * u * u * t)
    return [
      P[0] + D[0] * z + Q[0] * x + N[0] * y,
      P[1] + D[1] * z + Q[1] * x + N[1] * y,
      P[2] + D[2] * z + Q[2] * x + N[2] * y,
    ]
  })
}
export function round(b, k, p, r, h, c, type = F.seed, n) {
  jewel(b, ...p, r, h, c, type, n ?? [5, 7, 10, 14][k], [3, 4, 6, 9][k])
}
