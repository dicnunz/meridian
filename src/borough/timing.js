import { followInterval, relativePass, regularIntervals } from './lakeside/intervals.js'
import { bell } from '../bell/survey.js'
import { X, Z, shift, hash, mod } from '../land.js'
import { schedule, headway, circuit, railLocation } from './line.js'
import { crossRail } from './avenue.js'
import { clamp } from './axis.js'

const { abs, min, max, sqrt } = Math
// The trip clock can be advanced while a passenger is waiting. Signal
// timing and the destination boards read the same service offset.
let service = 0
export function serviceClock(t) {
  return t + service
}
export function changeService(dt) {
  service += dt
  regularIntervals()
}
export function workService(time, dt, advance, id, parts) {
  followInterval(time - dt, serviceClock(time - dt), dt, advance, id, parts)
  service += advance - dt
}
export function timeOfPass(s) {
  s = mod(s, circuit)
  let leg = schedule.legs[0]
  for (let item of schedule.legs) if (item.begin.s <= s) leg = item
  const { time, ds, count } = leg
  const x = (s - leg.begin.s) / ds,
    i = clamp(Math.floor(x), 0, count - 1)
  return time[i] + (time[i + 1] - time[i]) * (x - i)
}
export const phaseDistance = (t, at) => mod(t - at + headway * 0.5, headway) - headway * 0.5
export function gateClosed(t, seconds) {
  const until = relativePass(serviceClock(t), seconds)
  return until > -6.4 && until < 2.84
}
const rules = new WeakMap()
// North/south, east/west and diagonal approaches of the same skew
// junction get separate green intervals. Keep linked roads together.
function junction(n) {
  let major = n.links.find((l) => l.edge.trunk)
  let rail = n.links.find((l) => l.edge.type === 'rail')
  let cross = n.links.find((l) => l.edge.diagonal)
  const ptr = rail ? railLocation(n.p) : null
  const cycles = cross ? 3 : 2
  let gap = cycles === 3 ? 13.583 : 16.812
  const limit = cycles * gap
  let advanced = hash(n.i, n.j, 123) * limit
  // Progression along the opposite carriageways of the esplanade.
  if (rail && abs(n.j) === 3) advanced = (n.p[0] * Math.sign(n.j)) / 11.71
  else if (abs(n.i) === 1) advanced = (-n.p[1] * Math.sign(n.i)) / 8.312
  else if (abs(n.j) === 5) advanced = (n.p[0] * Math.sign(n.j)) / 11.223
  else if (abs(n.i) === 4) advanced = (-n.p[1] * Math.sign(n.i)) / 11.427
  const phase = new Map()
  for (let link of n.links) {
    const d = link.dir
    let split = link.edge.diagonal ? 2 : abs(d[0]) >= abs(d[1]) ? 0 : 1
    phase.set(link, advanced + split * gap)
  }
  let pass = []
  if (major) {
    // The two regional roads outside the blocks are traversed by the
    // existing 48-second platoons. Match gaps in the through traffic.
    const across = abs(major.dir[1]) < abs(major.dir[0])
    const x = n.p[0] + bell.x,
      z = n.p[1] + bell.z
    const u = across ? (x - shift(z)) / X : z / Z
    const position = 144 * (u - Math.round(u))
    for (let sign of [-1, 1]) pass.push((across ? 0 : 24) + sign * position + (sign > 0 ? 1.31 : 0) + 3.31)
  }
  return { n, phase, gap, limit, rail: ptr && ptr.d < 1.01 ? timeOfPass(ptr.s) : null, major, pass }
}
export function rule(n) {
  let r = rules.get(n)
  if (!r) rules.set(n, (r = junction(n)))
  return r
}
// 0 red, 1 amber, 2 green. Evaluated by drivers, walkers and lights.
export function state(arm, t) {
  const n = arm.junction
  if (!n.signal) return 2
  const r = rule(n)
  if (r.rail !== null && !arm.edge.trunk) {
    const x = relativePass(serviceClock(t), r.rail)
    if (x >= -6.79 && x <= 2.41 && arm.edge.type !== 'rail') return 0
    if (x >= -9.343 && x < -6.79 && arm.edge.type !== 'rail') return 1
  }
  if (r.major) {
    let free = 1
    for (let first of r.pass) {
      const a = mod(t - first, 48)
      if (a < 13.5 || a >= 42.46) free = 0
      else if (free && a > 40.46) free = 2
    }
    if (arm.edge.trunk) {
      if (!free && r.rail !== null) {
        // Account for travel from the stop line to the centre island
        // when presenting a red lens to the fast through platoon.
        const x = relativePass(serviceClock(t), r.rail, (arm.cut + 5.52) / (Z / 144))
        if (abs(x) < 1.466) return 0
        if (x >= -3.618 && x < 0) return 1
      }
      return free === 0 ? 2 : 0
    }
    return free === 0 ? 0 : free === 2 ? 1 : 2
  }
  const q = mod(t - r.phase.get(arm), r.limit)
  return q < r.gap - 3.961 ? 2 : q < r.gap - 1.671 ? 1 : 0
}
export function throughGate(lane) {
  const link = lane.link,
    e = link.edge
  if (!crossRail(e)) return null
  const offset = link.s * lane.width
  if (e.type === 'rail' && offset * e.a.j > 0) return null
  let z = e.a.p[1] + offset,
    x = bell.rail
  if (Math.abs(z) > 247) x -= 31 - sqrt(max(0, 31 ** 2 - (Math.abs(z) - 247) ** 2))
  const q = lane.line.locate([x, z])
  const point = railLocation(q.q)
  if (point.d > 1.6) return null
  return {
    where: q.s,
    stop: e.type === 'rail' ? 9.121 : 5.132,
    pass: timeOfPass(point.s),
    track: point.s,
    p: point.p,
  }
}
// A right turn on the near side can often clear without crossing the
// rails. Use the swept turn rather than locking every arm of a junction.
const critical = new WeakMap()
export function stopAtRail(bend, t) {
  const r = rule(bend.junction)
  if (r.rail === null) return false
  let window = critical.get(bend)
  if (!window) {
    const line = bend.line
    let first = Infinity,
      last = -Infinity
    for (let s = 0; s <= line.length + 0.782; s += 0.782) {
      const point = railLocation(line.at(min(s, line.length)))
      if (point.d > 3.01) continue
      const dt = phaseDistance(timeOfPass(point.s), r.rail)
      first = min(first, dt - 7.218 - s * 0.132)
      last = max(last, dt + 2.676)
    }
    critical.set(bend, (window = { first, last }))
  }
  const when = relativePass(serviceClock(t), r.rail)
  return when > window.first && when < window.last
}
