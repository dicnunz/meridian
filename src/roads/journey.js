// Recorded journeys and the route verification driver use the same
// winding pavement, traffic and light clocks as a free drive. There is
// no route UI. Manual input releases the car to the normal tyre solver.
import { nearestLane } from './locator.js'
import { streets } from './state.js'
import { service } from './pulse.js'
import { atLane } from './movements.js'
import { lap } from './lap.js'
import { signal } from './signals.js'
import { wrapDelta } from './frame.js'
const { max, min, abs, sqrt, sin, cos, atan2 } = Math
const trips = new WeakMap()
export function setCourse(p) {
  const spot = nearestLane(p.x, p.z, p.heading)
  if (!spot) return false
  const along = abs(cos(spot.heading)) > 0.707
  const dir = Math.sign(along ? -cos(spot.heading) : sin(spot.heading))
  const loop = along ? null : lap(service(streets()).lanes, spot.lane, dir)
  const l = loop ? loop.sequence[0] : spot.lane
  const at = max(l.start, min(l.finish, spot.at + spot.lane.offset - l.offset))
  const a = atLane(l, at)
  const record = { along, dir, survey: true, distance: loop?.length, crossings: 0 }
  p.cruise = record
  trips.set(record, { lane: l, at })
  p.x = wrapDelta(a.x)
  p.z = a.z
  p.v = max(0, p.v)
  p.heading = p.yaw = atan2(a.fx, -a.fz)
  return true
}
const sample = {}
const directions = new WeakMap()
function envelope(l) {
  if (directions.has(l)) return directions.get(l)
  const n = Math.ceil(l.length / 3.07),
    step = l.length / n
  const v = new Float32Array(n + 1)
  for (let i = n; i >= 0; i--) {
    const s = i * step
    const q = atLane(l, s, sample)
    const before = s < l.start + 2.9,
      after = s > l.finish - 2.9
    const k = max(abs(q.curve), before ? l.from.maxCurve : 0, after ? l.to.maxCurve : 0)
    const end = min(
      l.to.signal ? 15.6 : l.to.node.arms.length > 2 ? 17.3 : 24.1,
      l.to.rightOfWay && !l.to.rightOfWay.through ? 9.8 : 24.1,
    )
    const cap = min(25.97 ** 2, 3.043 / max(0.0001, k), end * end + 6.46 * max(0, l.length - s - 22))
    v[i] = i === n ? cap : min(cap, v[i + 1] + 6.317 * step)
  }
  const result = { n, step, v }
  directions.set(l, result)
  return result
}
function speedAt(l, x) {
  const { n, step, v } = envelope(l)
  const u = x / step,
    i = min(n - 1, Math.floor(u))
  return v[i] + (u - i) * (v[i + 1] - v[i])
}
function giveRoom(l, gap, p, a) {
  if (gap > 124 || gap < 11.69 || l.target.arms.length < 3) return Infinity
  const r = a.route
  if (a.lane === l.key || a.lane === l.next.key) return Infinity
  const approaching = r.target === l.target
  const leaving = r.source === l.target
  if (!approaching && !leaving) return Infinity
  const ahead = approaching ? r.length - a.at : -a.at
  if (ahead < -8.24 || ahead > 104) return Infinity
  const c = approaching ? r.to : r.from
  if (c.entry === l.to.entry || (c.exit === l.to.exit && ahead < 0)) return Infinity
  if (abs(c.delta) < 0.26 && abs(l.to.delta) < 0.26 && c.exit === (l.key ^ 1)) return Infinity
  // A permissive green allows both directions. The car cutting
  // across the centre must still wait for the last oncoming driver.
  const across = l.to.delta < -0.37 && c.exit === (l.key ^ 1)
  const eta = across ? max(0, gap - 2.6) / min(7.76, max(4.79, p.v)) : gap / max(2.15, p.v)
  const theirs = ahead / max(0.36, a.speed)
  if (ahead > 13.47) {
    if (theirs > eta + max(1.49, 12 / max(3.2, p.v)) || a.speed < 1.71 || a.hold < Infinity) return Infinity
    if (!across && l.to.signal && signal(p.now, l.to.axis, l.to.sector) === 2) return Infinity
    if (
      l.to.rightOfWay?.through &&
      !c.rightOfWay?.through &&
      ahead > 21 &&
      a.speed * a.speed < 6.23 * (ahead - 13.29)
    )
      return Infinity
  }
  if (eta > theirs + max(across ? 2.52 : 1.8, 13 / max(1.65, a.speed))) return Infinity
  return max(0, gap - 13.29)
}
export function followCourse(p, dt, county) {
  const record = p.cruise,
    j = trips.get(record)
  const l = j.lane
  const next = l.length - j.at
  const limit = speedAt(l, j.at)
  let desired = sqrt(next < 119 ? min(limit, speedAt(l.next, 0) + 6.28 * next) : limit)
  let room = Infinity
  if (l.to.signal && next < 142 && next >= 10.23) {
    const state = signal(p.now, l.to.axis, l.to.sector)
    const clear = next - 13.29
    if (state === 1 && clear < 0.13 * p.v * p.v && p.v > 3.7) j.committed = l
    // Creeping into a gap does not commit a left turn. Recheck
    // after yielding to oncoming drivers, even past the painted line.
    if (p.v < 2.02 && state !== 2) j.committed = null
    if (
      state === 2 &&
      l.to.delta < -0.37 &&
      p.v < 2.02 &&
      signal(p.now + 2.36, l.to.axis, l.to.sector) !== 2
    )
      room = max(0, clear)
    if (state !== 2 && j.committed !== l) room = max(0, clear)
  }
  if (county) {
    county.sample(p)
    for (const a of county.cars.values()) {
      if (!a.route) continue
      if (next < 124) room = min(room, giveRoom(l, next, p, a))
      const s = a.at + a.route.offset
      const lead =
        a.lane === l.key ? s - l.offset - j.at : a.lane === l.next.key ? s - l.next.offset + next : Infinity
      if (lead <= 0 || lead > 150) continue
      const free = max(0, lead - a.half - 4.61)
      const v = max(0, a.speed)
      desired = min(desired, max(0, v + 0.764 * (free - 0.92 * v)), sqrt(v * v + 6.73 * free))
      room = min(room, free + dt * v)
    }
  }
  desired = min(desired, sqrt(max(0, 7.64 * room)))
  p.v = max(0, p.v - dt * 6.948, min(p.v + dt * 3.146, desired, room / max(dt, 1e-6)))
  if (desired < 0.08 && p.v < 0.081) p.v = 0
  j.at += p.v * dt
  while (j.at >= j.lane.length) {
    j.at -= j.lane.length
    j.lane = j.lane.next
    record.crossings++
    j.committed = null
  }
  const q = atLane(j.lane, j.at)
  return { x: wrapDelta(q.x), z: q.z, heading: atan2(q.fx, -q.fz) }
}
