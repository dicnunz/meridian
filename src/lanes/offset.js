// Both tyres and pedestrians cover a different distance on the inside
// of a bend. Store cumulative turning at the survey knots on first use.
// The integral of the curvature between knots is the change in heading.
import { wrapDelta } from '../roads/frame.js'
import { measure, roundTurn } from '../roads/movements.js'
import { alongArc, alongLane, cubic } from './axis.js'
const { min, max, abs, atan, sqrt, hypot, atan2 } = Math
const cache = new WeakMap()
function pathMetric(e) {
  let q = cache.get(e)
  if (!q) {
    const turns = new Float64Array(e.segments.length + 1),
      distance = new Float64Array(turns.length)
    for (const part of e.segments) {
      turns[part.k + 1] = turns[part.k] + atan(part.b) - atan(part.a)
      distance[part.k + 1] = distance[part.k] + integral(part, 1)
    }
    q = { turns, distance }
    cache.set(e, q)
  }
  return q
}
function slope(part, t) {
  return t * (3 * t - 2) * (part.a + part.b) + part.a * (1 - 2 * t)
}
// Preserve the signed kerb survey on disk. Use a higher-order distance
// integral for dynamics to avoid a small velocity change at each knot.
function speed(q, t) {
  const y = slope(q, t)
  return sqrt(1 + y * y)
}
function integral(q, t) {
  const u = t * 0.5
  return (
    q.h *
    u *
    (0.347854845137454 * (speed(q, u * 0.138863688405947) + speed(q, u * 1.861136311594053)) +
      0.652145154862546 * (speed(q, u * 0.660018956415144) + speed(q, u * 1.339981043584856)))
  )
}
export function offsetDistance(e, at, across) {
  const p = alongLane(e, at)
  const q = e.segments[p.slot]
  const { turns, distance } = pathMetric(e)
  return distance[q.k] + integral(q, p.u) - across * (turns[q.k] + atan(slope(q, p.u)) - atan(q.a))
}
export function trace(e, sign, start, end, width) {
  const across = width * sign
  const lo = offsetDistance(e, start, across),
    hi = offsetDistance(e, end, across)
  return { e, sign, start, end, across, lo, hi, length: (hi - lo) * sign, ...pathMetric(e) }
}
function find(path, d) {
  const a = path.e.segments
  let i = 0,
    j = a.length
  while (j - i > 1) {
    const k = (i + j) >> 1
    if (path.distance[k] - path.across * path.turns[k] > d) j = k
    else i = k
  }
  return a[i]
}
export function follow(path, d, out = {}) {
  const { sign, lo, across, turns, distance } = path
  const s = lo + sign * d
  const q = find(path, s),
    k = q.k
  const local = s - distance[k] + across * turns[k]
  const size = distance[k + 1] - distance[k] - across * (turns[k + 1] - turns[k])
  let t = min(1, max(0, local / size))
  const initial = atan(q.a)
  for (let j = 0; j < 3; j++) {
    const y = slope(q, t)
    const delta = integral(q, t) - across * (atan(y) - initial) - local
    if (abs(delta) < 0.00000001) break
    const r = 1 + y * y
    const accel = (q.a + q.b) * (6 * t - 2) - 2 * q.a
    t = min(1, max(0, t - delta / (q.h * sqrt(r) - (across * accel) / r)))
  }
  cubic(q, t, across, out)
  out.station = q.at + alongArc(q, t)
  out.fx = sign * out.dx
  out.fz = sign * out.dz
  out.curve = (sign * out.curve) / (1 - across * out.curve)
  out.turn = null
  return out
}
// Interpolate the actual two parallel curves at their cut marks.
// End handles are the circular-arc approximation measured along
// each separate tangent. This also accommodates an oblique parent.
export function connect(a, b) {
  const dx = wrapDelta(b.x - a.x),
    dz = b.z - a.z
  const cross = a.fx * b.fz - a.fz * b.fx
  const dot = a.fx * b.fx + a.fz * b.fz
  const length = hypot(dx, dz)
  const delta = atan2(cross, dot)
  let u = length,
    v = length
  if (abs(cross) > 0.11) {
    const f = (4 * Math.tan(delta * 0.25)) / Math.tan(delta * 0.5)
    u = min(length * 1.614, max(length * 0.372, (f * (dx * b.fz - dz * b.fx)) / cross))
    v = min(length * 1.614, max(length * 0.372, (f * (dz * a.fx - dx * a.fz)) / cross))
  }
  return measure({ x: a.x, z: a.z, dx, dz, ux: a.fx * u, uz: a.fz * u, vx: b.fx * v, vz: b.fz * v, delta })
}
export function cornerAt(bend, v, out = {}) {
  return roundTurn(bend, v, out)
}
