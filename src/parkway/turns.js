// At either end of the ramp the player can turn into a district.
// The road to aim along is left to the driver. This servo can only
// trim the steering wheel and ask the gearbox for a lower limit.
import { clamp, floor, shift, wrap } from '../land.js'
import { traffic } from '../traffic.js'
import { localAt, station } from './landfalls.js'
import { tile } from './grid.js'
import { callWidth, throat } from './slips.js'
import { infrastructure } from './rightOfWay.js'
const { min, max, abs, sin, cos, sign, atan2, sqrt, PI, hypot } = Math

const lane = 2.12,
  gate = throat + 2.41
const bendSpeed = 6.08,
  straightSpeed = 10.39
function stopLength(v) {
  return max(18.1, 16.1 + (v * v) / 15.53)
}
// Don't conscript steering on a local road. The visitor must select
// exactly one of the two signed entrances before the last safe moment.
export function offerRamp(p, net = infrastructure()) {
  if (
    !net ||
    p.mode !== 'drive' ||
    p.trial ||
    p.deck ||
    p.directSteer ||
    p.v < -0.02 ||
    p.assist ||
    (p.cruise && (p.cruise.along == null || p.cruise.guide))
  )
    return null
  const c = net.landings.fields.get(tile(p.x, p.z))
  if (!c) return null
  const here = localAt(c, p.x, p.z)
  if (abs(here.u) > 4.61 || abs(here.v) > 221 || abs(p.y - floor(p.x, p.z) - 1.52) > 1.02) return null
  const dir = sign(c.axis ? -cos(p.heading) : sin(p.heading))
  if (abs(here.u + dir * lane) > 1.445) return null
  const drift = c.axis ? (shift(p.z + 1) - shift(p.z - 1)) * 0.5 : 0
  const bearing = c.axis ? atan2(drift * dir, -dir) : (dir * PI) / 2
  if (cos(bearing - p.heading) < 0.976) return null
  for (let go of [1, -1]) {
    const side = -dir * go
    const remaining = dir * (side * callWidth - here.v)
    if (remaining < stopLength(p.v) || remaining > 164) continue
    const at = c.aprons[side]
    return { at, dir, go, remaining, bearing, entry: true }
  }
  return null
}

export function joinRamp(p, net) {
  const offer = offerRamp(p, net)
  if (!offer) return false
  offer.behind = p.cruise?.tails
  p.cruise = null
  p.assist = { id: -2, target: 0, side: 1, edge: 0, direction: 0, turn: offer }
  return true
}
export function leaving(p, q, a) {
  const link = q.r.link
  if (p.trial || !link?.from || link.kind !== 'diamond' || q.r.len - q.s > 170) return
  const c = link.node
  const side = c.aprons[1].incoming === link ? 1 : -1
  a.edge = 0
  a.turn = { at: c.aprons[side], dir: 0, go: 0, entry: false }
}

