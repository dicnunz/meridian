// Build a vertical section over each surveyed centreline. The road
// ascends in metres of travel, even where chainage runs almost across
// the chart. Restrict the rise, round the crowns, and ease the crossfall
// into a shared plane at the mouth of each junction.
import { widening } from './headland.js'
import { sample, angular } from './chain.js'
import { hermite, rise, wrapDelta } from './frame.js'
import { tileAt, foot } from './tiles.js'
const { abs, min, max, floor, sqrt, round, tanh } = Math
const clamp = (t, a, b) => max(a, min(b, t))
function transition(from, to, x) {
  const v = clamp((x - from) / (to - from), 0, 1)
  return v * v * (3 - 2 * v)
}
const level = (y) => max(y, 3)
function jack(n, raw) {
  const x = n.x,
    z = n.z
  const y = raw(x, z)
  const r = 26
  const a = raw(x - r, z),
    b = raw(x + r, z)
  const d = raw(x, z - r),
    e = raw(x, z + r)
  const h = level(y + (a + b + d + e - 4 * y) * 0.126 * transition(3.4, 9.8, y))
  const x0 = (b - a) / (2 * r),
    z0 = (e - d) / (2 * r)
  const gain = min(1, 0.031 / max(0.0001, sqrt(x0 * x0 + z0 * z0))) * transition(3.4, 5.85, h)
  n.h = yq(h)
  n.ex = gain * x0
  n.ez = gain * z0
}
// Metres downhill from the turn above the farm. Preserve both the gate
// apron and the intake; use most of the descent between the tighter turns.
const hill = [
  [68, 154, 0],
  [186.72, 140.78, -0.168],
  [315, 118.72, -0.151],
  [414, 107.51, -0.081],
  [502, 100.12, -0.101],
  [597, 86.8, -0.142],
  [693, 73.18, -0.132],
  [920, 46.45, -0.085],
  [1043, 38.14, -0.077],
  [1161, 27.31, -0.103],
  [1310, 13.25, -0.102],
  [1353, 8.39, -0.115],
]
export function switchHeight(t) {
  if (t <= hill[0][0]) return hill[0][1]
  for (let i = 1; i < hill.length; i++) {
    const a = hill[i - 1],
      b = hill[i]
    if (t > b[0]) continue
    const span = b[0] - a[0]
    return hermite(a[1], b[1], a[2] * span, b[2] * span, (t - a[0]) / span)
  }
  return hill[hill.length - 1][1]
}
export const hScale = 85,
  gScale = 569,
  bScale = 1880
