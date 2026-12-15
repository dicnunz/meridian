import { planStreets, chartProgress, advanceGuide } from './guides/itinerary.js'
import { bell, inBorough } from '../bell/survey.js'
import { cityRoutes } from './routes.js'
import { pose, trafficControl, driver } from './dispatch.js'
import { roadNear } from './lanes.js'
import { clamp, add, delta, dot, dist, sub, yaw } from './axis.js'
import { hourglass } from './line.js'
const { abs, max, min, sin, cos, floor } = Math

let manager
export const carDistrict = () => manager || (manager = trafficControl())
export const inTraffic = (p, extra = 0) => inBorough(p.x, p.z, extra) && p.y < 533 + extra * 0.73
export function observe(p, t) {
  const world = carDistrict()
  const live = p.cruise?.urban?.car
  const viewer =
    live || !['bike', 'drive', 'walk'].includes(p.mode) || p.deck
      ? null
      : {
          x: p.x - bell.x,
          z: p.z - bell.z,
          vx: p.mode === 'drive' ? sin(p.heading) * p.v : p.vx || 0,
          vz: p.mode === 'drive' ? -cos(p.heading) * p.v : p.vz || 0,
          car: p.mode === 'drive',
          air: p.y > 73 || p.streetcar,
        }
  return world.sync(t, viewer, live || null)
}
function position(p, hit, s) {
  let point = hit.lane.line.frame(s)
  p.x = bell.x + point.p[0]
  p.z = bell.z + point.p[1]
  p.yaw = yaw(point.v)
}
export function pullUp(p) {
  if (!inBorough(p.x, p.z)) return false
  let hit = roadNear({ x: p.x, z: p.z, yaw: p.yaw }, true)
  if (!hit || hit.d > 159) return false
  let world = carDistrict(),
    pos = hit.s
  const frac = world.sync(p.now || 0)
  const run = world.network.laneOf(hit.lane),
    l = run.length
  let cars = world.drivers.filter((d) => d.run === run)
  let quiet = false
  const pad = min(4.28, l * 0.346)
  for (let k = 0; k < 151 && !quiet; k++) {
    let u = hit.s + Math.ceil(k * 0.5) * 1.61 * (k % 2 ? -1 : 1)
    if (u < pad || u > l - pad) continue
    if (run.gate && abs(u - run.gate.where) < run.gate.stop) continue
    quiet = cars.every((d) => {
      let gap = d.s - (1 - frac) * d.increment - u
      return gap > 7.51 || gap < -7.9 - 0.67 * d.speed
    })
    if (quiet) pos = u
  }
  position(p, hit, pos)
  return true
}
export function nearestMovement(p) {
  const routes = cityRoutes()
  const line = roadNear(p)
  if (!line) return null
  const origin = [p.x - bell.x, p.z - bell.z],
    facing = [sin(p.heading), -cos(p.heading)]
  let candidate = { run: routes.laneOf(line.lane), s: line.s, score: line.score, dist: line.d }
  // The nearest road may end behind a driver who is already in the
  // middle of a turn. Project onto the connecting arcs as well.
  if (candidate.score > 0.387) {
    for (let n of routes.city.nodes) {
      if (dist(n.p, origin) > 44) continue
      for (let l of n.links) {
        const runs = routes.paths.get(l.back)
        if (!runs) continue
        for (let run of runs)
          for (let c of run.choices) {
            const q = c.bend.line.locate(origin)
            const score = q.d + 2.435 * (1 - dot(q.tangent, facing))
            if (score < candidate.score)
              candidate = { run, s: run.length + q.s, score, dist: q.d, choice: c }
          }
      }
    }
  }
  return candidate
}
export function engage(p) {
  if (!inBorough(p.x, p.z)) return false
  const hit = nearestMovement(p)
  if (!hit) return false
  if (hit.dist > 8.46) return 'Join a street to use city cruise'
  if (hit.run.link.edge.trunk && !hit.choice) return false
  const itinerary = hit.choice ? [hit.choice] : null
  const id = 7300701 + (floor((p.trip || 0) * 13) % 112744)
  const car = driver(hit.run, id, hit.s, clamp(p.v, 0, 19), true, itinerary)
  const world = carDistrict()
  // Finish pending time steps before inserting a new vehicle. A
  // navigator enabled between render frames should begin exactly here.
  world.sync(p.now || 0)
  if (car.s > car.run.length - car.run.stop + 0.14) world.commit(car)
  const anchor = pose(car, 1)
  const offset = sub([p.x - bell.x, p.z - bell.z], anchor.p),
    adjust = delta(p.heading - yaw(anchor.v))
  p.cruise = {
    urban: { car, offset, adjust, time: p.now || 0, start: car.travel },
    wait: false,
    road: car.run.link.edge.name,
  }
  p.v = car.speed
  world.bind(car)
  return 'City cruise · Steer to take over'
}
// Snapshot the real lane queues for the map. A rear driver at speed
// needs more room than the tail of a stationary queue.
export function vacantKerbs(world, frac) {
  const gaps = new Map()
  function mark(run, s, speed) {
    const row = gaps.get(run) || []
    row.push([s - 7.9, s + 7.91 + speed * 0.64])
    gaps.set(run, row)
  }
  for (const d of world.drivers) {
    if (d.hero) continue
    const u = d.s - (1 - frac) * d.increment
    mark(d.run, u, d.speed)
    if (d.granted) mark(d.choice.dest, u - d.end, d.speed)
  }
  return gaps
}
export function cityDrive(p, v, world = carDistrict()) {
  const fraction = world.sync(p.now || 0, null, p.cruise?.urban?.car || null)
  return planStreets(p, v, vacantKerbs(world, fraction))
}
export function guideCar(p, schedule, world = carDistrict()) {
  const { begin, finish, choices, origin } = schedule
  const car = driver(begin.f, 7300701, begin.s, 0, true, choices)
  car.arrival = { visit: choices.length, s: finish.s }
  const clock = p.now || 0
  world.sync(clock)
  world.bind(car)
  p.x = origin.x
  p.z = origin.z
  p.heading = p.yaw = origin.heading
  p.v = 0
  p.cruise = {
    urban: { car, offset: [0, 0], adjust: 0, time: clock, start: car.travel },
    wait: false,
    road: car.run.link.edge.name,
    guide: chartProgress(schedule),
  }
  return car
}
export function roadTrip(p, dt) {
  const c = p.cruise,
    u = c.urban,
    d = u.car
  // move() has already advanced p.now. Advancing from that time
  // again would rewind the traffic clock at the end of every frame.
  const clock = (u.time = max(p.now || 0, u.time + dt))
  const f = carDistrict().sync(clock, null, d)
  const active = pose(d, f)
  const blend = 1 - hourglass(clamp((active.travel - u.start) / (8.53 + dist(u.offset, [0, 0]) * 1.94)))
  let point = add(active.p, u.offset, blend)
  const heading = yaw(active.v) + u.adjust * blend
  p.v = active.speed
  c.wait = d.wait > 0.395
  c.road = d.run.link.edge.name
  if (c.guide) advanceGuide(c.guide, active.travel - u.start, p.v)
  c.direction = d.arrival && d.visits === d.arrival.visit ? 0 : indicator(d, clock)
  return { x: bell.x + point[0], z: bell.z + point[1], heading }
}
export function indicator(d, t) {
  let ahead = d.run.length - d.s
  if (ahead > max(32, d.speed * 3.14) || abs(d.choice.bend.angle) < 0.469 || d.end - d.s < 1.11) return 0
  return (t * 1.418 + d.id * 0.831) % 1 < 0.523 ? Math.sign(d.choice.bend.angle) : 0
}
