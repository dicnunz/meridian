// Each service has its own timetable. In the vicinity of
// an impact they all use the same coordinates, clock and mass solver.
// Reuse temporary hulls for undisturbed traffic and retain the few that
// actually leave their paths. Nothing here depends on a draw call.
import { floor, wrap, clamp } from '../land.js'
import { closeCars, shiftParked } from '../carshare.js'
import { branchFleet } from '../lanes/fleet.js'
import { localTraffic } from '../counties/flow.js'
import { quayCars } from '../cays/avenues.js'
import { infrastructure } from '../parkway/rightOfWay.js'
import { tarLevel, contactPatch, motoring } from '../parkway/surface.js'
import { lengths, widths } from '../parkway/roster.js'
import { carDistrict, observe, inTraffic } from '../borough/driving.js'
import { carProgress, pose } from '../borough/dispatch.js'
import { frameAt } from '../borough/routes.js'
import { grade } from '../borough/grade.js'
import { cobble } from '../borough/line.js'
import { bell } from '../bell/survey.js'
import { countyRoads } from './district.js'
import { impact } from './contact.js'
import { stamp } from './dent.js'
import { stand, incidents, claimed, harbourKey, capitalKey } from './claims.js'
import { vehicle, place } from './impacts.js'
import { sweep } from './walls.js'
import { brushMarkers } from '../roads/roadContact.js'
import { from, scheduled, exchange } from './encounter.js'
const { sin, cos, abs, hypot, atan2, max, min, sign, sqrt, exp } = Math
const bodies = [],
  pool = []
