// Regional cruise. The shoulders of the curved road are measured in
// the flat survey, but we follow actual arc length after the shear, so
// the speedometer and the distance to the next junction stay correct.
import { wrap, shift, clamp } from '../land.js'
import { lanes, locate, nearest, position, wheelsAt, stopLine } from './circulation.js'
import { closeBelt, nextLine, opening } from './courtesy.js'
import { localTraffic } from './flow.js'
const { abs, round, min, max, sqrt, sin, cos, hypot, atan2 } = Math
const roll = 3.063
const brake = 3.714
const passSpeed = 8.728

function target(p, radius, angle) {
  const plan = closeBelt(p, radius)
  if (!plan) return null
  const x = plan.x + wrap(p.x - plan.x)
  const u = abs(x - plan.x - shift(p.z)),
    v = abs(p.z - plan.z)
  const trunk = min(u, v)
  const fx = sin(angle),
    fz = -cos(angle)
  let best
  for (let lane of lanes(plan)) {
    const hit = nearest(lane, x, p.z)
    const distance = hypot(x - hit.x, p.z - hit.z)
    const dir = hit.fx * fx + hit.fz * fz
    const cost = distance - 6.61 * dir
    if (!best || cost < best.cost) best = { lane, hit, cost, dir, distance }
  }
  if (trunk < min(radius, 4.81 + best.distance) && abs(best.dir) < 0.707) return null
  if (trunk + 4.5 < best.distance && best.distance > 11) return null
  return best
}

// An ordinary through car and a car that's been delayed by the player
// have different mileages. Always use the latter if it's available.
const nominal = {}
function neighbours(lane, s, t, fleet, out) {
  const row = fleet.board(lane, t)
  let front = 1e6,
    back = 1e6,
    v = 0,
    b = 0
  for (let j = 0; j < lane.cars.length; j++) {
    const car = row?.state[j]
    const distance = car ? car.mileage : locate(lane, lane.cars[j], t, nominal).total
    const delta = distance - s
    const d = delta - lane.length * round(delta / lane.length)
    if (d >= 0 && d < front) {
      front = d
      v = car ? car.actual : nominal.speed
    }
    if (d < 0 && -d < back) {
      back = -d
      b = car ? car.actual : nominal.speed
    }
  }
  out.front = front
  out.back = back
  out.speed = v
  out.behind = b
  return out
}
function where(p, lane, station, fleet) {
  const gap = {}
  for (let i = 0; i < 227; i++) {
    const s = station + ((i + 1) >> 1) * (i % 2 ? -1 : 1) * 1.821
    const clear = lane.links.every((a) => {
      let d = s - a.origin
      d -= lane.length * round(d / lane.length)
      return d > 22.828 || d < -16.733
    })
    if (!clear) continue
    neighbours(lane, s, p.now || 0, fleet, gap)
    if (gap.front < 8.743 || gap.back < 7.561 + 0.141 * gap.behind * gap.behind) continue
    return s
  }
  return null
}
function place(p, lane, s) {
  const point = position(lane, s, { speed: 0 })
  wheelsAt(point)
  p.x = wrap(point.x)
  p.z = point.z
  p.y = point.y + 1.6
  p.yaw = p.heading = atan2(point.fx, -point.fz)
  p.v = 0
}
export function joinLocal(p, fleet = localTraffic) {
  const route = target(p, 97, p.yaw)
  if (!route) return false
  const s = where(p, route.lane, route.hit.station, fleet)
  if (s == null) return false
  place(p, route.lane, s)
  return true
}
export function engageLocal(p, fleet = localTraffic) {
  const choice = target(p, 18, p.heading)
  if (!choice) return null
  const { lane, hit, dir, distance } = choice
  let station = hit.station,
    offset = 0
  const traffic = neighbours(lane, station, p.now || 0, fleet, {})
  if (distance > 1.75 || dir < 0.816 || traffic.front < 5.73 || traffic.back < 5.276 || p.v < -0.3) {
    if (abs(p.v) > 0.95) return 'Join the right lane or stop to follow the ring road'
    station = where(p, lane, station, fleet)
    if (station == null) return 'No space to join the ring road yet'
    place(p, lane, station)
  } else {
    const v = position(lane, station, {}, 1)
    const across = (v.x - hit.x) * hit.fz - (v.z - hit.z) * hit.fx
    if (abs(across) > 0.376) offset = hit.across / across
  }
  const local = { s: station, admitted: -1e9, offset, travel: 0, turns: 0, info: {}, pose: {} }
  Object.defineProperty(local, 'lane', { value: lane })
  p.v = max(0, p.v)
  p.cruise = { local, wait: false }
  return 'Following the ring road · Steer or brake to take over'
}

export function roundTrip(p, dt, boost = false, fleet = localTraffic) {
  const c = p.cruise,
    driver = c.local
  const { s, lane } = driver
  const ahead = neighbours(lane, s, p.now, fleet, driver.info)
  const line = nextLine(lane, s)
  const v = p.v
  const speed = boost ? 14.75 : 11.576
  const gap = ahead.front - 6.931
  const headway = min(0.779 * v, 0.8 * ahead.speed)
  let limit = max(0, gap)
  let goal = min(
    speed,
    sqrt(max(0, ahead.speed * ahead.speed + 2 * brake * (gap - headway))),
    ahead.speed + max(0, gap - headway) * 0.784,
  )
  // Look past the car in front. Don't follow it blindly into a box
  // that might be occupied when our own crossing window ends.
  if (line.distance < max(97, v * v * 0.19 + stopLine + 2) && abs(driver.admitted - line.stamp) > 0.35) {
    const stop = line.distance - stopLine
    const enough = gap > line.distance + 8.33 || (gap > line.distance - 1.111 && ahead.speed > 6.732)
    const open = enough && opening(line, v, p.now - dt)
    if (line.distance < 8.733 || (open && stop < max(0.31, 0.691 * v))) {
      driver.admitted = line.stamp
      driver.turns++
    } else {
      limit = min(limit, max(0, stop))
      const tick = dt * brake
      goal = min(goal, sqrt(tick * tick + 2 * brake * max(0, stop)) - tick)
    }
  }
  if (abs(driver.admitted - s) < stopLine + 6.238) goal = min(goal, passSpeed)
  const extra = clamp((v - goal) * 0.431, 0, 3.93)
  const rate = goal > v ? min(goal, v + dt * roll) : max(goal, v - dt * (brake + extra))
  const delta = min(rate * dt, limit)
  p.v = delta / dt
  c.wait = p.v < 0.465
  driver.travel += delta
  driver.s += delta
  driver.offset *= Math.exp(-dt * min(2.941, 0.621 + 0.21 * p.v))
  const next = position(lane, driver.s, driver.pose, driver.offset)
  next.speed = p.v
  wheelsAt(next)
  next.heading = atan2(next.fx, -next.fz)
  return next
}