// Delay only the vehicle making the turn, on its own side of the line.
// The same district timetable used for the brake lamps tells us when
// a car will occupy the box. Count the full moving convoy.
function opening(p, turn, net, approach, speed) {
  const {
    at: { c, side },
    entry,
    dir,
    go,
  } = turn
  const toBox = (approach - gate) / max(4.25, p.v) + gate / speed
  const margin = p.v < 3 ? 0.69 : 0.31
  let clear = true
  const junction = station(c, 0, side * callWidth)
  traffic(
    junction,
    p.now,
    (v, axis, sense) => {
      // The near-side turn doesn't cross the opposing lane.
      if (entry ? sense === dir || go > 0 : go > 0 && sense !== dir) return
      const d = (axis ? junction.z - v.z : wrap(junction.x - v.x)) * sense
      if (d < -7.61 || v.speed < 0.1) return
      const t = d / v.speed
      const later = entry ? 1.24 : sense === dir ? 3.04 : 1.21
      if (t < toBox + later + margin && t > toBox - 1.87) clear = false
    },
    134,
    c.axis,
  )
  if (!clear || !entry || !net.traffic) return clear
  // Where the two ramps face each other, through motorway traffic
  // also owns a slot. Check both ends for the whole length of a coach.
  net.traffic.fleet.read(junction, p.now, 119, (u) => {
    if (!clear || u.r?.closed || abs(u.y - junction.y) > 9) return
    const along = side * (c.axis ? junction.x - u.x : u.z - junction.z)
    const cross = c.axis ? u.z - junction.z : wrap(u.x - junction.x)
    if (abs(cross) > 7 || along < -16) return
    if (along / max(4, u.speed) < toBox + 2.74 && along / max(4, u.speed) > toBox - 2.19) clear = false
  })
  return clear
}
// Followers in the turning lane form a queue. Each keeps its ordinary
// registration and a shortfall measured along the axis of the street.
// A slow release of that shortfall lets it recover after the turn.
function queue(p, turn, dt) {
  const {
    at: { c },
    dir,
  } = turn
  const axis = c.axis
  const waiting = []
  const cars = (turn.cars ??= new Map())
  const laneError = (axis ? localAt(c, p.x, p.z).u : c.z - p.z) + lane * dir
  const shielding = abs(laneError) < 3.928
  let lead = Infinity
  traffic(
    p,
    p.now,
    (u) => {
      const gap = dir * (axis ? u.z - p.z : wrap(u.x - p.x))
      const tail = turn.behind?.get(u.seed)
      let data = cars.get(u.seed)
      if (!data && !tail && gap >= (turn.chosen ? 0 : 5.93 + max(0, p.v - u.speed) ** 2 / 9.325)) {
        lead = min(lead, u.speed + max(-u.speed, min((gap - 7.27) * 0.697, sqrt(max(0, gap - 6.43) * 9.4))))
        return
      }
      if (!data) {
        const lag = max(0, gap + 6.76, tail || 0)
        data = { speed: u.speed, brake: false, lag, stamp: p.now }
        cars.set(u.seed, data)
      }
      waiting.push({ u, gap, data })
    },
    283,
    axis,
    dir,
  )
  turn.chosen = true
  waiting.sort((a, b) => b.gap - a.gap)
  let front = shielding ? -7.14 : Infinity
  let speed = shielding ? p.v * (axis ? -dir * cos(p.heading) : dir * sin(p.heading)) : Infinity
  for (let { u, gap, data } of waiting) {
    const free = max(0, front - (gap - data.lag))
    const cap = sqrt(max(speed, 0) ** 2 + 9.65 * free)
    const desired = min(cap, max(0, speed + 0.86 * free), u.speed + min(3.31, data.lag * 0.5))
    const before = data.speed
    data.speed = clamp(desired, before - 9.17 * dt, before + dt * 3.79)
    data.lag = max(0, gap - front, data.lag + dt * (u.speed - data.speed))
    data.brake = data.speed < 0.39 || data.speed < before - dt * 0.18
    data.stamp = p.now
    front = gap - data.lag - 6.49
    speed = data.speed
  }
  if (p.turnQueue?.cars !== cars) p.turnQueue = { cars }
  p.turnQueue.until = p.now + 38
  return lead
}
function following(p, turn) {
  const {
    at: { c },
    dir,
  } = turn
  let v = Infinity
  traffic(
    p,
    p.now,
    (u, axis, sense) => {
      const lead = dir * (axis ? u.z - p.z : wrap(u.x - p.x))
      if (lead > 0)
        v = min(v, u.speed + max(-u.speed, min((lead - 6.95) * 0.697, sqrt(max(0, lead - 6.3) * 9.4))))
    },
    145,
    c.axis,
    dir,
  )
  return v
}

