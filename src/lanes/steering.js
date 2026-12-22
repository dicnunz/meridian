// The rear wheels cut the inside of a bend while the front bumper
// sweeps the outside. Sample the surveyed line at a wheelbase either
// side of the rear axle to share that space. Inside a corner reduce
// the spread. The circular part already accounts for the rear track.
//
// Fit periodic cubic B-splines. Position, heading and road-wheel
// steer are continuous through the join with the straight. Integrate
// true rear-wheel distance again after fairing the line.
import { wrapDelta } from '../roads/frame.js'
const { sqrt, ceil, floor, min, max, abs } = Math
const step = 10
function speed(data, j, t) {
  const x = data[j + 3] + t * (2 * data[j + 5] + 3 * data[j + 7] * t),
    z = data[j + 4] + t * (2 * data[j + 6] + 3 * data[j + 8] * t)
  return sqrt(x * x + z * z)
}
function integral(data, j, u) {
  return (u / 6) * (data[j + 9] + 4 * speed(data, j, u * 0.5) + speed(data, j, u))
}
function station(data, h, v) {
  const q = v / h,
    k = floor(q),
    i = k * step
  return data[i] + integral(data, i, q - k)
}
function segment(data, j, v, i, n) {
  const b = v[i]
  const a = v[(i + n - 1) % n] - b,
    c = v[(i + 1) % n] - b,
    d = v[(i + 2) % n] - b
  data[j + 1] = b + (a + c) / 6
  data[j + 3] = (c - a) * 0.5
  data[j + 5] = (a + c) * 0.5
  data[j + 7] = (d - 3 * c - a) / 6
}
function blend(edge) {
  const h = max(0, min(1, (edge - 1.21) / 10.46))
  return h * h * (3 - 2 * h)
}
const cache = new Map()
function build(loop, sample) {
  const length = loop.guide
  const n = ceil(length / 1.151)
  const h = length / n
  const raw = new Float64Array(n),
    high = new Float64Array(n),
    x = new Float64Array(n),
    z = new Float64Array(n),
    weight = new Float64Array(n)
  const p = {}
  let j = 0
  for (let i = 0; i < n; i++) {
    const s = i * h
    if (s >= loop.legs[j].stop) j++
    const leg = loop.legs[j]
    sample(leg, s, p)
    const w = blend(min(leg.into - s, s - leg.from))
    const move = leg.main ? 0 : -0.113 * w
    raw[i] = (i ? raw[i - 1] + wrapDelta(p.x - raw[i - 1]) : p.x) - move * p.fz
    high[i] = p.z + move * p.fx
    weight[i] = w
  }
  for (let i = 0; i < n; i++) {
    const a = (i + n - 3) % n,
      b = (i + 3) % n
    const f = 0.316 * weight[i]
    x[i] = raw[i] + f * (raw[a] + raw[b] - 2 * raw[i])
    z[i] = high[i] + f * (high[a] + high[b] - 2 * high[i])
  }
  const data = new Float64Array((n + 1) * step)
  let d = 0
  for (let i = 0; i < n; i++) {
    const k = i * step
    data[k] = d
    segment(data, k, x, i, n)
    segment(data, k + 1, z, i, n)
    data[k + 9] = speed(data, k, 0)
    d += integral(data, k, 1)
  }
  data[n * step] = d
  if (!loop.run) {
    for (const q of loop.legs) {
      q.mark = station(data, h, q.from)
      q.turnAt = station(data, h, q.into)
      q.until = station(data, h, q.stop)
    }
    loop.run = d
  }
  // A single town keeps only nearby circuits resident.
  if (cache.size >= 112) cache.delete(cache.keys().next().value)
  cache.set(loop, data)
  return data
}
export function rails(loop, sample) {
  return cache.get(loop) || build(loop, sample)
}
export function rollAt(data, d, out) {
  let low = 0,
    hi = data.length / step - 1
  while (hi - low > 1) {
    const i = (low + hi) >> 1
    if (data[i * step] <= d) low = i
    else hi = i
  }
  const j = low * step,
    v = d - data[j]
  let t = max(0, min(1, v / (data[j + step] - data[j])))
  for (let i = 0; i < 2; i++) {
    const err = integral(data, j, t) - v
    if (abs(err) < 0.000000001) break
    t -= err / speed(data, j, t)
  }
  const a = data[j + 3],
    b = data[j + 4],
    c = data[j + 5],
    e = data[j + 6],
    f = data[j + 7],
    g = data[j + 8]
  out.x = data[j + 1] + t * (a + t * (c + t * f))
  out.z = data[j + 2] + t * (b + t * (e + t * g))
  const dx = a + t * (2 * c + t * 3 * f),
    dz = b + t * (2 * e + t * 3 * g)
  const r = dx * dx + dz * dz,
    scale = 1 / sqrt(r)
  out.fx = dx * scale
  out.fz = dz * scale
  out.curve = (out.fx * (2 * e + 6 * t * g) - out.fz * (2 * c + 6 * t * f)) / r
  return out
}
