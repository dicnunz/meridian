// Section tools. Dimensions are metres. u=0 is the centre of the
// bonnet, x>0 is the driver's side, and z>0 points towards the nose.
export const { sin, cos, PI, abs, min, max, sign, sqrt, hypot, exp, pow } = Math
export const tau = 2 * PI,
  mix = (a, b, t) => a + (b - a) * t
export const sides = [-1, 1],
  white = 0xffffff,
  rubber = 0x16181b,
  soot = 0x0b0d0e,
  trim = 0x282d32,
  paint = 50,
  metal = 53,
  glass = 51,
  carbon = 120,
  polished = 121,
  ceramic = 122,
  seam = 123,
  lens = 124
export const blend = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)]
export const plus = (p, x = 0, y = 0, z = 0) => [p[0] + x, p[1] + y, p[2] + z]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const unit = (p) => {
  const a = hypot(...p) || 1
  return [p[0] / a, p[1] / a, p[2] / a]
}
export const shift = (a, n, d) => [a[0] + d * n[0], a[1] + d * n[1], a[2] + d * n[2]]
export const seq = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, j) => mix(a, b, j / n))
export const sorted = (arr) => Array.from(new Set(arr)).sort((a, b) => a - b)
export const reflect = (a) =>
  a
    .slice(1)
    .reverse()
    .map((x) => -x)
    .concat(a)
export const clamp = (x) => min(1, max(0, x))
export function bell(x, c, w) {
  return exp(-(((x - c) / w) ** 2))
}
export function ease(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const bez = (p, q, r, s, t) => {
  const f = 1 - t
  return p * f * f * f + 3 * q * t * f * f + 3 * r * t * t * f + s * t * t * t
}
// At wheel openings we sample strips on a different grid on either
// side of the tyre. Supply the gradient of the continuous surface there,
// otherwise long incident triangles make highlights turn into zigzags.
export function fair(B, U, V, at, c, id, normal) {
  const i = B.positions.length / 3
  B.patch(U, V, at, c, id)
  if (!normal) return
  let k = i
  const rows = typeof V === 'number' ? seq(V) : V
  const cols = typeof U === 'number' ? seq(U) : U
  for (const v of rows) {
    for (const u of cols) {
      const n = normal(u, v, k)
      if (n && dot(n, n) > 0.998) B.slopes.push(k, n[0], n[1], n[2])
      k++
    }
  }
}
export function gradient(f, u, v, h = 0.0005) {
  const a = sub(f(u + h, v), f(u - h, v)),
    b = sub(f(u, v + h), f(u, v - h))
  return unit(cross(a, b))
}
// Sweep a true round bead along a 3D boundary. Transport the local
// transverse vector by projection to avoid twists where the curvature dies.
export function bead(B, path, r, c, id = 0, n = 6, hint = [0, 1, 0], loop = false) {
  if (path.length < 2) return
  let crosswise = hint
  const span = path.map((p, i) => {
    const before = path[i > 0 ? i - 1 : loop ? path.length - 2 : 0]
    const after = path[i + 1 < path.length ? i + 1 : loop ? 1 : path.length - 1]
    const t = unit(sub(after, before))
    if (abs(dot(crosswise, t)) > 0.995) crosswise = abs(t[0]) < 0.71 ? [1, 0, 0] : [0, 1, 0]
    const b = unit(cross(t, crosswise))
    crosswise = cross(b, t)
    return [crosswise, b]
  })
  if (loop) span[span.length - 1] = span[0]
  B.patch(
    n,
    path.map((_, i) => i),
    (u, i) => {
      const [a, b] = span[i]
      const R = typeof r === 'function' ? r(i / (span.length - 1)) : r
      return shift(shift(path[i], a, R * cos(u * tau)), b, R * sin(u * tau))
    },
    c,
    id,
    true,
  )
}
