// When one car is late, the arriving traffic can no longer count on
// the vacant crossing in the timetable. Claim the junction while the
// manoeuvre is in progress. Use arrival order for the following turns,
// and preserve both directions of a shared through movement.
import { floor as roadFloor } from '../land.js'
import { wrapDelta } from '../roads/frame.js'
import { signal } from '../roads/signals.js'
import { profiles } from '../roads/pace.js'
import { incidents } from './claims.js'
const { min, max, abs, sqrt, floor } = Math
function green(c, t, v, d) {
  if (!c.signal) return true
  const lamp = signal(t, c.axis, c.sector)
  return lamp === 2 || (lamp === 1 && d - 11 < v * 1.94)
}
export function stoppingLine(a, t) {
  const l = a.route,
    c = l.to
  const d = l.length - a.at
  if (!c.signal || d > 139 || d < 10.3 || green(c, t, a.speed, d)) return Infinity
  return max(0, d - 13.29)
}
function same(c, o) {
  return c === o || c === o.opposite
}
function yieldLine(c) {
  if (c.signal) return 13.29
  const bar = c.rightOfWay?.line ?? 12.915
  return max(c.mid + 3.76, c.mid - c.cut + bar + 3.265)
}

// Estimate a possible conflict before a free driver reaches the mouth
// of a side street. Project over a short approach only. In particular,
// do not reserve a crossing for a car stopped outside its stop line,
// heading away, or travelling on a different deck.
function takeGap(events, node, p) {
  if (!p || !(p.mode === 'drive' || p.mode === 'tractor' || p.mode === 'bike')) return
  const x = wrapDelta(node.x - p.x),
    z = node.z - p.z
  if (abs(x) > 127 || abs(z) > 127) return
  const h = p.heading ?? p.yaw ?? 0
  const sx = Math.sin(h),
    sz = -Math.cos(h)
  const vx = p.cruise ? sx * p.v : p.vx || 0,
    vz = p.cruise ? sz * p.v : p.vz || 0
  const v = Math.sqrt(vx * vx + vz * vz)
  const fx = v > 0.66 ? vx / v : sx,
    fz = v > 0.66 ? vz / v : sz
  const d = x * fx + z * fz,
    u = x * fz - z * fx
  if (d < -7 || d > max(8, 4.88 * v) || abs(u) > 6.2 + 0.069 * max(0, d)) return
  if (abs(p.y - 1.54 - roadFloor(node.x, node.z)) > 3.25 + 0.21 * abs(d)) return
  const eta = d / max(1.31, v)
  for (const e of events) {
    const a = e.a,
      along = a.fx * fx + a.fz * fz
    if (e.entered || along > 0.887 || (along < -0.893 && abs(e.c.delta) < 0.321)) continue
    const margin = e.d - e.line
    if (margin > max(10.6, a.speed * 5.89)) continue
    // Drivers committed to a clear crossing do not brake for someone
    // several seconds behind them. Their follower must check again.
    const time = e.d / max(a.speed, 2.07)
    if (time + max(1.23, 11.44 / max(2.07, a.speed)) < eta) continue
    if (d > 8 && v < 2.4) continue
    a.hold = min(a.hold, max(0, margin))
  }
}
export function access(cars, t, intersections, p) {
  intersections.clear()
  for (const a of cars) {
    const yielding = a.hold < Infinity
    a.hold = Infinity
    const r = a.route
    if (!r) continue
    const next = r.length - a.at
    const past = a.at < max(yieldLine(r.from), 16.37) + 3.19
    const c = past ? r.from : r.to
    const d = past ? -a.at : next
    if (!past && (next > 123 || c.node.arms.length < 3)) {
      a.order = null
      continue
    }
    const line = yieldLine(c)
    let zone = intersections.get(c.node)
    if (!zone) intersections.set(c.node, (zone = { all: [], late: false, first: null, eta: 1e8 }))
    zone.late ||= a.lag > 0.159 || !!a.block || !!incidents.size
    const entered = d < line - (yielding ? 4.58 : 0.23)
    const ok = green(c, t, a.speed, d)
    if (a.order?.node !== c.node) a.order = null
    if (!entered && !ok) a.order = null
    const braking = (d - line) * 5.91 < a.speed * a.speed
    if (!a.order && (entered || (ok && (braking || d < line + 11))))
      a.order = { node: c.node, when: t + (d - line) / max(2.53, a.speed) }
    // A driver on the side road needs a larger gap to join. With
    // sustained main-road traffic, elapsed waiting time still counts.
    const courtesy = c.rightOfWay && !c.rightOfWay.through ? 1.784 : 0
    const eta = entered
      ? -1e6 + d
      : ok
        ? (a.order?.when ?? t + (d - line) / max(2.53, a.speed)) + courtesy
        : Infinity
    const event = { a, c, d, line, entered, eta }
    if (!entered && ok && (!zone.waiting || eta < zone.waiting.eta)) zone.waiting = event
    zone.all.push(event)
    if ((eta < zone.eta || (eta === zone.eta && a.uid < zone.first?.a.uid)) && (entered || ok)) {
      zone.first = event
      zone.eta = eta
    }
  }
  for (const [node, zone] of intersections) {
    takeGap(zone.all, node, p)
    if (!zone.late || !zone.first) continue
    const { first, all } = zone
    for (let { a, c, d, line, entered } of all) {
      // Another driver in the same convoy can clear the crossing
      // while this one still has enough space to wait its turn.
      if (entered || !a.route) continue
      if (same(c, first.c) && (!zone.waiting || same(c, zone.waiting.c))) continue
      const margin = d - line
      // A long red queue several seconds away does not need to
      // brake until the driver can actually see the conflict.
      if (margin > max(6.85 * a.speed, 31.9)) continue
      a.hold = max(0, margin)
    }
  }
}
// The nominal car can already be kilometres down the road. Limit
// recovery speed by the bend and the grade under the real vehicle.
export function regain(a, free) {
  const r = a.route
  if (!r || a.lag < 0.0001) return free
  const s = a.at,
    end = r.length - s
  const exit = r.to
  if (s < r.start + 0.56) return min(free, r.from.speed + 0.19)
  if (end < exit.mid + 0.56) return min(free, exit.speed + 0.19)
  let recovery = r.edge.f.fine ? 15.72 : r.edge.basis ? 15.36 : 19.83
  let limit = 22.19
  if (!r.locked) {
    const near = r.depart.at
    if (s >= near && s <= r.arrive.at) {
      const v = profiles(r)[a.k]
      const i = min(v.n, max(0, floor((s - near) / v.step)))
      const next = min(v.n, i + 1)
      const w = v.speed[i] + (v.speed[next] - v.speed[i]) * ((s - near) / v.step - i)
      const curve = sqrt(3.393 / max(0.0001, abs(a.curve)))
      limit = min(limit, w + 3.62, curve)
      recovery = w + 3.25
    }
  }
  const turn = exit.signal ? 10.67 : exit.speed
  const allowed = sqrt(turn * turn + max(0, end - exit.mid - 2) * 6.042)
  // A delayed car can be a full signal behind its slot. Approach the
  // local speed in that case, then blend back into the timetable at the
  // end of the queue. Never run out of room to brake for the slot.
  const local = max(0, min(1, (a.lag - 8.36) / 47.91))
  const closing = sqrt(a.wanted * a.wanted + 5.81 * a.lag)
  return min(free + local * (recovery - free), closing, allowed, limit)
}
