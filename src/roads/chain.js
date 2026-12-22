// Compact route graph. A knot carries the ordinate in the road's own
// survey frame. The same cubic interpolant is used by drivers, water
// crossings, shadow geometry, markings, verges and aerial views.
import { library } from '../archive.js'
import { frames, uAt, wrapDelta, hermite, rise, bend } from './frame.js'
const { floor, min, max, sqrt } = Math

export const pitch = 1024
export const markLo = (edge) => floor(edge.lo / edge.f.h) - 3
export const markHi = (edge) => Math.ceil(edge.hi / edge.f.h) + 3
export function makeNode(key, x, z, flags = 0) {
  return { key, i: (key & 63) - 32, j: (key >> 6) - 32, x, z, flags, arms: [] }
}
export function linkKey(key, type) {
  const next = (key & ~63) | ((key + 1) & 63)
  return type === 0 ? next : type === 1 ? key + 64 : type === 2 ? next + 64 : next - 64
}
export function makeSpan(a, b, basis, id) {
  // The two sweeping corners above Haven Pier need more stations
  // over their short northing than a regular through road.
  const steep = basis === 1 && a.i === 0 && a.j === -17
  const f = steep ? { ...frames[basis], h: frames[basis].h * 0.25, fine: true } : frames[basis],
    x = a.x + wrapDelta(b.x - a.x)
  const lo = uAt(f, a.x, a.z),
    hi = uAt(f, x, b.z)
  const span = {
    a,
    b,
    id,
    f,
    basis,
    lo,
    hi,
    left: 0,
    n: 0,
    ox: 0.5 * (a.x + x),
    loS: 0,
    length: 0,
    values: null,
    slopes: null,
    meters: null,
  }
  span.left = markLo(span)
  span.n = markHi(span) - span.left + 1
  a.arms.push({ edge: span, dir: 1 })
  b.arms.push({ edge: span, dir: -1 })
  return span
}
export function sample(span, u, order = 0) {
  const { values: p, slopes: k, f, left, n } = span
  const j = u / f.h - left
  const i = max(0, min(n - 2, floor(j))),
    t = j - i
  if (!order) return hermite(p[i], p[i + 1], k[i], k[i + 1], t)
  if (order === 1) return rise(p[i], p[i + 1], k[i], k[i + 1], t) / f.h
  return bend(p[i], p[i + 1], k[i], k[i + 1], t) / (f.h * f.h)
}
export const angular = (span, u) => {
  const slope = sample(span, u, 1)
  return (span.f.orientation * sample(span, u, 2)) / (1 + slope * slope) ** 1.5
}
function rate(h, k) {
  return sqrt(h * h + k * k)
}
function chain(span, u) {
  const { meters: m, slopes: k, f, left, n } = span
  const j = u / f.h - left
  const i = min(n - 2, max(0, floor(j)))
  return hermite(m[i], m[i + 1], rate(f.h, k[i]), rate(f.h, k[i + 1]), j - i)
}
export const along = (span, u) => chain(span, u) - span.loS
export function station(span, s) {
  if (s <= 0) return span.lo
  if (s >= span.length) return span.hi
  const { meters: m, slopes: k, f, left, n } = span
  const at = s + span.loS
  let i = 0,
    j = n - 1
  while (i + 1 < j) {
    const v = (i + j) >> 1
    if (m[v] <= at) i = v
    else j = v
  }
  const a = rate(f.h, k[i]),
    b = rate(f.h, k[j])
  let t = (at - m[i]) / (m[j] - m[i])
  for (let step = 0; step < 2; step++) t -= (hermite(m[i], m[j], a, b, t) - at) / rise(m[i], m[j], a, b, t)
  return (left + i + t) * f.h
}
export function atStation(span, u, side = 0, out = {}) {
  const { f } = span
  const p = sample(span, u),
    k = sample(span, u, 1)
  const n = 1 / sqrt(1 + k * k)
  const dx = (f.ux + f.vx * k) * n,
    dz = (f.uz + f.vz * k) * n
  out.x = u * f.ux + p * f.vx - side * dz
  out.z = u * f.uz + p * f.vz + side * dx
  out.dx = dx
  out.dz = dz
  out.u = u
  return out
}
export function metre(span, s, side = 0, out = {}) {
  return atStation(span, station(span, s), side, out)
}
function fit(span, p, k, m) {
  const n = p.length - 1,
    h = span.f.h
  for (let i = 2; i < n - 1; i++) k[i] = (p[i - 2] - p[i + 2] + 8 * (p[i + 1] - p[i - 1])) / 12
  k[0] = k[1] = k[2]
  k[n] = k[n - 1] = k[n - 2]
  for (let i = 0; i < n; i++) {
    // Simpson integration on each interval. This avoids causing a
    // pulse in the velocity as a wheel moves through a bend.
    const d = 1.5 * (p[i + 1] - p[i]) - 0.25 * (k[i] + k[i + 1])
    m[i + 1] = m[i] + (rate(h, k[i]) + 4 * rate(h, d) + rate(h, k[i + 1])) / 6
  }
  span.loS = chain(span, span.lo)
  span.length = chain(span, span.hi) - span.loS
}
export function readNetwork(packet) {
  const encoded = library(packet)
  const bytes = new DataView(encoded.buffer, encoded.byteOffset, encoded.length)
  let next = 0
  const u16 = () => {
    next += 2
    return bytes.getUint16(next - 2, true)
  }
  const i32 = () => {
    next += 4
    return bytes.getInt32(next - 4, true)
  }
  const nodes = new Array(65 * 64)
  const byCode = new Array(nodes.length * 4)
  const edges = []
  const count = u16(),
    links = u16(),
    total = i32()
  for (let i = 0; i < count; i++) {
    const key = u16(),
      x = i32() / 1000,
      z = i32() / 1000
    nodes[key] = makeNode(key, x, z, u16())
  }
  const values = new Float64Array(total),
    slopes = new Float32Array(total),
    meters = new Float64Array(total)
  let start = 0,
    offset = next + links * 6
  for (let id = 0; id < links; id++) {
    const code = u16(),
      key = code >> 2,
      type = code & 3
    const a = nodes[key],
      b = nodes[linkKey(key, type)]
    const span = makeSpan(a, b, type, id)
    const n = span.n,
      end = start + n
    let y = i32(),
      delta = 0
    let p = (span.values = values.subarray(start, end))
    const k = (span.slopes = slopes.subarray(start, end))
    const m = (span.meters = meters.subarray(start, end))
    p[0] = y / pitch
    for (let j = start + 1; j < end; j++) {
      let word = encoded[offset + j] | (encoded[offset + total + j] << 8)
      delta += (word >>> 1) ^ -(word & 1)
      y += delta
      p[j - start] = y / pitch
    }
    fit(span, p, k, m)
    edges.push(span)
    byCode[code] = span
    start = end
  }
  if (start !== total || offset + total * 2 !== encoded.length) throw Error('Route survey out of step')
  return { edges, nodes, byCode, values, slopes, meters }
}
