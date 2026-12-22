// Lane charts. A bounded cubic over a chord can be read in four
// texels near the player, including its chainage. Local coordinates
// stay small even on the last block before the cylinder wraps.
import { wrapDelta } from '../roads/frame.js'
const { max, min, sqrt, hypot, abs } = Math
export const scale = 256,
  bendScale = 3200
export function alongArc(section, t = 1) {
  // Simpson integration. Sections shorten with the bending radius.
  const a = section.a,
    b = section.b
  const q = t * ((a + b) * 3 * t - 4 * a - 2 * b) + a
  const v = t * ((a + b) * 0.75 * t - 2 * a - b) + a
  return (t * section.h * (sqrt(1 + a * a) + 4 * sqrt(1 + v * v) + sqrt(1 + q * q))) / 6
}
function gradient(d1, d2, x, z) {
  const s = (d1 * z - d2 * x) / (d1 * x + d2 * z)
  if (!(abs(s) < 0.49)) throw Error('Lane folds back on itself')
  return s
}
// Keep each section in one numeric slab. Storing the measurements
// on thousands of JavaScript objects allocates boxed doubles and
// puts a sustained cost on collection while the player is moving.
class Strip {
  constructor(data, n, x, z, dx, dz, h, c, s, a, b, at, lane, k) {
    this.data = data
    this.n = n
    this.lane = lane
    this.k = k
    data[n + 0] = x
    data[n + 1] = z
    data[n + 2] = dx
    data[n + 3] = dz
    data[n + 4] = h
    data[n + 5] = c
    data[n + 6] = s
    data[n + 7] = a
    data[n + 8] = b
    data[n + 9] = at
    data[n + 10] = alongArc(this)
  }
  get x() {
    return this.data[this.n + 0]
  }
  get z() {
    return this.data[this.n + 1]
  }
  get dx() {
    return this.data[this.n + 2]
  }
  get dz() {
    return this.data[this.n + 3]
  }
  get h() {
    return this.data[this.n + 4]
  }
  get c() {
    return this.data[this.n + 5]
  }
  get s() {
    return this.data[this.n + 6]
  }
  get a() {
    return this.data[this.n + 7]
  }
  get b() {
    return this.data[this.n + 8]
  }
  get at() {
    return this.data[this.n + 9]
  }
  get length() {
    return this.data[this.n + 10]
  }
}
// x,z are pairs of planar coordinates (metres), first point is at
// the centreline of the parent road, last on the receiving street.
export function axis(
  coords,
  id,
  from,
  to,
  slab = new Float64Array((coords.length / 2 - 1) * 11),
  first = 0,
) {
  const segments = []
  let length = 0
  let l = Infinity,
    r = -Infinity,
    b = Infinity,
    t = -Infinity
  const count = coords.length
  let high = 0,
    lowest = Infinity
  for (let k = 0; k < count - 2; k += 2) {
    const x = coords[k],
      z = coords[k + 1],
      u = coords[k + 2],
      v = coords[k + 3]
    const dx = u - x,
      dz = v - z
    const h = hypot(dx, dz)
    if (h < 1.67 || h > 29) throw Error('Invalid chord ' + h)
    const q = 1 / h,
      c = dx * q,
      s = dz * q
    let a = 0,
      f = 0
    if (k > 0) {
      const i = x - coords[k - 2],
        j = z - coords[k - 1],
        n = 1 / hypot(i, j)
      a = gradient(c + i * n, s + j * n, c, s)
    }
    if (k + 4 < count) {
      const i = coords[k + 4] - u,
        j = coords[k + 5] - v,
        n = 1 / hypot(i, j)
      f = gradient(c + i * n, s + j * n, c, s)
    }
    // Positive transverse distance is left of this tangent in
    // the survey chart. The previous chord has the opposite slope.
    const row = new Strip(slab, (first + (k >> 1)) * 11, x, z, dx, dz, h, c, s, -a, -f, length, id, k >> 1)
    length += row.length
    segments.push(row)
    high = max(high, abs(4 * a + 2 * f) / h, abs(2 * a + 4 * f) / h)
    lowest = min(lowest, h)
    l = min(l, x, u)
    r = max(r, x, u)
    b = min(b, z, v)
    t = max(t, z, v)
  }
  return { id, from, to, segments, length, west: l, north: b, east: r, south: t, high, lowest }
}
export function bracket(e, s) {
  const a = e.segments
  let lo = 0,
    hi = a.length
  while (hi - lo > 1) {
    const mid = (hi + lo) >> 1
    if (s < a[mid].at) hi = mid
    else lo = mid
  }
  return a[lo]
}
export function cubic(q, t, side = 0, out = {}) {
  const d = q.a + q.b,
    m = t * (t - 1)
  const v = m * (t * d - q.a)
  const rate = d * t * (3 * t - 2) + q.a * (1 - 2 * t)
  const k = 1 / (1 + rate * rate),
    n = sqrt(k)
  const dx = (q.c - q.s * rate) * n,
    dz = (q.s + q.c * rate) * n
  out.x = q.x + q.dx * t - q.dz * v - dz * side
  out.z = q.z + q.dz * t + q.dx * v + dx * side
  out.dx = dx
  out.dz = dz
  out.curve = ((d * (6 * t - 2) - 2 * q.a) * k * n) / q.h
  out.slot = q.k
  out.u = t
  return out
}
export function alongLane(e, s, side = 0, out = {}) {
  const q = bracket(e, s)
  const a = max(0, min(q.length, s - q.at))
  let t = a / q.length
  const h = alongArc(q, t)
  const m = t * ((q.a + q.b) * 3 * t - 4 * q.a - 2 * q.b) + q.a
  t += (a - h) / (q.h * sqrt(1 + m * m))
  return cubic(q, t, side, out)
}
// Derivative of squared distance, with a second-order correction.
// The two outer caps are genuine. No extrapolation across the spine.
export function snap(q, x, z, out) {
  const px = wrapDelta(x - q.x),
    pz = z - q.z
  const u = (px * q.c + pz * q.s) / q.h,
    v = (pz * q.c - px * q.s) / q.h
  let t = max(0, min(1, u))
  const a = q.a,
    d = a + q.b
  for (let i = 0; i < 5; i++) {
    const y = t * (t - 1) * (d * t - a)
    const r = d * t * (3 * t - 2) + a * (1 - 2 * t)
    const dd = d * (6 * t - 2) - 2 * a
    const next = max(0, min(1, t + (u - t + (v - y) * r) / max(0.158, 1 + r * r + (y - v) * dd)))
    if (abs(next - t) < 1e-6) {
      t = next
      break
    }
    t = next
  }
  const lateral = v - t * (t - 1) * (d * t - a),
    ds = u - t
  const square = (ds * ds + lateral * lateral) * q.h * q.h
  if (out) {
    out.t = t
    out.s = q.at + alongArc(q, t)
    out.d = sqrt(square)
    const rate = d * t * (3 * t - 2) + a * (1 - 2 * t)
    out.offset = ((lateral - ds * rate) * q.h) / sqrt(1 + rate * rate)
  }
  return square
}
