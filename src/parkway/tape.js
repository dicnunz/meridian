import { mix, wrap, mod, clamp } from '../land.js'
import { shoulder, branch } from './plans.js'
const { hypot, sqrt, atan2 } = Math
// One survey shared by the tyre model, the road book, traffic and
// extrusions. Keep metre-scale position in doubles for long approaches.
export function tape(id, course, points, closed = false) {
  const n = points.length - 1
  const x = new Float64Array(n + 1),
    z = new Float64Array(n + 1),
    y = new Float64Array(n + 1)
  const s = new Float64Array(n + 1),
    t = new Float64Array(n + 1)
  const dx = new Float32Array(n + 1),
    dz = new Float32Array(n + 1)
  const slope = new Float32Array(n + 1)
  const bank = closed ? null : new Float32Array(n + 1)
  const width = closed ? shoulder : branch
  for (let k = 0; k <= n; k++) {
    const a = points[k]
    x[k] = a.x
    z[k] = a.z
    y[k] = a.y
    if (bank) bank[k] = a.bank || 0
    dx[k] = a.dx
    dz[k] = a.dz
    if (k > 0) s[k] = s[k - 1] + hypot(x[k] - x[k - 1], z[k] - z[k - 1])
    t[k] = a.t ?? s[k]
  }
  for (let i = 0; i <= n; i++) {
    const a = i === 0 ? (closed ? n - 1 : 0) : i - 1
    const b = i === n ? (closed ? 1 : n) : i + 1
    slope[i] = (y[b] - y[a]) / (s[b] - s[a] + (b < a ? s[n] : 0))
  }
  // A width discontinuity can only occur between two spans. Its end
  // section belongs to the adjacent ramp and is absent on purpose.
  const wings = closed ? new Float32Array(n * 4) : null
  const seek = new Uint32Array(1 + (s[n] >> 4))
  let low = 0
  for (let j = 0; j < seek.length; j++) {
    while (low + 1 < n && s[low + 1] <= j * 16) low++
    seek[j] = low
  }
  return { id, course, n, x, y, z, s, t, dx, dz, slope, bank, wings, width, closed, len: s[n], seek }
}
export const loopS = (r, q) => (q >= 0 && q < r.len ? q : r.closed ? mod(q, r.len) : clamp(q, 0, r.len))
export function indexOf(r, s) {
  let k = r.seek[s >> 4]
  while (k + 1 < r.n && r.s[k + 1] <= s) k++
  return k
}
export function mark(r, chainage) {
  let a = 0,
    b = r.n
  while (a + 1 < b) {
    const m = (a + b) >> 1
    if (r.t[m] <= chainage) a = m
    else b = m
  }
  return mix(r.s[a], r.s[b], (chainage - r.t[a]) / (r.t[b] - r.t[a]))
}
export function height(r, k, m) {
  const u = 1 - m
  const diff = r.y[k + 1] - r.y[k]
  return (
    r.y[k] +
    m * m * (3 - 2 * m) * diff +
    (r.s[k + 1] - r.s[k]) * m * u * (u * r.slope[k] - m * r.slope[k + 1])
  )
}
export function pose(r, d, offset = 0, out = {}) {
  const s = loopS(r, d)
  const k = indexOf(r, s),
    l = k + 1
  const m = (s - r.s[k]) / (r.s[l] - r.s[k])
  const dx = mix(r.dx[k], r.dx[l], m),
    dz = mix(r.dz[k], r.dz[l], m)
  const inv = 1 / sqrt(dx * dx + dz * dz)
  out.x = mix(r.x[k], r.x[l], m) - offset * dz * inv
  out.bank = r.bank ? mix(r.bank[k], r.bank[l], m) : 0
  out.y = height(r, k, m) + out.bank * offset
  out.z = mix(r.z[k], r.z[l], m) + offset * dx * inv
  out.dx = dx * inv
  out.dz = dz * inv
  out.grade = mix(r.slope[k], r.slope[l], m)
  out.s = s
  out.k = k
  out.m = m
  return out
}
export function available(r, k, m, side) {
  if (!r.wings) return r.width
  const q = 4 * k + (side < 0 ? 0 : 2)
  return r.width + mix(r.wings[q], r.wings[q + 1], m)
}
export function bearing(point, side = 1) {
  return atan2(side * point.dx, -side * point.dz)
}
// Approximate a tyre contact on the linearly swept, undivided road
// strip. Project against the two endpoint tangents rather than against
// the chord. This also handles the inside of a 74 m-radius loop.
export function sample(r, i, x, z, out) {
  const k = i + 1
  const x0 = wrap(x - r.x[i]),
    z0 = z - r.z[i]
  const x1 = x0 + r.x[i] - r.x[k],
    z1 = z - r.z[k]
  const low = x0 * r.dx[i] + z0 * r.dz[i],
    high = x1 * r.dx[k] + z1 * r.dz[k]
  if (low < -0.00006 || high > 0.00006) return false
  const f = clamp(low / (low - high))
  // Linear interpolation is exact on a tangent. One correction on
  // curves cancels the chord error even on the tightest turning loop.
  const d = (x0 - x1) * (r.dx[k] - r.dx[i]) + (z0 - z1) * (r.dz[k] - r.dz[i])
  const m = clamp(f + (d * f * (1 - f)) / (low - high - d * (1 - 2 * f)))
  const ex = mix(r.dx[i], r.dx[k], m),
    ez = mix(r.dz[i], r.dz[k], m)
  out.m = m
  out.v = (mix(z0, z1, m) * ex - mix(x0, x1, m) * ez) / sqrt(ex * ex + ez * ez)
  out.y = height(r, i, m) + (r.bank ? mix(r.bank[i], r.bank[k], m) * out.v : 0)
  out.s = mix(r.s[i], r.s[k], m)
  return true
}