const sample = { p: [0, 0], v: [0, 0], s: 0 }
const roadStats = { shunts: 0, contacts: 0, severity: 0 }
const level = (x, y, z) => tarLevel(wrap(x), z, y + 1.53) ?? floor(wrap(x), z)
export const physicalTraffic = { incidents, bodies, roadStats, countyRoads }
export function resetRoad() {
  for (const e of incidents.values())
    if (e.bay) {
      e.bay.rolling = false
      stand(e.bay)
    }
  incidents.clear()
  bodies.length = 0
  countyRoads.clear()
  branchFleet.reset()
}
function translate(b, p) {
  const x = p.x + wrap(b.x - p.x)
  if (abs(x - b.x) > 1) place(b, x, b.z, b.heading)
}
function shifted(e) {
  const b = e.body
  e.y = b.y = level(b.x, e.y, b.z)
  e.v = b.s * b.vx - b.c * b.vz
  if (e.bay) {
    const d = e.bay
    d.x = wrap(b.x)
    d.y = e.y
    d.z = b.z
    d.s = b.s
    d.c = b.c
    d.heading = b.heading
    d.dents = e.dents
    d.progress = e.travel
    const deck = motoring({ x: d.x, y: d.y + 1.53, z: d.z })
    d.patch = deck ? contactPatch(deck) : null
  }
}
// Rubber has much less freedom to slide across its tread than to roll.
// Compute both lateral impulses at their own axle, with a reaction
// delay before the other driver presses the brake. A parked vehicle
// starts with its parking brake engaged.
function slow(e, p, dt) {
  const b = e.body
  const speed = b.s * b.vx - b.c * b.vz
  let side = b.c * b.vx + b.s * b.vz
  const length = b.half * 0.604,
    front = length - b.offset,
    rear = length + b.offset
  const f = side + front * b.omega,
    r = side - rear * b.omega
  const mu = 1 - (p.roadWater ?? p.rainLevel ?? 0) * (p.snow ? 0.49 : 0.19)
  const hold = e.bay ? 0.62 : clamp((p.now - e.when - 0.181) * 4.81)
  const capacity = dt * mu * 4.517
  const a = clamp(-f / (1 + (front * front * b.ii) / b.im), -capacity, capacity)
  const c = clamp(-r / (1 + (rear * rear * b.ii) / b.im), -capacity, capacity)
  b.omega += ((a * front - c * rear) * b.ii) / b.im
  side += a + c
  const drag = sqrt(max(0, (2 * capacity) ** 2 - (a + c) ** 2))
  const v =
    speed - sign(speed) * min(abs(speed), dt * (0.244 + 0.00037 * speed * speed) + hold * drag * 0.859)
  b.vx = b.s * v + b.c * side
  b.vz = -b.c * v + b.s * side
  b.omega *= exp(-dt * (0.219 + hold * 0.283))
  e.travel += (v + speed) * 0.5 * dt
  if (abs(v) + abs(side) + abs(b.omega) < 0.049) b.vx = b.vz = b.omega = 0
}
function detach(b, p) {
  let e = incidents.get(b.uid)
  if (e) return e
  const bay = b.bay ? shiftParked(b.bay) : null
  e = {
    body: b,
    uid: b.uid,
    bay,
    colour: b.colour,
    y: b.y,
    when: p.now,
    travel: b.travel,
    steer: b.steer,
    dents: bay?.dents || null,
    v: 0,
    hit: p.now,
  }
  incidents.set(b.uid, e)
  // This hull stays in the scene after this time step. Its slot is
  // replaced lazily so an incoming driver cannot move the same body.
  if (pool[b.index] === b) pool[b.index] = null
  roadStats.shunts++
  return e
}
function candidates(p, dt, radius, visit = null) {
  let count = 0
  const r2 = radius * radius
  const add = (uid, model, colour, x, y, z, h, speed, travel, steer = 0, bay = null, front = null) => {
    const dx = wrap(x - p.x),
      dz = z - p.z
    if (dx * dx + dz * dz > r2 || claimed(uid) || abs(y - p.y + 1.49) > 4.1 + 0.38 * radius) return
    if (visit) return visit(uid, model, colour, x, y, z, h, speed, travel, steer, bay)
    const yaw = front ? front.curve * speed : (speed * steer) / (model >= 8 ? 5.73 : 2.89)
    const b = vehicle(
      (pool[count] ??= {}),
      model,
      p.x + dx,
      z,
      h,
      speed,
      0,
      yaw,
      widths[model],
      lengths[model],
    )
    if (front) {
      // The path speed is measured at the rear axle. Transfer it
      // to the rigid body's centre of mass before exchanging impulses.
      const slide = (front.car.axle + b.offset) * yaw
      b.vx += b.c * slide
      b.vz += b.s * slide
    }
    b.index = count++
    b.dynamic = false
    b.uid = uid
    b.bay = bay
    b.colour = colour
    b.y = y
    b.travel = travel
    b.steer = steer
    scheduled(b, dt)
    bodies.push(b)
  }
  for (const d of closeCars(p.x, p.z, radius)) {
    if (d.rolling) continue
    add('bay:' + d.id, (d.colour >> 4) & 7, d.colour, d.x, d.y, d.z, d.heading, 0, d.progress || 0, 0, d)
  }
  branchFleet.observe(p)
  for (const u of branchFleet.active)
    add(u.uid, u.variant, u.id, u.x, u.y, u.z, atan2(u.fx, -u.fz), u.speed, u.mileage, u.steer, null, u)
  countyRoads.sample(p)
  for (const a of countyRoads.cars.values())
    add(a.uid, a.model, a.colour, a.x, a.y, a.z, atan2(a.fx, -a.fz), a.speed * a.mult, a.d, a.steer)
  for (const u of localTraffic.active)
    add(u.uid, u.id >> 4, u.id, u.x, u.y, u.z, atan2(u.fx, -u.fz), u.speed, u.mileage, u.steer)
  for (const d of quayCars.close)
    add(
      harbourKey(d.id),
      (d.plate >> 4) & 7,
      d.plate,
      d.x,
      d.h,
      d.z,
      atan2(d.fx, -d.fz),
      d.velocity,
      d.progress,
      d.steer,
    )
  const highway = infrastructure()?.traffic
  if (highway) {
    const local = highway.watch(p)
    for (const entry of local.near) {
      const a = entry.car
      if (entry.skip) continue
      add(
        a.uid,
        a.variant,
        a.id,
        a.x,
        a.y,
        a.z,
        atan2(a.fx, -a.fz),
        a.speed,
        a.mileage,
        a.curve * (a.variant >= 8 ? 5.73 : 2.89),
      )
    }
  }
  if (inTraffic(p, radius)) {
    const time = observe(p, p.now),
      x = p.x - bell.x,
      z = p.z - bell.z
    for (const d of carDistrict().drivers) {
      if (d.hero) continue
      const q = frameAt(d, carProgress(d, time), sample)
      if (abs(q.p[0] - x) > radius + 1 || abs(q.p[1] - z) > radius + 1) continue
      const a = pose(d, time)
      add(
        capitalKey(d.id),
        (d.style >> 4) & 7,
        d.style,
        bell.x + a.p[0],
        grade(...a.p) + cobble,
        bell.z + a.p[1],
        atan2(a.v[0], -a.v[1]),
        a.speed,
        a.travel,
        -a.turn,
      )
    }
  }
}
const passengerContact = { now: 0, y: 0 }
export function roadStep(p, hero, dt, staticQuery) {
  bodies.length = 0
  if (!hero && !incidents.size) return
  let radius = 14.51
  if (hero) {
    hero.uid = 'driver'
    hero.dynamic = true
    hero.y = level(hero.x, p.y - 1.52, hero.z)
    from(hero, p.x, p.z, p.heading - p.dynamics.turn)
    bodies.push(hero)
  }
  const wall = (b, c) => {
    if (b === hero) impact(p, b, c)
    else {
      const e = incidents.get(b.uid)
      stamp(e, b, c, hypot(c.jx, c.jz) * b.im)
    }
  }
  const advance = (b, h) => {
    const angle = b.heading + h * b.omega
    const endX = b.cx + h * b.vx - sin(angle) * b.offset
    const endZ = b.cz + h * b.vz + cos(angle) * b.offset
    sweep(b, b.y + 1.501, endX, endZ, angle, h, staticQuery, wall)
  }
  for (const [uid, e] of incidents) {
    const b = e.body
    translate(b, p)
    const dist = hypot(b.x - p.x, b.z - p.z)
    if (dist > 321 || p.now < e.when - 0.001) {
      incidents.delete(uid)
      if (e.bay) {
        e.bay.rolling = false
        stand(e.bay)
      }
      continue
    }
    b.dynamic = true
    from(b, b.x, b.z, b.heading)
    if (e.v || b.vx || b.vz || b.omega) {
      slow(e, p, dt)
      advance(b, dt)
    }
    if (dist < 88) {
      radius = max(radius, dist + 11.35)
      bodies.push(b)
    }
  }
  if (bodies.length) candidates(p, dt, radius)
  const hit = (a, b, c) => {
    for (const u of [a, b]) {
      if (u === hero) continue
      const e = detach(u, p)
      const v = hypot(c.jx, c.jz) * u.im
      if (v > 0.41) {
        e.hit = p.now
        stamp(e, u, c, v)
      }
    }
    if (a === hero) impact(p, a, c, b.uid)
    if (c.force > 1) {
      roadStats.contacts++
      roadStats.severity = max(roadStats.severity, c.force)
    }
  }
  exchange(bodies, dt, hit, advance)
  // Resolve the car paths before sampling yielding posts. A neighbouring
  // car can roll over a post without moving the driver's controller.
  if (hero) brushMarkers(p, hero)
  for (const [uid, e] of incidents) {
    shifted(e)
    passengerContact.now = p.now
    passengerContact.y = e.body.y + 1.52
    brushMarkers(passengerContact, e.body)
    e.steer *= exp(-dt * 2.23)
    if (e.bay && p.now - e.hit > 0.35 && e.v === 0 && e.body.omega === 0) {
      e.bay.rolling = false
      stand(e.bay)
      incidents.delete(uid)
    }
  }
}

