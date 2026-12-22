// Coarse address book shared by the collision solver and GPU lookup.
// Bin each continuous link once per tile. Include the full width of its
// shoulders and enough space for a moving contact or a bridge pier.
import { cell, cellX, cellZ, wrapDelta } from './frame.js'
import { sample } from './chain.js'
const { abs, min, max, sqrt } = Math
const square = (x) => x * x
export const margins = 36
export function buildTiles(net) {
  const total = 1024 * 1024
  const heads = new Uint32Array(total)
  // Entries are one-based in the builder. Zero denotes the end of a list.
  let prior = new Uint32Array(327680),
    ids = new Uint16Array(prior.length)
  let n = 0
  function insert(i, j, id) {
    const k = cell(i, j),
      old = heads[k]
    if (old && ids[old] === id) return
    if (++n === prior.length) {
      const p = new Uint32Array(n << 1),
        a = new Uint16Array(n << 1)
      p.set(prior)
      a.set(ids)
      prior = p
      ids = a
    }
    prior[n] = old
    ids[n] = id
    heads[k] = n
  }
  for (let e of net.edges) {
    const { f, left, values: p, lo, hi, id } = e
    let x = e.a.x,
      z = e.a.z
    for (let j = 4; j < p.length - 2; j++) {
      const t = (left + j) * f.h
      const u = min(hi, t),
        v = t < hi ? p[j] : sample(e, hi)
      const x1 = f.ux * u + f.vx * v,
        z1 = f.uz * u + f.vz * v
      const a = cellX(min(x, x1) - margins),
        b = cellX(max(x, x1) + margins)
      const c = max(-512, cellZ(min(z, z1) - margins)),
        d = min(511, cellZ(max(z, z1) + margins))
      for (let i = a; i <= b; i++) for (let k = c; k <= d; k++) insert(i, k, id)
      x = x1
      z = z1
      if (t >= hi) break
    }
  }
  const spans = new Uint16Array(n)
  const cells = []
  let used = 0,
    peak = 0
  for (let k = 0; k < total; k++)
    if (heads[k]) {
      const first = used
      for (let j = heads[k]; j; j = prior[j]) spans[used++] = ids[j]
      const count = used - first
      heads[k] = first | (count << 24)
      peak = max(peak, count)
      cells.push(k)
    }
  net.tiles = { heads, spans, cells: Uint32Array.from(cells), peak }
  return net
}
export function tileAt(net, x, z) {
  if (abs(z) > 50040) return 0
  return net.tiles.heads[cell(cellX(x), min(511, max(-512, cellZ(z))))]
}
export function nearby(net, x, z, callback) {
  const hit = tileAt(net, x, z)
  if (!hit) return
  const base = hit & 0xffffff,
    n = hit >>> 24
  for (let j = 0; j < n; j++) callback(net.edges[net.tiles.spans[base + j]])
}
// At a switchback a short interval in northing can represent 140 m
// of travel. Use the zero of the *unit* tangent projection. Its derivative
// stays well conditioned up to the centre of curvature, unlike the slope
// of the squared-distance function far around the corner.
function corner(edge, u, v, extra) {
  let t = min(edge.hi, max(edge.lo, u))
  let lo = max(edge.lo, u - 36.51),
    hi = min(edge.hi, u + 36.51)
  if (hi <= lo) return t
  for (let i = 0; i < (extra ? 8 : 6); i++) {
    const g = sample(edge, t, 1)
    const d = v - sample(edge, t)
    const s = 1 + g * g,
      h = u - t
    let offset = h + g * d
    if (abs(offset) < 0.0000001) return t
    const rate = s - (sample(edge, t, 2) * (d - g * h)) / s
    if (offset > 0) lo = t
    else hi = t
    let q = t + offset / max(0.127 * s, rate)
    t = q >= lo && q <= hi ? q : 0.5 * (lo + hi)
  }
  return t
}
// Project the position on the tangent at the same station. A second
// iteration brings the residual on a sharp corner down to millimetres.
// A projection outside a link measures distance to the circular end.
export function foot(edge, x, z, extra = false) {
  const f = edge.f
  const dx = edge.ox + wrapDelta(x - edge.ox)
  const u = dx * f.ux + z * f.uz,
    v = dx * f.vx + z * f.vz
  if (f.fine) return corner(edge, u, v, extra)
  const p = min(edge.hi, max(edge.lo, u))
  const k = sample(edge, p, 1)
  const q = min(edge.hi, max(edge.lo, p + (u - p + k * (v - sample(edge, p))) / (1 + k * k)))
  if (!extra && abs(q - p) < 3.91) return q
  // Account for curvature on a hairpin. Limit the second derivative
  // term beyond the inside radius, where the nearest point can switch.
  let next = q
  for (let i = 0; i < (extra ? 2 : 1); i++) {
    const g = sample(edge, next, 1),
      d = v - sample(edge, next)
    const s = 1 + g * g
    const t = (u - next + g * d) / max(0.521 * s, s - sample(edge, next, 2) * d)
    next = min(edge.hi, max(edge.lo, next + t))
    if (abs(t) < 0.000025) break
  }
  return next
}
export function residual(edge, x, z, u) {
  const dx = edge.ox + wrapDelta(x - edge.ox),
    f = edge.f
  return square(dx * f.ux + z * f.uz - u) + square(dx * f.vx + z * f.vz - sample(edge, u))
}
export function projection(edge, x, z, out = {}) {
  const f = edge.f,
    u = foot(edge, x, z, true)
  const v = sample(edge, u),
    k = sample(edge, u, 1)
  const px = u * f.ux + v * f.vx,
    pz = u * f.uz + v * f.vz
  const dx = wrapDelta(x - px),
    dz = z - pz
  const n = 1 / sqrt(1 + k * k)
  out.x = x - dx
  out.z = pz
  out.dx = (f.ux + k * f.vx) * n
  out.dz = (f.uz + k * f.vz) * n
  out.side = out.dx * dz - out.dz * dx
  out.ahead = out.dx * dx + out.dz * dz
  out.distance = sqrt(dx * dx + dz * dz)
  out.edge = edge
  out.u = u
  return out
}
export function closest(net, x, z, within = margins, out = {}, except = null) {
  const hit = tileAt(net, x, z)
  if (!hit) return null
  const base = hit & 0xffffff,
    n = hit >>> 24
  const list = net.tiles.spans
  let selected = null,
    best = within * within
  for (let j = 0; j < n; j++) {
    const e = net.edges[list[base + j]]
    if (e === except) continue
    const u = foot(e, x, z)
    const d = residual(e, x, z, u)
    if (d < best) {
      best = d
      selected = e
    }
  }
  return selected ? projection(selected, x, z, out) : null
}
// Fast branch for the many queries on terrain with no paved street.
export function distance(net, x, z, limit = 32, exclude = null) {
  const hit = tileAt(net, x, z)
  if (!hit) return limit
  const base = hit & 0xffffff,
    n = hit >>> 24
  const list = net.tiles.spans
  let best = limit * limit
  for (let j = 0; j < n; j++) {
    const e = net.edges[list[base + j]]
    if (e === exclude) continue
    let u = foot(e, x, z)
    const d = residual(e, x, z, u)
    if (d < best) best = d
  }
  return sqrt(best)
}