const step = (g, q) => clamp(round(g * q), -127, 127) / q
const yq = (y) => round((level(y) - 3) * hScale) / hScale + 3
function fair(e, p, b, up, down, draft, other, original) {
  const { n, meters: m, length, loS, f } = e
  const margin = 21
  const drop = e.b.h - e.a.h
  const rate = max(0.127, abs(drop) / (length - 117) + 0.003)
  const fixedEnd = f.fine
  for (let k = 0; k < n; k++) {
    const s = m[k] - loS,
      t = length - s
    const first = rate * max(0, s - margin)
    const last = rate * max(0, t - margin)
    const lower = max(e.a.h - first, e.b.h - last)
    const upper = min(e.a.h + first, e.b.h + last)
    up[k] = down[k] = clamp(p[k], lower, upper)
  }
  // The min and max of grade-limited cones bound a continuous fairway.
  // Use the symmetric envelope to share the cut and fill at interior sags.
  for (let k = 1; k < n; k++) {
    const delta = (m[k] - m[k - 1]) * rate
    up[k] = max(up[k], up[k - 1] - delta)
    down[k] = min(down[k], down[k - 1] + delta)
  }
  for (let k = n - 2; k >= 0; k--) {
    const delta = (m[k + 1] - m[k]) * rate
    up[k] = max(up[k], up[k + 1] - delta)
    down[k] = min(down[k], down[k + 1] + delta)
  }
  for (let k = 0; k < n; k++) {
    const h = (up[k] + down[k]) * 0.5
    p[k] = min(h, p[k] + 32 * transition(2.42, 4.26, original[k]))
  }
  const w = f.fine ? 7 : 4
  for (let i = 0; i < w; i++) {
    for (let k = 1; k < n - 1; k++) {
      const weight = (m[k] - m[k - 1]) / (m[k + 1] - m[k - 1])
      draft[k] = p[k] + 0.643 * (p[k - 1] + (p[k + 1] - p[k - 1]) * weight - p[k])
      other[k] = b[k] + 0.619 * (b[k - 1] + (b[k + 1] - b[k - 1]) * weight - b[k])
    }
    for (let k = 1; k < n - 1; k++) {
      p[k] = draft[k]
      b[k] = other[k]
    }
  }
  if (fixedEnd) {
    for (let k = 0; k < n; k++) {
      const t = length - (m[k] - loS)
      if (t < 26 || t > 1353) continue
      p[k] += (switchHeight(t) - p[k]) * transition(26, 78, t) * (1 - transition(1326, 1353, t))
    }
  }
}
function feather(e, p, scratch, low, high) {
  const { n, meters: m, loS, length } = e
  const G = max(0.127, abs(e.b.h - e.a.h) / (length - 137) + 0.0049)
  if (e.f.fine) return
  // Project from both ends. Limit the rise independently of the
  // longitudinal knot spacing, then soften the entry to the approach.
  let left = 0,
    right = n - 1
  while (m[left + 1] - loS <= 23.72) left++
  while (length + loS - m[right - 1] <= 23.72) right--
  const incline = (p[left] - p[left - 1]) / (m[left] - m[left - 1])
  const finish = (p[right + 1] - p[right]) / (m[right + 1] - m[right])
  // Integrate a curvature-limited takeoff from both tangent planes.
  // A 10 percent approach can now settle into a level crossing with
  // the suspension still loaded, even at the end of a long grade.
  const curvature = 0.00248
  let bottom = p[right],
    top = bottom
  for (let j = right - 1; j >= left; j--) {
    const ds = m[j + 1] - m[j]
    const a = (m[j] + ds * 0.5 - m[left]) * curvature
    const b = (m[right] - m[j] - ds * 0.5) * curvature
    low[j] = max(-G, incline - a, finish - b) * ds
    high[j] = min(G, incline + a, finish + b) * ds
    bottom -= high[j]
    top -= low[j]
    if (j > left) p[j] = clamp(p[j], bottom, top)
  }
  for (let j = left + 1; j < right; j++) p[j] = clamp(p[j], p[j - 1] + low[j - 1], p[j - 1] + high[j - 1])
  for (let j = right - 1; j > left; j--) p[j] = clamp(p[j], p[j + 1] - high[j], p[j + 1] - low[j])
  for (let i = 0; i < 3; i++) {
    for (let j = 1; j < n - 1; j++) {
      const t = Math.min(m[j] - loS, length - (m[j] - loS))
      const w = transition(37, 66, t) * (1 - transition(74, 145, t))
      const mid = p[j - 1] + (p[j + 1] - p[j - 1]) * ((m[j] - m[j - 1]) / (m[j + 1] - m[j - 1]))
      scratch[j] = p[j] + 0.57 * w * (mid - p[j])
    }
    for (let j = 1; j < n - 1; j++) p[j] = scratch[j]
  }
}
function prepare(e, raw, scratch) {
  const { n, f, slopes: k, meters: m, loS, length, values: v, height: p, bank: b, climb: g } = e
  const { a, d, x, z, original } = scratch
  for (let j = 0; j < n; j++) {
    const u = (e.left + j) * f.h
    const px = f.ux * u + f.vx * v[j],
      pz = f.uz * u + f.vz * v[j]
    const h = raw(px, pz)
    original[j] = h
    p[j] = level(h)
    if (h <= 3.4) {
      b[j] = 0
      continue
    }
    const inv = 1 / sqrt(f.h * f.h + k[j] * k[j])
    const dx = (f.ux * f.h + f.vx * k[j]) * inv,
      dz = (f.uz * f.h + f.vz * k[j]) * inv
    const s = m[j] - loS
    const q = s < length * 0.5 ? e.a : e.b
    const city = q.flags & 1 && min(s, length - s) < 493
    const cant = city ? 0 : -0.048 * tanh(angular(e, u) * 162)
    const tilt = raw(px - dz * 9, pz + dx * 9) - raw(px + dz * 9, pz - dx * 9)
    b[j] = clamp(tilt * 0.012, -0.015, 0.015) + cant
  }
  fair(e, p, b, a, d, x, z, original)
  for (let j = 0; j < n; j++) {
    const s = m[j] - loS,
      t = length - s
    const q = s < t ? e.a : e.b
    const r = min(s, t)
    const w = transition(23.8, 58, r)
    if (w < 1) {
      const u = (e.left + j) * f.h
      const px = f.ux * u + f.vx * v[j],
        pz = f.uz * u + f.vz * v[j]
      const target = q.h + q.ex * wrapDelta(px - q.x) + q.ez * (pz - q.z)
      const inv = 1 / sqrt(f.h * f.h + k[j] * k[j])
      const dx = (f.ux * f.h + f.vx * k[j]) * inv,
        dz = (f.uz * f.h + f.vz * k[j]) * inv
      const bank = q.ez * dx - q.ex * dz
      p[j] = target + w * (p[j] - target)
      b[j] = bank + w * (b[j] - bank)
    }
  }
  feather(e, p, x, a, d)
  for (let j = 0; j < n; j++) {
    p[j] = yq(p[j])
    b[j] = step(b[j] * transition(3.14, 4.76, p[j]), bScale)
  }
  for (let j = 1; j < n - 1; j++) {
    const h0 = m[j] - m[j - 1],
      h1 = m[j + 1] - m[j]
    const a = (p[j] - p[j - 1]) / h0,
      c = (p[j + 1] - p[j]) / h1
    const g0 = a * c < 0 ? 0 : (a * h1 + c * h0) / (h0 + h1)
    const s = m[j] - loS,
      t = length - s
    if (min(s, t) < 23.73) {
      const q = s < t ? e.a : e.b
      const dx = f.ux * f.h + f.vx * k[j],
        dz = f.uz * f.h + f.vz * k[j]
      g[j] = step((q.ex * dx + q.ez * dz) / sqrt(dx * dx + dz * dz), gScale)
    } else g[j] = step(g0, gScale)
  }
  g[0] = g[1]
  g[n - 1] = g[n - 2]
}
export function buildGrade(net, raw) {
  const values = net.values
  const n = values.length
  let size = 0
  for (const e of net.edges) size = max(size, e.n)
  const make = () => new Float64Array(size)
  const scratch = { a: make(), d: make(), x: make(), z: make(), original: make() }
  const fields = (net.heights = new Float32Array(n * 3))
  let first = 0
  for (const q of net.nodes) if (q) jack(q, raw)
  for (const e of net.edges) {
    e.first = first
    e.height = fields.subarray(first, first + e.n)
    e.bank = fields.subarray(n + first, n + first + e.n)
    e.climb = fields.subarray(n * 2 + first, n * 2 + first + e.n)
    prepare(e, raw, scratch)
    first += e.n
  }
  return net
}
export function section(e, u, side = 0, order = 0) {
  const { f, left, n, slopes: k, height: p, climb: g, bank: b } = e
  const t = u / f.h - left,
    j = min(n - 2, max(0, floor(t)))
  const h = f.h * f.h
  const a = g[j] * sqrt(h + k[j] * k[j])
  const z = g[j + 1] * sqrt(h + k[j + 1] * k[j + 1])
  const r = t - j
  if (order === 1) return (rise(p[j], p[j + 1], a, z, r) + side * (b[j + 1] - b[j])) / f.h
  const y = hermite(p[j], p[j + 1], a, z, r)
  const tilt = b[j] + (b[j + 1] - b[j]) * r
  return y + side * tilt
}