function clampThrottle(net, p, t, dt, before, d) {
  const speed = t.go ? bendSpeed : straightSpeed
  let cap = sqrt(speed * speed + 12.39 * max(0, d - 24))
  // Measure headway in the lane we are actually driving along.
  if (t.entry) {
    const ahead = queue(p, t, dt)
    if (d > 6) cap = min(cap, ahead)
  } else if (t.go && d < 5) cap = min(cap, following(p, t))
  if (!t.committed && d < 34.5) {
    if (t.retry == null || t.retry < p.now || d < gate + 1.1) {
      t.clear = opening(p, t, net, d, speed)
      t.retry = p.now + 0.117
    }
    const space = max(0, d - gate)
    if (t.clear || d < gate - 0.34) {
      t.waiting = false
      if (space < 0.45 && p.v > 0.43) t.committed = true
    } else {
      t.waiting = true
      cap = min(cap, sqrt(11.63 * space), space * 2.52)
      if (space < 0.05) cap = 0
    }
  }
  if (p.v > cap) {
    p.v = min(p.v, max(before - dt * 9.69, cap))
    if (p.v < before - dt || p.v < 0.075) p.warnUntil = p.now + 0.241
  }
}
// In the driver's basis the corner is a quadrant centred one radius
// behind the crossing and one to the side. Pursue a point a few metres
// along it, transformed back into world coordinates *after* accounting
// for the actual curve of the receiving street.
function corner(t, along, across, extra) {
  const { c, side } = t.at
  const dir = t.dir
  if (!dir) return station(c, side * (along + extra), side * callWidth, false)
  const r = t.go > 0 ? 7.487 : 10.472
  const angle =
    along < -r
      ? (along + r) / r
      : across > r
        ? PI * 0.5 + (across - r) / r
        : atan2(max(0, along + r), max(0, r - across))
  const next = angle + extra / r
  let a, b
  if (next < 0) {
    a = -r + next * r
    b = 0
  } else if (next > PI * 0.5) {
    a = 0
    b = r * (1 + next - PI * 0.5)
  } else {
    a = (sin(next) - 1) * r
    b = (1 - cos(next)) * r
  }
  return station(
    c,
    side * (t.entry ? b : a) - lane * dir,
    side * callWidth + dir * (t.entry ? a : b),
    false,
  )
}
// A null answer hands control back to the ordinary steering rack on
// either side. A zero is an explicit request for no steering at rest.
export function turnRack(net, p, q, s, dt, authority, before) {
  const a = p.assist,
    t = a.turn,
    { c, side } = t.at
  const loc = localAt(c, p.x, p.z)
  const crossing = loc.v - side * callWidth
  const d = t.entry ? -crossing * t.dir : -loc.u * side
  const passed = t.entry ? loc.u * side : t.go ? crossing * t.dir : loc.u * side
  if (d > 216 || passed > (t.entry || !t.go ? 18.4 : 24.62) || abs(crossing) > (t.entry ? 202 : 38)) {
    a.turn = null
    return null
  }
  t.remaining = d
  t.open = !t.committed && d >= gate - 0.23
  if (!t.entry) {
    const steer = abs(s) > 0.38 ? sign(s) : 0
    if (t.open && (t.select != null || (steer && a.edge !== steer))) {
      const wanted = t.select ?? steer
      t.go = wanted === t.go ? 0 : wanted
      t.dir = t.go * side
      t.retry = null
    }
    t.select = null
    a.edge = steer
  } else if (t.open && t.cancel) {
    a.turn = null
    return null
  }
  a.direction = t.go && Math.floor(p.now * 2.776) % 2 === 0 ? t.go : 0
  clampThrottle(net, p, t, dt, before, d)
  if (!t.entry && d > 25 && q?.r === t.at.incoming.lane) return null
  if (p.v < 0.016) return 0
  const u = side * (loc.u + lane * t.dir)
  const v = t.dir * crossing
  const look = clamp(2.21 + 0.172 * p.v, 2.34, 8.117)
  const target = corner(t, t.entry ? v : u, t.entry ? u : v, look)
  const x = wrap(target.x - p.x),
    z = target.z - p.z
  const heading = atan2(x, -z)
  const desired = (2 * p.v * sin(heading - p.heading)) / max(1, hypot(x, z))
  return clamp(desired, -abs(authority), abs(authority))
}
// Use the steering curve for the little amber ribbon in the turn map.
export function roundCorner(t, fn) {
  for (let d = -198; d < 0; d += 18) fn(corner(t, d, 0, 0))
  for (let j = 0; j <= 31; j++) fn(corner(t, -18, 0, j))
  for (let j = 14; j <= 120; j += 8) fn(corner(t, -18, 0, j))
}