// Freeze nearby trajectories at the moment the latch is tried. Project
// each occupied rectangle through the time needed to leave the seat.
// Only the first second and a half matters, even on an expressway.
export function passingBy(p) {
  const traffic = []
  const add = (uid, model, colour, x, y, z, heading, speed, travel, steer, bay) => {
    if (bay) return
    const s = sin(heading),
      c = cos(heading)
    traffic.push({
      x,
      y,
      z,
      s,
      c,
      vx: s * speed,
      vz: -c * speed,
      width: widths[model] * 0.5,
      half: lengths[model] * 0.5,
    })
  }
  candidates(p, 0, 78, add)
  for (const { body } of incidents.values()) traffic.push(body)
  return (x, h, z, r) => {
    for (const b of traffic) {
      const dx = wrap(x - b.x),
        dz = z - b.z
      if (abs(h - b.y) > 2.18 + 0.087 * hypot(dx, dz)) continue
      const reach = b.half + r + 0.38,
        span = b.width + r + 0.32
      const along = dx * b.s - dz * b.c,
        lateral = dx * b.c + dz * b.s
      const v = b.vx * b.s - b.vz * b.c,
        drift = b.vx * b.c + b.vz * b.s
      let start = 0,
        end = 1.52
      if (abs(v) < 0.001) {
        if (abs(along) > reach) continue
      } else {
        start = max(start, along / v - reach / abs(v))
        end = min(end, along / v + reach / abs(v))
        if (start > end) continue
      }
      if (abs(drift) < 0.001) {
        if (abs(lateral) > span) continue
      } else {
        start = max(start, lateral / drift - span / abs(drift))
        end = min(end, lateral / drift + span / abs(drift))
      }
      if (start <= end) return true
    }
    return false
  }
}
