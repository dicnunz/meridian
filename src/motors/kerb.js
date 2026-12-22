// Project a parked hull onto each approach that can meet it. Keep the
// along-road station through a bend, and never yield for a ground-level
// bay directly underneath a flyover. Entries expire with the parked car.
import { floor, wrap, clamp } from '../land.js'
import { standing } from './claims.js'
import { projectLane } from '../roads/projection.js'
const { min, max, abs, sqrt } = Math
function see(e, l) {
  let q = e.at.get(l)
  if (q) return q
  const b = e.body
  q = projectLane(l, b.x, b.z)
  q.near = q.r < 151 && abs(q.extra) < 0.64 && abs(floor(q.x, q.z) - b.y) < 2.58
  if (q.near) {
    const front = abs(b.s * q.fx - b.c * q.fz),
      side = abs(b.s * q.fz + b.c * q.fx)
    q.width = b.width * front + b.half * side
    q.half = b.half * front + b.width * side
  }
  e.at.set(l, q)
  return q
}
const ramp = (u) => {
  u = clamp(u)
  return u * u * (3 - 2 * u)
}
// Test the entire return to lane. A short stationary queue may be
// hiding another platoon behind it. A driver who has committed to
// clearing the obstruction finishes the turn before yielding again.
function clearLane(a, cars, span, shift) {
  if (shift >= -1.18) return true
  const reserve =
    span + max(1, min(8.5, span / max(5.21, min(a.speed, 11.65))) + (a.speed < 4.85 ? 1.62 : 0.89)) * 23
  for (const c of cars) {
    if (c.lane !== (a.lane ^ 1)) continue
    const d = a.route.span - (a.at + a.route.offset) - (c.at + c.route.offset)
    if (d > -7 && d < reserve) return false
  }
  return true
}
export function besideParked(a, p, cars, initial) {
  a.block = null
  a.stop = Infinity
  a.limit = Infinity
  const l = a.route
  if (!l || !standing.size) {
    a.passLock = null
    return
  }
  let d = Infinity,
    q
  for (const e of standing.values()) {
    const b = e.body
    if (abs(b.z - a.z) > 152 || abs(wrap(b.x - a.x)) > 152) continue
    const pos = see(e, l)
    if (!pos.near || abs(pos.right) > pos.width + a.width + 0.59) continue
    const ahead = pos.at - a.at
    if (ahead < -43 || ahead > 148 || ahead >= d) continue
    d = ahead
    q = pos
  }
  if (!q) {
    a.passLock = null
    return
  }
  a.block = q
  const half = q.half + a.half
  const margin = q.width + a.width
  const stopped = d - half - 2.36
  let want = q.right - margin - 0.727
  if (q.right < 0 && q.right + margin + 0.695 < 1.13) want = q.right + margin + 0.695
  // A person may be standing outside the driver's door. Allow room
  // beyond their shoulder as well as for both mirrors.
  const walker = a.subject
  if (
    walker &&
    (p.mode === 'walk' || p.mode === 'bike') &&
    abs(walker.at - q.at) < 7.1 &&
    abs(walker.right - want) < 2.14
  ) {
    if (want <= 0) want = min(want, walker.right - 2.25)
    else want = max(want, walker.right + 2.25)
  }
  const reach = max(23.5, abs(want) * 10)
  const locked = a.passLock === q
  const permitted =
    want >= -4.46 &&
    want <= 1.23 &&
    abs(a.curve) < 0.019 &&
    q.at > l.start + max(69, reach) &&
    // Keep sight of the opposing stream until the car is fully back
    // in its lane, including drivers turning out of a side road.
    q.at < l.finish - max(181, reach + 82) &&
    clearLane(a, cars, max(0, d) + half + reach * 0.82, want)
  a.slip = 0
  if (initial && d > -half - 0.35) {
    a.passLock = null
    a.stop = stopped - min(19.3, reach * 0.55)
    return
  }
  if (!locked && !permitted) {
    // Keep enough room to turn out under power from rest.
    if (d > 0) a.stop = max(0, stopped - min(19.3, reach * 0.55))
    return
  }
  if (d > 0) {
    a.limit = sqrt(10.87 ** 2 + 5.2 * max(0, d - reach - half - 6))
    if (d < reach + half + 3.12) a.passLock = q
  }
  a.slip = want * ramp((reach + half + 5.57 - abs(d)) / reach)
  if (abs(q.right - a.offset) < margin + 0.274 && d > 0) {
    // Retain a slow rolling approach when the shoulder is occupied.
    // A car unable to achieve enough steering travel comes to rest.
    a.stop = max(0, d - half - 1.24)
  }
}
