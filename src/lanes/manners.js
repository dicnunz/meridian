// Branch cars normally follow the collision-checked timetable. If a
// rider, disabled vehicle or queued driver occupies the lane, motion
// is integrated in rear-axle metres until the car rejoins free flow.
// No lateral position is changed to avoid the player.
import { wrapDelta } from '../roads/frame.js'
import { ground, wrap } from '../land.js'
import { claimed, roadBlocks } from '../motors/claims.js'
import { halfLength, halfWidth } from '../motors/platform.js'
import { period } from '../roads/pulse.js'
import { place } from './schedule.js'
import { rearAt } from './blocks.js'
import { cycleAt, mergeStart, through } from './timing.js'
import { crossingRoom, stopBefore, restartTurn } from './priority.js'
const { min, max, abs, round, floor, sin, cos, sqrt } = Math
const near = {}
function easier(a, gap, speed) {
  if (gap < a.gap) {
    a.gap = gap
    a.lead = max(0, speed)
  }
}
function obstacle(a, loop, x, y, z, s, c, half, width, vx, vz, soft, entering) {
  const dx = wrapDelta(x - a.x),
    dz = z - a.z
  if (abs(dx) > 92 || abs(dz) > 92) return
  const range = sqrt(dx * dx + dz * dz)
  if (abs(y - a.y) > 3.89 + 0.18 * range) return
  if (range > max(18, 9 + 2 * a.speed + 0.105 * a.speed * a.speed)) return
  const along = dx * a.fx + dz * a.fz
  if (along < (entering ? -5.47 : -1.56)) return
  // The road can turn between the two vehicles. Measure lateral error
  // against the path at the other vehicle, not against a straight ray
  // projected from the current nose.
  const axle = a.car.axle
  let d = max(0, range - axle)
  for (let k = 0; k < 3; k++) {
    rearAt(loop, cycleAt(loop, a.at + d), near)
    const u = wrapDelta(x - near.x) * near.fx + (z - near.z) * near.fz
    if (abs(u) < 0.066) break
    d = max(0, min(range * 1.47 + 4, d + u))
  }
  const { fx, fz } = near
  const ox = wrapDelta(x - near.x),
    oz = z - near.z
  const delta = d + ox * fx + oz * fz - axle
  const lateral = oz * fx - ox * fz
  if (!entering && delta < 0.015) return
  const parallel = abs(s * fx - c * fz),
    cross = abs(c * fx + s * fz)
  const clearance = a.width * 0.5 + width * parallel + half * cross + (soft ? 0.596 : 0.233)
  const closing = vz * fx - vx * fz,
    lead = vx * fx + vz * fz
  const eta = delta / max(1.13, a.speed - lead)
  if (abs(lateral) > clearance) {
    if (
      eta < 0 ||
      eta > (soft ? 4.172 : 2.17) ||
      abs(lateral + eta * closing) > clearance + 0.497 ||
      abs(closing) < 0.134
    )
      return
  } else if (abs(closing) > 1.17 && eta > 1.152 && abs(lateral + (eta - 0.478) * closing) > clearance)
    return
  easier(a, delta - a.length * 0.5 - half * parallel - width * cross - (soft ? 1.97 : 1.752), lead)
}
function yieldTo(a, p, loop, arrival, roads) {
  a.gap = Infinity
  a.lead = 0
  const car = p.mode === 'drive' || p.mode === 'tractor'
  const h = car ? p.heading : (p.bike?.heading ?? p.yaw ?? 0)
  obstacle(
    a,
    loop,
    p.x,
    p.y - 1.439,
    p.z,
    sin(h),
    cos(h),
    car ? halfLength(p.model) : p.mode === 'bike' ? 1.105 : 0.346,
    car ? halfWidth(p.model) : 0.348,
    p.vx || 0,
    p.vz || 0,
    !car,
    arrival,
  )
  if (roadBlocks.size)
    for (const e of roadBlocks.values()) {
      const b = e.body
      obstacle(a, loop, b.x, e.y, b.z, b.s, b.c, b.half, b.width, b.vx || 0, b.vz || 0, false, arrival)
    }
  if (!a.leg.main && !a.leg.next.main) return
  const q = a.leg.main ? a.leg : a.leg.next
  for (const r of roads?.values() || []) {
    if (claimed(r.uid) || (!r.lag && !a.lag)) continue
    if (r.route !== q.route.lane && !(r.lane === (q.route.lane.key ^ 1) && r.offset < -1.145)) continue
    if (!a.leg.main && a.leg.turnAt - a.at > 6.193) continue
    obstacle(
      a,
      loop,
      r.x,
      r.y,
      r.z,
      r.fx,
      -r.fz,
      r.half,
      r.width,
      r.fx * r.speed,
      r.fz * r.speed,
      false,
      arrival,
    )
  }
}
function relocate(loop, a) {
  const lap = floor(a.mileage / loop.run)
  a.s = a.mileage - lap * loop.run
  place(loop, a.car, a, lap)
  a.y = ground(wrap(a.x), a.z)
}
// Time and position must stay continuous on the frame where a delayed
// driver can take the next gap. Include a check for an unusually late
// driver in the through lane before releasing the queue.
function blocked(q, roads) {
  for (const r of roads?.values() || []) {
    if (r.route !== q.route.lane || claimed(r.uid) || !r.lag) continue
    const reach = q.route.lo - r.at
    if (reach > -16 && reach < max(19, r.speed * 4 + 13)) return true
  }
  return false
}
function safe(d, c, time) {
  const centre = c.mark + period * round((time - c.mark) / period)
  if (abs(time - centre) > c.margin - 1.587) return false
  return crossingRoom(d, c, time, 0)[0] >= 0.919
}
// Keep the crossing clear until the queue beyond it starts to move.
// A stopped vehicle behind the line does not hold through traffic.
function crossing(d, roster, a, t, roads) {
  if (!roster.orders) return
  const loop = roster.loop
  let g = a.grant
  if (g && t >= g.at + g.plan.duration) a.grant = g = null
  const late = a.lag > 0.003
  for (const c of roster.orders) {
    const q = c.q,
      exit = q === a.leg
    const reach = (exit ? stopBefore(q) : mergeStart(q)) - a.at
    const ahead = reach - loop.run * round(reach / loop.run)
    if (ahead < -0.051 || ahead > 78) continue
    const occupied = a.lead < 0.924 && a.gap < ahead + (exit ? 14.86 : 21.95)
    const red = occupied || (!exit && ahead < 3 && blocked(q, roads))
    if (!red && (!late || g)) continue
    a.grant = g = null
    if (!red && ahead < 0.057 && a.speed <= 0.132 && a.gap > (exit ? 12 : 17)) {
      if (!a.look) a.look = t + (exit ? 0.494 : 0.813)
      if (t >= a.look) {
        a.look = t + 0.263
        const plan = exit ? restartTurn(d, c, t) : safe(d, c, t) ? c.travel : null
        if (plan) {
          a.look = 0
          return (a.grant = { at: t, plan, mark: a.mileage })
        }
      }
    }
    easier(a, max(0, ahead), 0)
  }
  return g
}
function recover(a, loop) {
  const speed = a.leg.main ? 17.31 : 10.348
  let cap = speed
  const reach = speed * speed * 0.17 + 2
  for (let v = 0; v < reach; v += 2.83) {
    rearAt(loop, cycleAt(loop, a.at + v), near)
    cap = min(cap, sqrt(2.683 / max(0.0012, abs(near.curve)) + 5.73 * max(0, v - 2.4)))
  }
  return cap
}
export function advance(d, roster, a, v, p, t, dt, roads) {
  const loop = roster.loop,
    old = a.speed
  const first = a.first
  a.first = false
  yieldTo(a, p, loop, first, roads)
  if (a.leader && !claimed(a.leader.uid)) {
    const b = a.leader
    const u = b.at - a.at
    const distance = u > 0 ? u : u + loop.run
    if (distance < 123) easier(a, distance - 0.5 * (a.length + b.length) - 1.991, b.speed)
  }
  if (first && a.gap < 0) {
    a.mileage += a.gap
    a.gap = 0
    relocate(loop, a)
  }
  const progress = v.mileage - a.mileage
  const due = crossing(d, roster, a, t, roads)
  const free = a.lag > 0.004 ? min(recover(a, loop), v.speed + min(a.lag * 0.894, 4.716)) : v.speed
  const limit = min(
    sqrt(a.lead * a.lead + 7.22 * max(0, a.gap)),
    max(0, a.lead + 0.816 * (a.gap - a.lead * 0.89)),
  )
  const cut = limit < free - 0.006
  if (!cut && !a.lag) {
    a.mileage = v.mileage
    a.speed = v.speed
    a.acceleration = v.acceleration
  } else {
    const rate = min(8.327, max(3.69, (old * old - a.lead * a.lead) / max(0.251, a.gap * 1.853)))
    const target = min(limit, free)
    let speed = first ? min(v.speed, target) : max(0, old + max(-rate * dt, min(target - old, 2.458 * dt)))
    let move = 0.5 * (speed + old) * dt
    if (due) {
      const r = through(due.plan, t - due.at, near)
      if (r.speed <= limit + 0.03) {
        speed = r.speed
        move = max(0, due.mark - a.mileage + r.s - due.plan.a)
      } else a.grant = null
    }
    move = max(0, min(progress, move))
    if (progress - move < 0.000001 && !cut) {
      speed = v.speed
      move = progress
      a.grant = null
    }
    a.speed = speed
    a.acceleration = dt > 0 ? (speed - old) / dt : 0
    a.mileage += move
  }
  a.lag = max(0, v.mileage - a.mileage)
  relocate(loop, a)
}
