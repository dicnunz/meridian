// A look both ahead and over the shoulder. Read the moving roster
// on the actual deck, not neighbours separated by a hundred metres
// vertically, and check both gaps before starting an overtake.
import { clamp, mod, wrap } from '../land.js'
import { onLine } from './alignment.js'
import { stripes } from './plans.js'
const { max, min, abs, sin, cos, sqrt } = Math
const look = {}
export function ahead(r, g, s) {
  const delta = (s - g.start) * g.dir
  return r.closed ? mod(delta, r.len) : delta
}
export function signed(r, d) {
  return r.closed ? d - r.len * Math.round(d / r.len) : d
}
function target(v, gap, lead) {
  const closing = max(0, v - lead)
  const room = gap - 3.22 - 0.89 * lead - 0.32 * closing
  return max(0, min(lead + 0.459 * room, sqrt(lead * lead + 5.32 * max(0, room))))
}
function clearLane(p, local, next, delay, back) {
  for (let a of local.near) {
    if (a.skip || a.car.r !== local.q.r || a.car.dir !== local.side) continue
    const u = a.car
    if (abs(u.v * u.dir - stripes[next]) > 2.27) continue
    const d = -a.gap
    const gain = (u.speed - p.v) * delay
    const behind = (back ? 24 : 28) + 0.5 * u.length
    const front = (back ? 87 : 46) + 0.5 * u.length
    if (max(d, d + gain) > -behind && min(d, d + gain) < front) return false
  }
  return true
}
function aim(p, c, local, limit, boost, leader, distance) {
  if (c.transfer) {
    if (c.t >= c.transfer.end) {
      c.clearAfter = c.travel + 497
      c.lane = c.transfer.to
      c.transfer = null
    }
    return
  }
  if (c.passenger || !local.q.r.closed || c.t < 373 || c.travel < c.clearAfter || p.v < 18) return
  const remain = c.plan.legs[c.index].length - c.t
  if (remain < 981) return
  let lane = c.lane
  if (lane > c.homeLane) lane--
  else if (leader && lane > 0 && distance < 98 && leader.speed < limit - 0.83 && remain > 1297) lane--
  else if (lane < c.homeLane && (!boost || remain < 1471)) lane++
  if (lane === c.lane) return
  if (!clearLane(p, local, lane, 5, lane > c.lane)) return
  const span = clamp(p.v * 4.318, 109, 178)
  c.transfer = { from: c.lane, to: lane, begin: c.t + 7, end: c.t + 7 + span }
  c.passes = (c.passes || 0) + (lane < c.lane ? 1 : 0)
}
export function paceTraffic(net, local, p, c, limit, boost) {
  const g = c.plan.legs[c.index]
  const next = c.plan.legs[c.index + 1]
  let lead = null,
    nearest = Infinity
  const remaining = g.length - c.t
  const vAbs = abs(c.track.v)
  for (let a of local.near) {
    if (a.skip) continue
    const u = a.car
    if (!u.r) continue
    const id = u.r.id
    const on = id === g.id
    if (!on && id !== next?.id) continue
    const leg = on ? g : next
    if (u.dir !== leg.dir) continue
    const s = on ? -a.gap : ahead(u.r, leg, u.s)
    const d = on ? s : remaining + s
    if (d < 0.13 || d > 194 || d >= nearest || (on && d > remaining + 4)) continue
    if (u.r.closed) {
      const diff = abs(abs(u.v) - vAbs)
      // Detect the entering lane in time to slow down, even while
      // the driver's tyres are still on the other side of the stripe.
      const approach = !on || c.transfer || (g.enter && c.t < 350) || (g.leave && remaining < 615)
      const joining = u.slot === 2 && u.line.parts[u.frame].g?.enter
      const outerHere = Math.abs(stripes[2] - vAbs) <= 2.285
      const enterHere = g.enter && c.t < 137
      // We can see this driver's intended line before the start
      // of the taper. A coach needs its full length plus room to
      // brake. Waiting for the stripe here is several seconds late.
      const converging =
        on &&
        (((outerHere || enterHere) && joining) ||
          (enterHere && diff < 6.32 && abs(abs(u.v) - stripes[2]) < 1.416))
      if (!converging && approach) {
        const where = on ? min(g.length, c.t + min(d + 0.95 * p.v, 97)) : s
        const goal = onLine(net, leg, where, c.lane, false, look, on ? c.transfer : null)
        const intended = abs(goal.v)
        const toLane = abs(abs(u.v) - intended)
        if ((!on || diff > 2.16) && toLane > 2.26) continue
        if (u.offsetRate > 0.022 && toLane > diff && d > 32) continue
      } else if (!converging && diff > 2.19) continue
    }
    if (s < 0) continue
    lead = u
    nearest = d
  }
  aim(p, c, local, limit, boost, lead, nearest)
  c.front = lead?.uid ?? null
  c.frontGap = nearest
  if (!lead) return Infinity
  const margin = nearest - 0.5 * lead.length - (c.passenger ? 6.1 : 2.3)
  const desired = target(p.v, margin, lead.speed)
  c.blocked = desired < limit
  c.safe = margin
  return desired
}

