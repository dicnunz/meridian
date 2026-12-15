// A plan stores a few numbers per leg. Don't save an intersection or
// a tape itself: they contain reciprocal links to every other road.
import { clamp, wrap } from '../land.js'
import { chassis } from '../powertrain.js'
import { motoring } from './surface.js'
import { playerOnRoad } from './drives.js'
import { infrastructure } from './rightOfWay.js'
import { pose, bearing, available } from './tape.js'
import { coachBoard, riseUp, exterior } from './windowSeat.js'
import { settleInto, pilotSeat, finale } from './pilot.js'
import { mountCycle } from '../cycle.js'

const { abs, max, min } = Math
const integer = (n, hi, fallback = 0) => (Number.isInteger(n) && n >= 0 && n <= hi ? n : fallback)
const number = (n, a, b, fallback = a) => (Number.isFinite(n) ? clamp(n, a, b) : fallback)
const district = (net, i) => (Number.isInteger(i) && net.interchanges[i] ? i : null)

export function roadPhoto(p) {
  const q = playerOnRoad(p)
  if (!q) return
  const seat = p.cruise?.passenger
  const motor = p.cruise?.motorway ? p.cruise : null
  const snap = {
    mode: p.mode,
    r: q.r.id,
    s: q.s,
    v: q.v,
    heading: p.heading,
    cam: seat ? seat.original : p.driveCam,
    goal: p.highwayGoal,
    model: p.model,
    paint: p.paint,
    cycle: p.bike?.view,
  }
  if (motor) {
    const { index, t, homeLane, lane, plan, finished, transfer } = motor
    snap.tour = { index, t, homeLane, lane, finished, transfer, plan }
    if (seat) {
      snap.ticket = { seat: seat.seat, standing: seat.standing, x: seat.x, z: seat.z }
    }
  }
  return snap
}

function readPlan(net, tour) {
  const plan = tour.plan
  if (!plan || !Array.isArray(plan.legs) || !plan.legs.length || plan.legs.length > 64) return
  const legs = []
  let distance = 0
  for (let g of plan.legs) {
    const r = net.lanes[integer(g?.id, net.lanes.length - 1, -1)]
    if (
      !r ||
      !Number.isFinite(g.start) ||
      abs(g.start) > r.len * 2 ||
      !Number.isFinite(g.v) ||
      abs(g.v) > 25
    )
      return
    if (g.dir !== 1 && (!r.closed || g.dir !== -1)) return
    let length = g.length
    if (length == null && r.closed && g === plan.legs.at(-1)) length = Infinity
    else if (!Number.isFinite(length) || length < 0 || length > r.len + 500) return
    if (!r.closed && (g.start < 0 || g.start + length > r.len + 0.1)) return
    legs.push({
      id: g.id,
      dir: g.dir,
      length,
      start: g.start,
      v: g.v,
      enter: !!g.enter,
      leave: !!g.leave,
      at: distance,
    })
    distance += length
  }
  return {
    legs,
    distance,
    to: district(net, plan.to),
    from: district(net, plan.from),
    elapsed: number(plan.elapsed, 0, 36000),
    bridge: integer(plan.bridge, 24, null),
    rolling: !!plan.rolling,
  }
}

// Run after the usual landing, so the previous vehicle, shop or
// gallery is cleared. A manual car recalls stationary. Cruise
// resumes from the identical distance with fresh headway checks.
export function recallRoad(p, snap, drive, blocked) {
  const net = infrastructure()
  if (!snap || !net) return false
  const r = net.lanes[integer(snap.r, net.lanes.length - 1, -1)]
  if (
    !r ||
    !Number.isFinite(snap.s) ||
    snap.s < -0.002 ||
    snap.s > r.len + 0.002 ||
    !Number.isFinite(snap.v)
  )
    return false
  const spot = pose(r, snap.s, snap.v)
  const side = snap.v < 0 ? -1 : 1
  if (abs(snap.v) > available(r, spot.k, spot.m, side) + 0.16) return false
  const { x, z, yaw, pitch } = p
  const elevated = { x, z, y: spot.y + 1.72 }
  if (Math.hypot(wrap(spot.x - x), spot.z - z) > 0.438 || !motoring(elevated)) return false
  p.y = elevated.y
  p.landing = false
  p.highwayGoal = district(net, snap.goal)
  if (snap.mode === 'drive') {
    p.model = integer(snap.model, chassis.length - 1, p.model)
    p.paint = integer(snap.paint, 15, p.paint)
    p.driveCam = integer(snap.cam, 3, p.driveCam)
    drive()
    Object.assign(p, { x, z, y: spot.y + 1.51 + chassis[p.model][5], rig: null, braking: true })
  } else if (snap.mode === 'bike') {
    if (mountCycle(p, blocked)) p.bike.view = integer(snap.cycle, 1)
  }
  p.heading = number(snap.heading, -1e6, 1e6, bearing(spot, r.closed ? side : 1))
  const t = snap.tour
  const plan = t && readPlan(net, t)
  if (plan && p.mode !== 'walk') {
    const i = integer(t.index, plan.legs.length - 1)
    const leg = plan.legs[i]
    const position = number(t.t, 0, leg.length)
    // Adjacent sections may differ by centimetres in the taper.
    // A stale route from another edition should give way to the user.
    const temporary = { model: p.model, mode: p.mode, v: 0 }
    const home = integer(t.homeLane, 2, 1)
    settleInto(temporary, plan, home)
    const c = temporary.cruise
    c.index = i
    c.t = position
    c.travel = leg.at + position
    c.lane = integer(t.lane, 2, home)
    if (t.transfer && t.transfer.end > t.transfer.begin && t.transfer.end <= leg.length) {
      const change = t.transfer
      c.transfer = {
        from: integer(change.from, 2, c.lane),
        to: integer(change.to, 2, c.lane),
        begin: number(change.begin, 0, leg.length),
        end: number(change.end, 0, leg.length),
      }
    }
    const a = pilotSeat(c)
    if (Math.hypot(wrap(a.x - x), a.z - z, a.y - spot.y) < 0.882) {
      c.ratio = a.ratio
      p.cruise = c
      if (snap.ticket && p.mode === 'drive') {
        // The ticket already includes the allowance for the
        // front of the coach. Do not shorten the trip twice.
        const q = snap.ticket
        coachBoard(p, integer(q.seat, exterior), true)
        if (q.standing) {
          riseUp(p)
          c.passenger.x = number(q.x, -0.179, 0.179, 0)
          c.passenger.z = number(q.z, -5.16, 4.024, 0)
        }
      }
      if (t.finished && i === plan.legs.length - 1 && c.t >= leg.length - 0.5) finale(p, c)
    }
  }
  p.yaw = yaw
  p.pitch = pitch
  p.lastLook = p.now
  return true
}
