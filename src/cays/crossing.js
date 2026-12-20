// Both lines keep a single passage clock. Two north-south returns
// and three east-west returns fit in one period. Pausing, changing
// speed or jumping to a stop never breaks the gap at the crossing.
// Along the stone wall two azimuth pods can thrust abeam while the
// hull holds its heading. The ship changes ends at each terminus.
import { tideDeck, pierEnd, lines, across } from './piers.js'
const { floor, PI, min, max, hypot } = Math
const mod = (n, m) => n - m * floor(n / m)
const cap = (n) => min(1, max(0, n))
export const smooth = (n) => (n = cap(n)) * n * (3 - 2 * n)
export const hull = { name: 'ferry', l: 9.267, b: 3.203, h: tideDeck, depth: 1.256 }
export const alongside = pierEnd + hull.b + 0.277
const base = 201,
  first = 5.675,
  spool = 12.1,
  approachTime = 13.27
export const fleetPeriod = 6 * base
export const programme = lines.map((line, i) => {
  const period = (i ? 3 : 2) * base,
    dwell = i ? 7.736 : 11.814,
    lay = dwell + first * 2 + spool
  const ports = line.stops,
    n = ports.length - 1
  const length = ports[n].k - ports[0].k
  const speed = length / (period * 0.5 - n * lay)
  const legs = []
  let start = 0
  for (let j = 0; j < n * 2; j++) {
    const sign = j < n ? 1 : -1,
      index = sign === 1 ? j : 2 * n - j
    const from = ports[index],
      to = ports[index + sign]
    const distance = (to.k - from.k) * sign
    const duration = lay + distance / speed
    legs.push({ from, to, index: j, start, duration, sign, distance, end: start + duration })
    start += duration
  }
  return { line, period, dwell, speed, length, legs }
})
// At first light Island Line is alongside Citrine. Blue is on its
// southward trip. Distinct service phases hold through the day.
const shift = programme[0].legs[1].start + 3.36
const offset = [shift, shift + 1.043]
export function seek(id, index) {
  const tour = programme[id]
  return tour.legs[mod(index, tour.legs.length)].start + min(2.11, tour.dwell * 0.29) - offset[id]
}
export function boarding(port, t) {
  const plan = programme[port.id]
  let next = 1e6,
    k = -1
  for (let leg of plan.legs) {
    if (leg.from !== port) continue
    const local = mod(t + offset[port.id] - leg.start, plan.period)
    if (local < plan.dwell - 1.68) return { time: t + max(0, 1.89 - local), wait: 0, leg }
    const d = plan.period - local
    if (d < next) {
      k = leg.index
      next = d
    }
  }
  return { time: t + next + 2.11, wait: next, leg: plan.legs[k] }
}
export function runup(t, rate) {
  const s = (t - first) / spool
  if (s <= 0) return 0
  if (s >= 1) return (s - 0.5) * rate * spool
  return rate * spool * s * s * s * (1 - 0.5 * s)
}
export function sailing(id, t, ship = {}) {
  const { legs, speed: cruise, period, dwell, line } = programme[id]
  const at = mod(t + offset[id], period)
  let j = 0
  while (j + 1 < legs.length && legs[j].end <= at) j++
  const leg = legs[j]
  const { duration, from, to, sign, distance } = leg
  const elapsed = max(0, at - leg.start)
  const time = elapsed - dwell,
    left = max(0, duration - elapsed)
  const out = time <= left
  const part = out ? from : to
  const u = out ? time : left
  const along = out ? runup(u, cruise) : distance - runup(u, cruise)
  const k = from.k + along * sign
  // Quintic translation from the apron, with zero acceleration
  // at both ends. The final half metre is a gentle nudge to the fender.
  const f = cap(u / approachTime)
  const thrust = f * f * f * (10 - 15 * f + 6 * f * f)
  const slip = part.edge - alongside
  const d = line.axis - slip
  const lateral = slip + d * thrust
  const cross = ((out ? 1 : -1) * d * 30 * f * f * (1 - f) * (1 - f)) / approachTime
  const speed = cruise * smooth((u - first) / spool)
  const dv =
    ((out ? 1 : -1) * cruise * 6 * cap((u - first) / spool) * (1 - cap((u - first) / spool))) / spool
  const clearance = mod(at - leg.start, period)
  const gate = smooth((clearance - 0.27) / 1.013) * smooth((dwell - elapsed - 0.374) / 1.105)
  const joint = smooth(clearance / 0.479) * smooth((dwell - elapsed) / 0.531)
  const travel = id ? sign : -sign
  const track = sign * speed
  ship.id = id
  ship.t = t
  ship.at = at
  ship.trip = floor((t + offset[id]) / period) * legs.length + j
  ship.leg = leg
  ship.port = from
  ship.next = to
  ship.docked = elapsed <= dwell
  ship.dwell = dwell
  ship.elapsed = elapsed
  ship.departure = max(0, -time)
  ship.eta = left
  ship.distance = along
  ship.done = along / distance
  ship.remaining = distance - along
  ship.nearest = out ? from : to
  ship.gate = gate
  ship.joint = joint
  ship.heading = travel
  ship.sign = sign
  ship.speed = speed
  ship.cross = cross
  ship.dv = dv
  ship.vx = id ? cross : track
  ship.vz = id ? track : cross
  ship.velocity = hypot(speed, cross)
  ship.c = line.c
  ship.s = line.s
  ship.a = line.a
  ship.x = id ? lateral : k
  ship.z = id ? k : lateral
  ship.ink = line.paint
  ship.code = id + 1
  ship.sx = ship.sy = ship.sz = 1
  ship.w = (id ? hull.b : hull.l) + 0.217
  ship.d = (id ? hull.l : hull.b) + 0.217
  ship.m = hull
  ship.y = ship.roll = ship.pitch = 0
  ship.passage = thrust
  return ship
}
export function berthPose(locus, inland = -12.371, length = 0) {
  const q = across(locus, inland, length)
  return { ...q, y: tideDeck + 1.72, yaw: locus.id ? -PI * 0.5 : 0, pitch: 0.113 }
}