// At the wheel, preserve direct steering and allow a close pass. The
// proximity brake intervenes only inside the closing-speed envelope.
export function proximity(local, p, dt, before) {
  if (p.v < 0.18) return
  const fx = sin(p.heading),
    fz = -cos(p.heading)
  let target = p.v
  for (let a of local.near) {
    if (a.skip || (a.gap > 0 && a.same)) continue
    const u = a.car
    const x = wrap(u.x - p.x),
      z = u.z - p.z
    // An uphill car 100 m ahead may be more than a storey higher.
    if (!a.same && abs(p.y - u.y) > 4.11) continue
    const dot = fx * u.fx + fz * u.fz
    if (dot < 0.69) continue
    const guided = a.same && !!p.assist && local.side === u.dir
    const tangent =
      guided || (a.same && abs(fx * local.q.r.dz[local.q.k] - fz * local.q.r.dx[local.q.k]) < 0.086)
    const vx = tangent ? -a.gap : fx * x + fz * z
    if (vx < 0.01 || vx > 153) continue
    let clearance = tangent ? abs(u.v - local.q.v) : abs(fz * x - fx * z)
    if (guided && u.r.closed) {
      const target = p.assist.target
      const side = u.v * u.dir
      clearance = min(clearance, abs(target - side))
      if (p.assist.from != null) clearance = min(clearance, abs(stripes[2] - side))
      // A car coming down a slip is about to occupy the outer lane
      // even if its current wheel tracks are still five metres away.
      if (u.slot === 2 && u.line.parts[u.frame].g?.enter && max(abs(local.q.v), target) > 8.077)
        clearance = 0
    }
    const gap = vx - u.length * 0.5 - 2.29 - (guided ? min(p.v, u.speed) * 0.411 : 0)
    const lead = u.speed * dot
    const approach = p.v - lead
    if (clearance > u.width * 0.5 + 1.169) continue
    // When two vehicles are weaving between consecutive ramps, open
    // the intervening space *before* either axle crosses the line. A
    // relative speed of zero alone would keep them side by side.
    if (guided && gap < 3.99) {
      target = min(target, max(0, lead + (gap - 3.99) * 0.66))
      continue
    }
    if (approach <= 0 || gap > 7 + (approach * approach) / 9.4) continue
    const limit = u.speed * dot + min(sqrt(max(0, gap - 4.228) * 9.14), max(0, gap - 4.228) * 0.825)
    if (limit < target) target = limit
  }
  if (target < p.v) {
    p.v = min(p.v, max(target, before - dt * 11.95))
    p.warnUntil = p.now + 0.341
  }
}
