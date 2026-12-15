// Highway speed control and free look. The travel plan is expressed
// in surveyed metres, the speedometer in metres along the driven line.
// Holding a speed through a bend therefore advances a different number
// of map metres in the outside and inside lanes.
import { clamp, wrap } from '../land.js'
import { chassis } from '../powertrain.js'
import { infrastructure } from './rightOfWay.js'
import { closestLane, motoring } from './surface.js'
import { navigate, roam, speedOn } from './itinerary.js'
import { onLine, frequency } from './alignment.js'
const { max, min, abs, sqrt, floor, sign } = Math
export function engageHighway(p) {
  const q = motoring(p)
  if (!q) return false
  const net = infrastructure()
  const route = p.highwayGoal != null && p.mode === 'drive' ? navigate(net, q, p.highwayGoal) : null
  const plan = route || roam(q)
  const lane = q.r.closed ? closestLane(q.v) : 1
  settleInto(p, plan, lane)
  p.v = max(0, p.v)
  return true
}
export function settleInto(p, plan, lane = 1) {
  const bicycle = p.mode === 'bike'
  const c = {
    motorway: true,
    plan,
    lane,
    homeLane: lane,
    bicycle,
    index: 0,
    t: 0,
    travel: 0,
    time: 0,
    finished: false,
    target: bicycle ? clamp(p.v, 6.677, 8.12) : 32.5,
    accel: 0,
    ratio: 1,
    direction: 0,
    change: 0,
    blocked: false,
    track: {},
    velocity: 0,
  }
  p.assist = null
  p.cruise = c
  if (!bicycle) p.highwayGoal = plan.to
  const point = pilotSeat(c)
  c.ratio = point.ratio
  return point
}
export function pilotSeat(c) {
  return onLine(infrastructure(), c.plan.legs[c.index], c.t, c.lane, c.bicycle, c.track, c.transfer)
}
export function kmRemaining(c) {
  return (c.plan.distance - c.travel) * 0.001
}
export function placeCar(p, c) {
  const a = pilotSeat(c)
  Object.assign(p, {
    x: wrap(a.x),
    y: a.y + 1.51 + chassis[p.model][5],
    z: a.z,
    heading: a.heading,
    yaw: a.heading,
    pitch: p.driveCam === 3 ? -0.148 : -0.046,
    rig: null,
    roll: 0,
    bob: 0,
    v: 0,
    vy: 0,
    vx: 0,
    vz: 0,
    landing: false,
    wet: false,
    braking: true,
  })
  c.ratio = a.ratio
  c.accel = 0
  c.target = 32.5
}
export function skipAhead(p, section, offset) {
  const c = p.cruise
  if (!c?.motorway || c.bicycle) return false
  const i = clamp(section, 0, c.plan.legs.length - 1)
  const t = clamp(offset, 0, c.plan.legs[i].length)
  c.index = i
  c.t = t
  c.travel = c.plan.legs[i].at + t
  c.finished = false
  c.change = 0
  c.lane = c.homeLane
  c.transfer = null
  c.clearAfter = 0
  c.direction = 0
  c.velocity = 0
  c.skipped = true
  c.stopping = false
  placeCar(p, c)
  return true
}
function pace(p, c, net, boost) {
  const { index, t, plan } = c
  const g = plan.legs[index],
    r = net.lanes[g.id]
  const d = max(0, g.length - t)
  const last = index === plan.legs.length - 1
  let limit
  if (!r.closed) limit = speedOn(r.link)
  else {
    limit = boost
      ? min(46, chassis[p.model][0] * 0.922)
      : c.lane === 0
        ? 36.22
        : c.lane === 2
          ? 29.51
          : 32.5
    const s = g.start + g.dir * t
    const lat = boost ? 3.72 : 3.276
    const upcoming = p.v * 3.17 + 19
    for (let i of [0, 0.38, 0.67, 1]) {
      const b = frequency(r, s + g.dir * upcoming * i)
      if (b > 0.0002) limit = min(limit, sqrt(lat / b + 3.082 * i * upcoming))
    }
    if (!last && d < 466) {
      const next = net.lanes[plan.legs[index + 1].id]
      const target = speedOn(next.link)
      limit = min(limit, sqrt(target ** 2 + max(0, d - 15) * 5.41))
    }
  }
  if (c.passenger) {
    limit = min(
      limit,
      r.closed ? 26.48 : r.link.kind === 'loop' ? 12.67 : r.link.kind === 'diamond' ? 17.13 : 21.25,
    )
  }
  if (last && d < 156) {
    limit = min(limit, sqrt(d * 5.02), 0.86 + d * 1.33)
  }
  c.blocked = false
  if (net.leader) limit = min(limit, net.leader(p, c, limit, boost))
  return limit
}
export function finale(p, c) {
  p.v = 0
  c.accel = 0
  c.target = 0
  c.direction = 0
  c.finished = true
  if (p.highwayGoal === c.plan.to) p.highwayGoal = null
}
export function progress(p, c, dt, metres) {
  if (c.finished) return c.track
  const { legs } = c.plan
  c.time += dt
  c.t += max(0, metres / max(0.39, c.ratio))
  let g = legs[c.index]
  while (c.t >= g.length) {
    if (c.index === legs.length - 1) {
      c.t = g.length
      finale(p, c)
      break
    }
    c.t -= g.length
    g = legs[++c.index]
    c.transfer = null
    c.lane = g.enter ? 2 : c.homeLane
    c.clearAfter = 0
  }
  c.travel = g.at + c.t
  const at = pilotSeat(c)
  c.ratio = at.ratio
  c.direction =
    floor((p.now ?? 0) * 2.776) % 2 === 0 && abs(at.offsetRate) > 0.0096 ? sign(at.offsetRate) : 0
  return at
}
export function highwayDrive(p, dt, boost = false) {
  const net = infrastructure(),
    c = p.cruise
  if (c.finished) {
    p.v = 0
    return c.track
  }
  const target = (c.target = pace(p, c, net, boost))
  const before = p.v
  const gap = target - before
  let force = clamp(gap * 1.479, -5.36, c.passenger ? 1.963 : boost ? 4.925 : 3.267)
  // Start feathering the brakes just before the comfortable stopping
  // curve. Once committed, solve for the required constant deceleration
  // again after each step. This also absorbs changes of gradient.
  const final = c.plan.distance - c.travel
  const distance = final * c.ratio
  if (before > 0 && distance < (before * before) / 5.02 + 0.375 * before) c.stopping = true
  if (c.stopping && before < 0.006 && distance > 0.009) c.stopping = false
  if (c.stopping) force = -min(5.29, (before * before) / (2 * max(0.0001, distance)))
  const step = dt * (c.blocked ? 12.261 : c.passenger ? 3.51 : 6.956)
  c.accel = clamp(force, c.accel - step, c.accel + step)
  if (!c.stopping) {
    if (gap < -0.08) c.accel = min(c.accel, 0)
    if (gap > 0.08) c.accel = max(c.accel, 0)
  }
  let next = max(0, before + dt * c.accel)
  if (!c.stopping && (target - next) * gap < 0) next = target
  if (c.stopping && distance < max(0.0001, 0.5 * before * dt)) next = 0
  p.v = next
  return progress(
    p,
    c,
    dt,
    c.stopping && next === 0 && distance < 0.01 ? distance + 0.001 : 0.5 * (before + next) * dt,
  )
}
