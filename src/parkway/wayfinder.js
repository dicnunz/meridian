import { clamp } from '../land.js'
import { gapAlong, navigate, leaveVia } from './itinerary.js'
import { roadAxis, trafficSide, closestLane } from './surface.js'
import { enterToward, exitId, compass, closestFork } from './guideposts.js'
import { playerOnRoad, packPlan, arrival } from './drives.js'
import { landmark } from './crossings.js'
import { settleInto } from './pilot.js'

const { abs, min, max } = Math
export function roadLocation(q) {
  if (!q) return null
  const r = q.r
  if (r.closed) {
    const c = landmark(r, q.s, 0)
    return c?.name || r.course.name
  }
  return r.link.node.name
}
export function plateFor(q) {
  const { r } = q
  if (r.closed) return r.course
  return (r.link.from || r.link.to).road.course
}
export function contactDirection(q) {
  if (q.r.closed) return compass(q.r, q.s, trafficSide(q))
  const l = q.r.link
  return l.to ? enterToward(l).dir : 'Exit ' + exitId(l)
}
export function odometer(q) {
  return q.r.closed ? 'km ' + (q.s / 1000).toFixed(1) : q.r.link.to ? 'Slip road' : 'To district'
}
function matching(net, q, plan, i) {
  const g = plan.legs[i],
    r = q.r
  if (!g || g.id !== r.id || g.dir !== trafficSide(q)) return
  let t = r.closed ? gapAlong(r, g.start, q.s, g.dir) : q.s - g.start
  if (r.closed && t > r.len - 1.43 && t > g.length) t -= r.len
  if (t >= -1.63 && t <= g.length + 1.025) return clamp(t, 0, g.length)
}
const targetName = (net, c) => (c?.plan?.to != null ? arrival(net, c.plan) : null)

// A hand-driven car can leave an itinerary, then rejoin it several
// kilometres later. Hold the current instruction until a real fork
// has been passed, even if the driver is still moving across lanes.
export function wayfinder(net) {
  let manual = null,
    reading = null,
    kit
  const fork = {}
  function remember(plan) {
    if (plan) manual = { index: 0, t: 0, travel: 0, plan }
    else manual = null
  }
  function byHand(p, q) {
    const goal = p.highwayGoal
    if (p.mode !== 'drive' || goal == null) {
      manual = null
      return null
    }
    if (manual && manual.plan.to === goal) {
      for (let i = manual.index; i <= manual.index + 1; i++) {
        const t = matching(net, q, manual.plan, i)
        if (t === undefined) continue
        manual.index = i
        manual.t = t
        manual.travel = manual.plan.legs[i].at + t
        return manual
      }
    }
    remember(navigate(net, q, goal))
    return manual
  }
  function read(p, q = playerOnRoad(p)) {
    if (!q) {
      reading = null
      if (p.highwayGoal == null) manual = null
      return null
    }
    const side = trafficSide(q)
    const { r, s } = q
    const auto = !!p.cruise?.motorway
    const c = auto ? p.cruise : byHand(p, q)
    if (auto && !c.bicycle && c.plan.to != null) {
      if (manual?.plan !== c.plan) remember(c.plan)
      manual.index = c.index
      manual.t = c.t
      manual.travel = c.travel
    }
    if (c && kit?.plan !== c.plan) kit = packPlan(net, c.plan)
    const goal = targetName(net, c)
    const remaining = goal ? max(0, c.plan.distance - c.travel) : Infinity
    const first = !!c?.finished
    const leg = c?.plan.legs[c.index]
    const next = c?.plan.legs[c.index + 1]
    const label = roadLocation(q)
    const code = plateFor(q)
    const base = {
      p,
      q,
      c,
      auto,
      side,
      label,
      code,
      goal,
      remaining,
      first,
      axis: roadAxis(q),
      kit: c ? kit : null,
    }
    let l,
      left,
      director = false,
      bearing = null,
      suggest = null,
      action = null
    if (r.closed) {
      l = next && leg?.id === r.id ? net.lanes[next.id]?.link : null
      director = !!l
      if (!l) {
        const a = closestFork(r, s, side, fork)
        left = a.gap
        l = a.link
      } else left = leg.length - c.t
      if (!director && l && auto && !c.bicycle && !c.passenger && left < r.len - 240)
        action = leaveVia(net, q, l)
      if (l?.to) bearing = enterToward(l)
      if (director && left <= 912 && !auto) {
        const v = q.v * side
        suggest =
          left > 189
            ? v < 8.24
              ? 'Move right'
              : 'Keep right'
            : v <= 12.46
              ? 'Take the slip road'
              : 'Follow the ramp'
      }
    } else {
      l = r.link
      left = leg?.id === r.id && Number.isFinite(leg.length) ? leg.length - c.t : r.len - s
      if (l.to) bearing = enterToward(l)
    }
    const exit = l?.from ? 'Exit ' + exitId(l) : ''
    const heading = contactDirection(q)
    const name = l?.node.name
    const upcoming = bearing ? bearing.course.code + ' ' + bearing.dir + ' · ' + bearing.via : name
    const kind = first ? 'arrived' : r.closed ? 'continue' : l?.to ? 'merge' : 'land'
    const drive = r.closed ? director : !!l.from
    reading = {
      ...base,
      left: max(0, left),
      heading,
      kind,
      drive,
      upcoming,
      exit,
      bearing,
      suggest,
      action,
      l,
    }
    return reading
  }
  function divert(p) {
    const data = read(p)
    if (!data?.action) return false
    settleInto(p, data.action, closestLane(data.q.v))
    return true
  }
  return {
    read,
    remember,
    divert,
    get current() {
      return reading
    },
  }
}
