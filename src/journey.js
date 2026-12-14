// Follow a complete driving itinerary with lane changes at junctions.
// All path coordinates are ground metres. The curved road's local grid is
// rectified for a turn, then the lane offset and travel distance are mapped
// back through the same winding profile as the road builder.
import { X, Z, shift, clamp, wrap, urban, mod } from './land.js'
import { startAt } from './traffic.js'
import { followRoad } from './driver.js'
import { tangent, roadPoint, roadAngle, gapToEnd } from './network.js'

const radius = 10.67
const half = Math.PI * 0.5
export function corner(first, next) {
  const i = first.along ? first.index : next.index
  const j = first.along ? next.index : first.index
  const x = i * X,
    z = j * Z
  const ax = first.along ? 0 : first.dir,
    az = first.along ? first.dir : 0
  const bx = next.along ? 0 : next.dir,
    bz = next.along ? next.dir : 0
  const inside = radius - first.turn * 2.12
  const entry = radius - ax * (shift(z + ax * 2.12) - shift(z))
  const town = urban(i, j)
  return { x, z, ax, az, bx, bz, entry, inside, town, offset: town ? startAt(i, j) : 0 }
}
export function arcAt(c, theta) {
  const { x, z, ax, az, bx, bz, inside } = c
  const s = Math.sin(theta),
    d = Math.cos(theta)
  const u = (bx - ax) * radius + inside * (ax * s - bx * d)
  const v = (bz - az) * radius + inside * (az * s - bz * d)
  const dz = az * d + bz * s,
    dx = ax * d + bx * s + tangent(z + v) * dz
  return {
    x: wrap(x + shift(z + v) + u),
    z: z + v,
    heading: Math.atan2(dx, -dz),
    metres: inside * Math.hypot(dx, dz),
  }
}
function join(p, schedule, index) {
  const { legs } = schedule
  const leg = legs[index],
    next = legs[index + 1]
  const guide = {
    schedule,
    index,
    leg,
    theta: 0,
    gap: leg.length,
    turning: false,
    parked: false,
    to: leg.length,
    corner: next ? corner(leg, next) : null,
    remaining: schedule.total - leg.start,
    committed: false,
  }
  p.cruise = { dir: leg.dir, along: leg.along, index: leg.index, guide }
}
export function startDrive(p, schedule) {
  join(p, schedule, 0)
  const first = schedule.legs[0]
  Object.assign(p, schedule.origin)
  p.v = 0
  p.yaw = p.heading = roadAngle(first, first.from)
}
function approach(p, c, g) {
  const { leg, corner: k } = g
  g.to = gapToEnd(leg, p, false)
  g.gap = gapToEnd(leg, p)
  g.remaining = g.schedule.total - leg.start - leg.length + Math.max(0, g.gap)
  if (g.to > 370) return
  // Leave clear space at the crossing when the final address lies on a
  // corner. Preserve traffic spacing even while the car is stationary.
  if (!k) {
    if (g.to < 0.21 && p.v === 0) g.parked = true
    c.intent = { cap: g.to < 0.19 ? 0 : Infinity, distance: Math.max(0, g.to) }
    return
  }
  const phase = mod(p.now - 24 * Number(leg.along) - k.offset, 48)
  const line = 14.21
  // The last oncoming queue clears before this window. The gap is long
  // enough for the turn at low speed, before the crossing lane is released.
  const available = k.town
    ? phase > 13.23 && phase < 15.79
    : (phase > 15.06 && phase < 18.58) || (phase > 40.96 && phase < 43.68)
  if (!g.committed && g.to < line + 0.72 && p.v < 1.38 && available) {
    g.committed = true
    c.update = 0
    c.yieldUntil = 0
    c.stopping = false
    c.clearUntil = p.now + 8
  }
  const distance = g.committed ? Infinity : Math.max(0, g.to - line)
  c.intent = {
    cap: g.committed ? 4.34 : Infinity,
    distance,
    green: g.committed,
    holding: !g.committed && distance < 0.88,
  }
}
function setTurn(p, g, already) {
  const arc = g.corner
  const theta = g.theta
  const metres = arcAt(arc, theta).metres
  const d = already / arcAt(arc, Math.min(half, theta + (0.5 * already) / metres)).metres
  const now = (g.theta = Math.min(half, theta + d))
  const point = arcAt(arc, now)
  g.gap = g.to = Math.max(0, (half - now) * arc.inside)
  g.remaining = g.schedule.total - g.leg.start - g.leg.length + g.gap - radius
  if (now >= half) {
    join(p, g.schedule, g.index + 1)
    // Keep the new leg from snapping back to the centre of the junction.
    const q = p.cruise.guide
    // Travel the fractional step beyond the tangent. Clamping it to the
    // arc endpoint creates a one-frame hesitation after every bend.
    const left = Math.max(0, theta + d - half) * point.metres
    const u = q.leg.along ? point.z : point.x
    const after = u + (q.leg.dir * left) / Math.hypot(1, q.leg.along ? tangent(u) : 0)
    Object.assign(point, roadPoint(q.leg, after), { heading: roadAngle(q.leg, after) })
    q.to = gapToEnd(q.leg, point, false)
    q.gap = gapToEnd(q.leg, point)
    q.remaining -= q.leg.length - q.gap
  }
  return point
}
export function driveTrip(p, boost, dt) {
  const c = p.cruise,
    g = c.guide
  if (g.turning) {
    const speed = g.leg.turn > 0 ? 4.15 : 5.2
    p.v = clamp(speed, p.v - 2.5 * dt, p.v + 2.15 * dt)
    c.wait = false
    return setTurn(p, g, dt * p.v)
  }
  approach(p, c, g)
  followRoad(p, boost, dt)
  const { leg, corner: k } = g
  const u = leg.along ? p.z : p.x
  const slope = leg.along ? tangent(u) : 0
  const step = (p.v * dt) / Math.hypot(1, slope)
  if (k && g.committed && g.to - step <= k.entry) {
    g.turning = true
    const spent = Math.max(0, g.to - k.entry)
    return setTurn(p, g, Math.max(0, (step - spent) * Math.hypot(1, slope)))
  }
  if (g.parked) p.v = 0
  const after = u + leg.dir * (g.parked ? 0 : step)
  return { ...roadPoint(leg, after), heading: roadAngle(leg, after) }
}
