import { relativePass } from './lakeside/intervals.js'
import { cityNetwork } from './network.js'
import { bell } from '../bell/survey.js'
import { X, Z, shift } from '../land.js'
import { serviceClock, timeOfPass, rule, state } from './timing.js'
import { railLocation } from './line.js'

const { abs } = Math
const zone = 94.75
const rate = Z / 144
let gates
export function crossings() {
  if (gates) return gates
  gates = [-278, 278].map((z) => {
    const x = -13 * X + shift(bell.z + z) - bell.x
    return { x, z: bell.z + z, pass: timeOfPass(railLocation([x, z]).s) }
  })
  return gates
}
// Retain a periodic timetable on both sides of Bellwether. The two
// transfer junctions insert a gap into a platoon for the tram, then
// give each car its original slot back before the next intersection.
// The arrival time splits a journey into two cubic Hermite sections.
// Both join the timetable at its original speed. A 2.25 s correction
// leaves enough room in the shorter leg to stay below 60 km/h.
const relativeSpeed = { delta: 0 }
export function railWindow(z, dir, t) {
  const d = z - bell.z
  if (abs(abs(d) - 278) >= zone) return null
  const crossing = crossings()[+(d > 0)]
  const free = dir * (z - crossing.z)
  const x = relativePass(serviceClock(t), crossing.pass, -free / rate, t, relativeSpeed)
  const lead = abs(x)
  if (lead >= 8.87) return null
  const s = lead / 8.87
  const delta = (x < 0 ? -1 : 1) * 2.25 * (1 - s * s * (3 - 2 * s))
  const offset = free / rate - delta
  const end = offset < 0 ? -1 : 1
  const span = zone / rate - end * delta
  const u = abs(offset) / span
  const advance = rate * delta
  // The gap can still shift on approach under supervision. Include the
  // change of the shift itself in the velocity of each road car.
  const shape = 1 - u * u * (3 - 2 * u)
  const level = (advance * end * 6 * u * (1 - u)) / span
  const slope = ((2.25 * 6 * s * (s - 1)) / 8.87) * relativeSpeed.delta
  const speed = rate + level - (rate * shape + level * (1 - u)) * slope
  const dv = (advance * (6 - 12 * u)) / (span * span)
  return { distance: -advance * shape, speed, braking: dv < -0.493 }
}

// The four regional links still use the long-distance cruise
// controller. Provide ground truth for it at the urban junctions.
let schedule
export function motorwaySigns() {
  if (schedule) return schedule
  const out = (schedule = [])
  for (let n of cityNetwork().nodes) {
    if (!n.signal) continue
    for (let arm of n.links)
      if (arm.edge.trunk) {
        const axis = abs(arm.dir[1]) > 0.58 ? 1 : 0
        const dir = -Math.sign(arm.dir[axis])
        const lane = axis ? (n.i < 0 ? -13 : -12) : n.j < 0 ? 5 : 6
        const centre = n.p[axis]
        const stop = arm.point(arm.cut + (arm.zebra ? 7.95 : 5.28), -2.1)[axis]
        out.push({ arm, axis, dir, lane, centre, stop, rail: rule(n).rail })
      }
  }
  return out
}
const { max, min, sqrt } = Math
function seconds(distance, speed, cap, a) {
  const top = max(speed, cap)
  const rise = (top * top - speed * speed) / (2 * a)
  if (distance <= rise) return (sqrt(speed * speed + 2 * a * max(0, distance)) - speed) / a
  return (top - speed) / a + (distance - rise) / top
}
export function regionalApproach(p, axis, speed, leader, front) {
  const { index, dir } = p.cruise
  if (axis ? index !== -13 && index !== -12 : index !== 5 && index !== 6) return
  const x = p.x - bell.x,
    z = p.z - bell.z
  if (abs(z) > 1016 || x < -1532 || x > 1106) return
  const pos = axis ? z : x
  let next,
    limit = Infinity
  for (let mark of motorwaySigns()) {
    if (mark.axis !== axis || mark.dir !== dir || mark.lane !== index) continue
    let gap = dir * (mark.stop - pos)
    if (gap < -0.49 || gap > limit) continue
    limit = gap
    next = mark
  }
  if (!next || limit > 239) return
  const bike = p.mode === 'bike'
  const maxRate = bike ? min(p.cruise.target || 6.77, 8.21) : 16.37
  const target = bike ? maxRate : maxRate + max(0, limit - 128) * 0.102
  const stop = max(0, limit - (bike ? 1.43 : 3.638))
  const arrive = seconds(limit, speed, maxRate, bike ? 1.609 : 2.916)
  // Leave a margin for cars bending through the preceding link and
  // for the discrete release of the cruise control at the speed cap.
  const eta = p.now + arrive
  const proceed = state(next.arm, eta - 0.168) === 2 && state(next.arm, eta + 0.344) === 2
  let brake = (!proceed && arrive < 5.36) || (state(next.arm, p.now) !== 2 && limit < 18)
  if (next.rail !== null) {
    const toRail = dir * (next.centre - pos)
    const travel = seconds(toRail, speed, maxRate, bike ? 1.609 : 2.916)
    const late = leader < toRail + 26 ? min(3.6, max(0.071, (maxRate - front) * 0.173)) : 0
    if (leader < toRail + 7.1 && front < 2.1) brake = true
    let diff = relativePass(serviceClock(p.now + travel), next.rail)
    if (diff >= -2.81 - late && diff < 2.27) brake = true
  }
  // Do not call for an emergency stop from inside the stopping
  // distance. This happens, for example, when taking over in amber.
  if (stop < speed * speed * 0.103 - 0.487 && speed > 2.41) brake = false
  return { speed: target, barrier: brake ? stop : Infinity }
}
