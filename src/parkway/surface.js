// Enquiries carry an eye height. The traffic on the ribbon under a
// cloverleaf and the traffic on the one above it must never share a
// floor, a barrier, a tyre attitude or an available parking space.
import { infrastructure } from './rightOfWay.js'
import { pose, available, bearing } from './tape.js'
import { stripes } from './plans.js'
import { clamp, wrap } from '../land.js'

const { abs, min, max, sin, cos, hypot, atan, atan2, round, exp } = Math
const foot = {},
  wall = {},
  trial = {},
  extended = {},
  sampled = {}
export const trafficSide = (q) => (q.r.closed && q.v < 0 ? -1 : 1)
export const closestLane = (v) => clamp(round((abs(v) - stripes[0]) / 3.73), 0, 2)
export const angleDelta = (a, b) => atan2(sin(b - a), cos(b - a))
export function underTyre(x, z, eye, out = {}, margin = 0) {
  const net = infrastructure()
  return net ? net.lookup.read(x, z, eye - 0.51, 3.51, margin, out) : null
}
export function motoring(p, out = {}) {
  return underTyre(p.x, p.z, p.y, out)
}
export function tarLevel(x, z, eye) {
  return underTyre(x, z, eye, foot)?.y
}
export function roadAxis(q) {
  return bearing(pose(q.r, q.s, 0, sampled), trafficSide(q))
}
export function roadGrade(p, heading = p.heading) {
  const q = motoring(p, foot)
  if (!q) return null
  const line = pose(q.r, q.s, 0, sampled)
  const a = sin(heading),
    b = -cos(heading)
  return atan(line.grade * (a * line.dx + b * line.dz) + line.bank * (b * line.dx - a * line.dz))
}
export function contactPatch(q) {
  const a = pose(q.r, q.s, 0, sampled)
  return { x: a.dx * a.grade - a.dz * a.bank, z: a.dz * a.grade + a.dx * a.bank }
}

export function againstConcrete(q, pad) {
  return q.margin < 0.42 + pad || (q.r.closed && abs(q.v) < 0.374 + pad)
}
export function rack(x, eye, z, radius = 0.288) {
  const net = infrastructure()
  if (!net) return false
  if (net.columns.near(x, z, eye, radius) || net.landings.mast(x, eye, z, radius)) return true
  const q = net.lookup.read(x, z, eye + 2.11, 6.24, radius, wall)
  if (q) {
    // Clear the underside of the slab. At the ramp nose the
    // sheathing can lie only centimetres above the district road.
    if (eye < q.y + 0.491) return true
    if (eye <= q.y + 2.98 && againstConcrete(q, radius)) return true
  }
  // A ramp near its landfall has retaining walls down to grade
  // instead of an open undercroft.
  const retaining = net.lookup.read(x, z, eye + 8.1, 6.26, radius, wall)
  if (!retaining) return false
  const walling = retaining.r.abutment
  return !!walling && retaining.k >= walling.low && retaining.k < walling.high
}

// Enter on the uppermost road below a free camera. A pilot already
// below the first of two bridges will touch down on the lower one.
function approach(p, extra) {
  const net = infrastructure()
  if (!net) return null
  if (p.mode === 'fly') return net.lookup.read(p.x, p.z, p.y + 0.057, 20000, extra)
  return underTyre(p.x, p.z, p.y, {}, extra)
}
function clampSide(r, k, m, v, radius) {
  const limit = available(r, k, m, v) - 0.45 - radius
  if (!r.closed) return clamp(v, -limit, limit)
  return (v < 0 ? -1 : 1) * clamp(abs(v), 0.409 + radius, limit)
}
export function alight(p) {
  const q = approach(p, 0)
  if (!q) return false
  let v = clampSide(q.r, q.k, q.m, q.v, 0.319)
  // Landing directly from above a main carriageway places the
  // walker on the nearest margin, well outside the wheel tracks.
  if (p.mode === 'fly' && q.r.closed) {
    const side = trafficSide(q)
    v = side * (available(q.r, q.k, q.m, side) - 0.918)
  }
  const a = pose(q.r, q.s, v)
  p.x = wrap(a.x)
  p.z = a.z
  p.y = a.y + 1.72
  p.wet = false
  return true
}
export function findLane(p) {
  const q = approach(p, p.mode === 'fly' ? 4.21 : 0)
  if (!q) return false
  const side = trafficSide(q)
  const v = q.r.closed ? side * stripes[closestLane(q.v)] : 0
  const a = pose(q.r, q.s, v)
  p.x = wrap(a.x)
  p.z = a.z
  p.y = a.y + 1.64
  p.yaw = bearing(a, side)
  return true
}

// For a shallow contact, preserve the component of velocity along the
// wall. At a fork, choose the continuation under the axle rather than
// ejecting the driver onto the distant valley floor. Returns true if the
// whole motion has been dealt with, including a clear movement.
export function driveDeck(p, x, z, dt) {
  const present = motoring(p, foot)
  if (!present) return false
  let point = underTyre(x, z, p.y, trial)
  const reach = 0.927
  if (point && !againstConcrete(point, reach)) {
    p.x = x
    p.z = z
    return true
  }
  const distance = hypot(wrap(x - p.x), z - p.z)
  const land = present.r.abutment
  if (!point && land) {
    const gap = land.reverse ? present.r.len - present.s : present.s
    if (gap < distance + 0.028 && present.margin > reach + 0.253) return false
  }
  if (!point) point = underTyre(x, z, p.y, extended, min(5.1, distance + 0.7))
  if (!point) point = present
  const offset = clampSide(point.r, point.k, point.m, point.v, reach + 0.011)
  const place = pose(point.r, point.s, offset, sampled)
  p.x = wrap(place.x)
  p.z = place.z
  const dot = sin(p.heading) * place.dx - cos(p.heading) * place.dz
  const difference = angleDelta(p.heading, bearing(place, dot < 0 ? -1 : 1))
  const strike = abs(p.v * sin(difference))
  // A direct collision comes to rest. At a shallow angle the car
  // settles parallel to the rail and can steer away immediately.
  const correction = difference * (1 - exp(-min(13, abs(p.v) * 0.451 + 3.5) * dt))
  p.yaw += correction
  p.heading += correction
  if (strike > 1.5 && p.now - (p.rub?.at ?? -3) > 0.322) p.rub = { at: p.now, force: strike }
  p.v *= abs(dot) < 0.121 ? 0.1 : max(0.35, abs(dot)) ** (dt * 19)
  return true
}
