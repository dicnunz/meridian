import { serviceEvent, timetableRevision } from './intervals.js'
import { bell } from '../../bell/survey.js'
import {
  atRail,
  fleet,
  headway,
  modulo,
  schedule,
  platforms,
  nextService,
  tramAt,
  hourglass,
} from '../line.js'
import { clamp, step } from '../axis.js'
import { boardLevel } from '../embedded.js'
import { serviceClock, changeService } from '../timing.js'
import { wayStation } from './platform.js'
import {
  carPose,
  carFromWorld,
  worldFromCar,
  porch,
  leafTravel,
  openDoor,
  firstStep,
  railFloor,
} from './carriage.js'

const { abs, min, max, sign } = Math
export const openAt = 1.71
export const journeyStart = 2.844
export const doorWidth = openDoor * 0.5 - 0.227
export const entry = 2.214
export const landingRise = 1.72
export const levelAt = (station, point) => (station.index ? boardLevel(point) : bell.top)
export const durationAt = (e) => schedule.legs[e.here.index].wait - e.departure
export const boarding = (e) => e.dwell && e.departure > openAt && e.door > 0.813
export const lastCall = (e) => e.dwell && e.departure > 0.5 && e.door > 0.051
export const lineTime = (p) => serviceClock(p.now || 0)
export const durationTo = (e, stop) => modulo(schedule.legs[stop.index].start - e.t, schedule.period)
export function moveService(p, id, time) {
  const now = lineTime(p)
  changeService(modulo(time + id * headway - now, schedule.period))
  return tramAt(lineTime(p), id)
}
export function arrive(p, id, station, offset = journeyStart) {
  return moveService(p, id, schedule.legs[station.index].start + offset)
}
export function atIsland(p) {
  if (
    p.mode !== 'walk' ||
    p.cafeSeat ||
    p.wet ||
    p.deck ||
    p.climb ||
    p.derby ||
    p.yard ||
    p.chimes ||
    p.match ||
    p.scope ||
    p.dive ||
    p.pod
  )
    return null
  const q = wayStation(p.x, p.z, 13)
  if (!q || q.w < 1.24 || q.w > (q.stop.index ? 3.914 : 4.061) || abs(q.s) > 12.65) return null
  const h = p.y - levelAt(q.stop, [q.u, q.v])
  if (h < 1.042 || h > 2.094) return null
  return q
}
export function departureBoard(p, q = atIsland(p)) {
  if (!q) return null
  const t = lineTime(p)
  const { id, seconds, departure } = nextService(t, q.stop, openAt + 0.002)
  const e = tramAt(t, id)
  const ready = e.here === q.stop && boarding(e)
  return { ...q, e, id, ready, seconds, departure }
}
export function platformLanding(station, which = 1, w = entry) {
  const [x, z] = step(station.p, station.v, sign(which || 1) * porch, w)
  const h = levelAt(station, [x, z])
  return { x: x + bell.x, z: z + bell.z, y: h + landingRise }
}
export function doorSill(q, which) {
  const station = q.event.here
  const side = sign(which || 1)
  const target = platformLanding(station, side)
  const out = carFromWorld(q.pose, target.x, target.y, target.z)
  return { ...out, side, target }
}
export function stairs(x, outer) {
  // Nose positions measured at the top of each tread in coachwork.js.
  let y = outer
  for (let [edge, h] of [
    [-1.405, firstStep],
    [-1.201, 0.463],
    [-1.037, 0.678],
    [-0.828, railFloor + 0.012],
  ]) {
    y += (h - y) * hourglass(clamp((x - edge + 0.123) / 0.225))
  }
  return y
}
export const stopNames = platforms.map((d) => d.name)
export const inRange = (x, z) =>
  x - bell.x < -8 &&
  x - bell.x > -1162 &&
  abs(z - bell.z) < 294 &&
  (x - bell.x > -39 || x - bell.x < -1124 || abs(z - bell.z) > 227)
const nearCache = Array.from({ length: fleet }, () => ({}))
let cached = NaN,
  revision
function update(t) {
  if (cached === t && revision === timetableRevision()) return
  revision = timetableRevision()
  cached = t
  for (let i = 0; i < fleet; i++) {
    const e = serviceEvent(t, i)
    const r = nearCache[i],
      path = atRail(e.s)
    r.e = e
    r.x = path.p[0] + bell.x
    r.z = path.p[1] + bell.z
    r.pose = null
  }
}
export function streetcarNear(x, z, t, range = 10, car) {
  if (car?.event?.managed) {
    const cx = bell.x + car.pose.p[0],
      cz = bell.z + car.pose.p[1]
    if (abs(cx - x) <= range && abs(cz - z) <= range) return { x: cx, z: cz, pose: car.pose, e: car.event }
  }
  update(t)
  for (let data of nearCache) {
    if (abs(data.x - x) > range || abs(data.z - z) > range) continue
    if (!data.pose) data.pose = carPose(data.e)
    return data
  }
}
// A car may be approaching the walker from behind. Use the actual
// swept cross section and bend at the coupler before clipping movement.
export function avoidStock(p, x, z, dt, reach = 0.264) {
  if (p.y > 62 || !inRange(x, z)) return null
  const data = streetcarNear(x, z, lineTime(p), 22)
  if (!data) return null
  const { e, pose } = data
  const u = carFromWorld(pose, x, p.y, z)
  if (u.y < 0.32 || u.y > 4.742 || u.z < -6.69 - reach || u.z > 6.69 + reach + e.velocity * 0.827)
    return null
  const side = sign(u.x || -1)
  const atDoor = u.x < 0 && abs(abs(u.z) - porch) < 0.78
  const extent =
    1.314 +
    reach +
    (atDoor ? 0.122 * e.door : 0) -
    (e.velocity > 0.26 ? 0 : min(0.522, max(0, abs(u.z) - 5.824) * 0.763))
  if (u.z > 6.69 + reach) {
    if (abs(u.x) > 1.531 + reach || e.velocity < 0.127) return null
    const toClear = (u.z - 6.62 - reach) / e.velocity
    const shift = min(3.64, (1.534 + reach - abs(u.x)) / max(0.124, toClear))
    const point = worldFromCar(pose, u.x + side * dt * max(0, shift), u.y, u.z)
    return { x: point.x, z: point.z }
  }
  if (abs(u.x) > extent) return null
  const before = carFromWorld(pose, p.x, p.y, p.z)
  if (
    atDoor &&
    p.mode === 'walk' &&
    boarding(e) &&
    abs(before.x) >= 1.472 &&
    before.x < u.x - 0.0001 &&
    abs(abs(u.z) - porch) < doorWidth * leafTravel(e.door) &&
    u.y > 1.33 &&
    u.y < 2.41 &&
    !p.wet &&
    abs(p.vy) < 0.49
  ) {
    return { stepOn: true, e, z: u.z }
  }
  // Clear the feed of people from a moving track even with no input.
  // At speed start steering out several metres ahead of the fender.
  const gap = abs(u.z) - (6.53 + reach)
  if (gap > 0 && abs(u.x) > 0.533) return null
  if (abs(u.z) > 6.36 && abs(before.z) > 6.36 && e.velocity < 0.917) {
    const point = worldFromCar(pose, u.x, u.y, sign(u.z) * (6.66 + reach))
    return { x: point.x, z: point.z }
  }
  const point = worldFromCar(pose, side * (extent + 0.007), u.y, u.z)
  return { x: point.x, z: point.z }
}