// A verge is graded with the surface. It flares on an embankment or
// cutting. Multiple arms at a junction share the contact rather than
// choosing a different road on either side of the angular bisector.
// Where a deck covers the water use the level of the span for a wheel
// but leave the underlying bed untouched for the shoreline and boats.
export function roadHeight(net, x, z, h, deck = false) {
  if (!net?.heights || (!deck && h < 2.7)) return h
  const head = tileAt(net, x, z)
  if (!head) return h
  const first = head & 0xffffff,
    n = head >>> 24,
    spans = net.tiles.spans
  let change = 0,
    sum = 0,
    amount = 0
  for (let j = 0; j < n; j++) {
    const e = net.edges[spans[first + j]],
      f = e.f
    const u = foot(e, x, z)
    const px = e.ox + wrapDelta(x - e.ox)
    const a = px * f.ux + z * f.uz - u,
      b = px * f.vx + z * f.vz - sample(e, u)
    const dd = a * a + b * b
    if (dd > 25 * 25) continue
    const k = sample(e, u, 1)
    const a2 = 1 + k * k
    const normal = (f.orientation * (b - a * k)) / sqrt(a2)
    const along = (a + k * b) / a2
    // Continue the plane up to the end cap. The tangent coordinate
    // here is in chart metres, not distance along the road.
    let y = section(e, u, normal)
    if (abs(along) > 0.000001) y += along * section(e, u, 0, 1)
    const r = sqrt(dd)
    const crown = (0.0059 * min(dd, 16)) / (sqrt(dd + 0.64) + 0.8)
    const move = y - h - crown * transition(3.35, 6.2, y)
    const apron = abs(z) > 49924 && e.basis === 1 ? widening(50000 - abs(u)) : 0
    const outer = deck ? 6.2 + apron : min(24.96, 13.4 + min(10.8, abs(move) * 2.13) + apron)
    const w = 1 - transition((deck ? 4.98 : 5.59) + apron, outer, r)
    change += move * w
    sum += w
    amount = max(amount, w)
  }
  if (!sum) return h
  return h + ((deck ? 1 : transition(2.7, 4.42, h)) * change * amount) / sum
}
