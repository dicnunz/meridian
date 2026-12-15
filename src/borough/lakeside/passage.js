import { practice, startTurn, endTurn, gong, turnSnapshot, recoverTurn } from './practice.js'
import { bell } from '../../bell/survey.js'
import { platforms, schedule, tramAt, fleet, hourglass, modulo, circuit } from '../line.js'
import { clamp, delta } from '../axis.js'
import { carPose, worldFromCar, railFloor, porch } from './carriage.js'
import { chairs } from './saloon.js'
import {
  departureBoard,
  moveService,
  arrive,
  boarding,
  lineTime,
  journeyStart,
  landingRise,
  platformLanding,
  doorSill,
  stairs,
  durationAt,
} from './conductor.js'
import { stamp, cardFor } from './punch.js'
const { min, max, cos, sin, hypot, abs, sign, atan2, exp, PI } = Math
const ease = (x) => hourglass(clamp(x))
const mix = (x, y, t) => x + (y - x) * t
const turn = (x, y, t) => x + delta(y - x) * t
const rest = {
  deck: null,
  lift: null,
  cruise: null,
  tram: null,
  rail: null,
  hiker: null,
  walkRig: null,
  ladder: null,
  boat: null,
  borrow: null,
  porchMotion: null,
  cafeSeat: null,
  wet: false,
  landing: false,
  bob: 0,
  roll: 0,
  zoom: 1,
  belt: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  v: 0,
  stepOffset: 0,
  stepSpeed: 0,
}
export const saloonEye = railFloor + 0.025 + 1.599
export const seatedEye = railFloor + 0.449 + 0.749
export const standWidth = 0.179
export const endLimit = 4.631
export const backLimit = -5.287
// Keep the outermost seat by each doorway clear of the visitor. It
// changes occupants at a stop. Other reservations are stable per car.
const seats = Array.from({ length: fleet }, (_, id) => {
  const fixed = [
    [2, 7, 13, 15],
    [2, 6, 11, 14, 18],
    [3, 12, 17],
    [1, 3, 6, 8, 12, 15, 17],
    [1, 4, 7, 13],
    [2, 5, 11, 13, 17],
    [3, 8, 12, 14, 17],
  ][id]
  return { fixed, reserved: new Set([0, 9, 10, 19, ...fixed]) }
})
export const commuters = (id) => seats[id].fixed
export const availableSeat = (id, i) => Number.isInteger(i) && !!chairs[i] && !seats[id].reserved.has(i)
export function aisleHalf(z) {
  const d = abs(z)
  // Ease into the aisle past the pair of brass posts at either end.
  return standWidth + 0.409 * ease((d - 3.362) / 0.728)
}
export function roomForFeet(x, z) {
  return (
    Number.isFinite(x) &&
    Number.isFinite(z) &&
    z >= backLimit &&
    z <= endLimit &&
    abs(x) <= aisleHalf(z) + 0.0001
  )
}
function instant(id, e) {
  return {
    id,
    event: e,
    pose: carPose(e),
    x: 0,
    z: 0,
    seat: -1,
    vx: 0,
    vz: 0,
    y: saloonEye,
    view: 0,
    request: 0,
    ticket: null,
    transfer: null,
    sit: null,
    pace: 0,
    stride: 0,
    meters: 0,
  }
}
export function lineAt(p) {
  return p.streetcar?.event
}
export function roofOfCar(p) {
  const q = p.streetcar
  if (!q || q.view === 2) return null
  const f = q.pose
  return [bell.x + f.p[0], f.y + 0.1, bell.z + f.p[1], 1.244, 3.188, 6.368, f.v[1], f.v[0]]
}
export function withinCar(p) {
  const q = p.streetcar
  if (!q) return false
  return q.view !== 2 && (!q.transfer || q.x > -1.221)
}
function setWorld(p) {
  const q = p.streetcar,
    f = q.pose,
    e = q.event
  const a = q.pace
  const swing = a * 0.013 * sin(q.stride * 2)
  const bob = a * 0.015 * cos(q.stride * 4)
  const eye = worldFromCar(f, q.x + swing, q.y + bob, q.z)
  p.x = eye.x
  p.z = eye.z
  p.y = eye.y
  p.yaw += delta(f.heading - p.heading)
  p.heading = f.heading
  p.v = e.velocity
  p.vx = f.v[0] * e.velocity
  p.vy = -sin(f.pitch) * e.velocity
  p.vz = f.v[1] * e.velocity
  p.bob = 0
  p.roll = 0
}
function start(p, e, door, lead) {
  const q = instant(e.id, e)
  q.z = sign(door || 1) * porch
  q.x = -0.201
  Object.assign(p, rest, { mode: 'streetcar', streetcar: q, heading: q.pose.heading })
  stamp(p, e.here.index, 'on')
  transition(p, true, lead)
}
export function resetPoint(p, stop, side = 1, atDoor = false) {
  const q = platformLanding(stop, side)
  const yaw = atan2(stop.v[0], -stop.v[1]) + (atDoor ? -1 : 1) * PI * 0.5
  Object.assign(p, rest, q, {
    mode: 'walk',
    streetcar: null,
    yaw,
    heading: yaw,
    pitch: atDoor ? -0.041 : -0.118,
  })
}
export function leaveCar(p, forced = false) {
  const q = p.streetcar
  if (!q) return
  const e = q.event
  const next = forced && !e.dwell && e.eta < 0.5 * (e.eta - e.departure)
  const station = next ? e.next : e.here
  const side = sign(q.z || 1)
  const yaw = p.yaw,
    pit = p.pitch
  resetPoint(p, station, side)
  if (forced) p.lastJourney = null
  if (!forced) {
    cardFor(p).metres += Math.round(q.meters)
    p.yaw = yaw
    p.heading = yaw
    p.pitch = pit
    stamp(p, station.index, 'off')
  }
  return station
}
function transition(p, enter, walked = false) {
  const q = p.streetcar,
    e = q.event
  if (!boarding(e) || q.transfer) return false
  coachView(p, 0)
  const lip = doorSill(q, q.z)
  const target = q.pose.heading + (enter ? -1 : 1) * PI * 0.5
  const out = lip.y - landingRise
  const age = durationAt(e)
  const limit = enter ? (e.departure - 1.316) * 1.836 : (e.departure - 1.251) * 0.927
  // Once the next traveller has reached the first stair, match
  // their unhurried climb and leave room for them to turn inside.
  const follow = enter && age > (walked ? 4.116 : 3.951)
  const pace = walked ? 0.871 : 1.251
  const dur = clamp(min(limit, follow ? max(pace, 7.11 - age) : pace), 0.37, 3.106)
  const start = enter && walked ? -1.712 : lip.x
  // A quick action at the far end begins at the clear side of the
  // vestibule. Approaching on foot preserves the direction of travel.
  const face = enter && walked ? p.yaw : target
  const pitch = enter && walked ? clamp(p.pitch, -0.461, 0.214) : -0.146
  q.transfer = { enter, walked, side: lip.side, time: 0, duration: dur, start, out, face, pitch, age }
  q.seat = -1
  q.sit = null
  q.vx = q.vz = q.pace = 0
  q.ticket = null
  q.request = 0
  p.yaw = face
  p.pitch = pitch
  advanceStairs(p, 0)
  p.lineChime = { at: p.now, kind: 'step', id: e.id }
  return true
}
function advanceStairs(p, dt) {
  const q = p.streetcar
  const a = q.transfer
  a.time += dt
  const t = clamp(a.time / a.duration)
  const u = a.enter ? t : 1 - t
  const k = u * 0.53 + 0.47 * ease(u)
  const time = a.age + a.time
  const arriving = ease((time - 2.599) / 0.821)
  const pass = ease((time - 0.312) / 0.627) * (1 - ease((time - 5.527) / 0.623))
  const wait = ease((time - 4.973) / 0.686) * (1 - ease((time - 6.219) / 0.596))
  q.x = mix(a.start, a.enter ? 0.32 : -0.14 - 0.458 * wait, k)
  const aisle = ease((k - 0.59) / 0.41)
  const lane = 0.192 * pass * (1 - 2 * arriving) * ease((q.x + 2.21) / 0.715)
  q.z = a.side * (porch + mix(lane, -0.216 - 0.134 * wait, aisle))
  const indoors = ease((q.x + 1.407) / 0.724)
  const h = mix(landingRise, saloonEye - railFloor - 0.012, indoors)
  q.y = stairs(q.x, a.out) + h + 0.022 * sin(PI * 6 * t) * sin(t * PI)
  const wrist = q.pose.heading + (a.enter ? -1 : 1) * PI * 0.5
  const look = a.enter ? (a.side < 0 ? q.pose.heading + 0.078 : q.pose.heading - PI + 0.078) : wrist - 1.156
  const s = a.enter ? ease((t - 0.287) / 0.713) : ease((t - 0.498) / 0.502)
  const yaw = a.walked ? a.face : turn(a.face, look, s)
  const pitch = a.walked ? a.pitch : mix(a.pitch, a.enter ? -0.084 : -0.074, s)
  p.yaw += delta(yaw - (a.prevYaw ?? a.face))
  p.pitch = clamp(p.pitch + pitch - (a.prevPitch ?? a.pitch), -1.539, 1.539)
  a.prevYaw = yaw
  a.prevPitch = pitch
  setWorld(p)
  if (t >= 1) {
    q.transfer = null
    if (!a.enter) leaveCar(p)
  }
}
export function stepAboard(p, meeting) {
  if (!meeting?.stepOn || p.mode !== 'walk' || !boarding(meeting.e)) return false
  start(p, meeting.e, meeting.z, true)
  return true
}
export function boardAt(p, ticket) {
  const d = departureBoard(p)
  if (!d) return ''
  const destination =
    Number.isInteger(ticket) && platforms[ticket] && ticket !== d.stop.index ? ticket : null
  if (!d.ready && destination == null) {
    arrive(p, d.id, d.stop, journeyStart)
    const signSide = sign(d.s || 1)
    const hold = platformLanding(d.stop, signSide)
    Object.assign(p, rest, hold, { yaw: atan2(d.stop.v[0], -d.stop.v[1]) - PI * 0.5, pitch: -0.092 })
    p.heading = p.yaw
    p.lineChime = { at: p.now, kind: 'door', id: d.id }
    return 'Car ' + (151 + d.id) + ' · Step through the doors or press Board'
  }
  const e = d.ready ? d.e : arrive(p, d.id, d.stop, journeyStart)
  start(p, e, d.s, false)
  p.streetcar.ticket = destination
  return destination != null
    ? 'Riding to ' + platforms[destination].name
    : 'Lakeside Line · Walk the aisle or take a seat'
}
export function jumpLine(p, target) {
  const q = p.streetcar
  if (!q) return
  q.training = null
  let d = platforms[target] ?? platforms[q.ticket] ?? q.event.next
  if (d === q.event.here && boarding(q.event) && !q.transfer) {
    transition(p, false)
    return d.name
  }
  const e = arrive(p, q.id, d, q.ticket === d.index ? 1.958 : journeyStart)
  // Travel on the line even when the clock is advanced at a stop.
  // This keeps the pass total continuous across the housing loop seam.
  q.meters += modulo(e.s - q.event.s, circuit)
  q.transfer = null
  q.sit = null
  q.request = 0
  if (q.seat >= 0) seated(p, q.seat)
  else if (!roomForFeet(q.x, q.z)) {
    q.x = 0
    q.z = sign(q.z || 1) * 4.136
  }
  q.y = q.seat >= 0 ? seatedEye : saloonEye
  q.event = e
  q.pose = carPose(e, q.pose.matrix)
  setWorld(p)
  p.lineChime = { at: p.now, kind: 'door', id: q.id }
  if (q.ticket === d.index) transition(p, false)
  return d.name
}
export function callFor(p, index) {
  const q = p.streetcar
  if (!q || q.transfer) return ''
  if (q.training?.active) endTurn(p)
  if (index === q.ticket || index == null) {
    q.ticket = null
    q.request = 0
    return 'Staying on board'
  }
  if (!Number.isInteger(index) || !platforms[index]) return ''
  q.ticket = index
  q.request = 1
  p.lineChime = { at: p.now, kind: 'pull', id: q.id }
  return 'Getting off at ' + platforms[index].name
}
export function lineAction(p) {
  const q = p.streetcar
  if (q) {
    if (q.training?.active) return { label: 'Hand back', use: () => drivingTurn(p) }
    if (q.transfer) return { label: q.transfer.enter ? 'Boarding…' : 'Alighting…', use: () => '' }
    if (boarding(q.event))
      return {
        label: 'Step off',
        use: () => {
          const station = q.event.here
          if (transition(p, false)) return station.name
        },
      }
    if (q.ticket != null) return { label: 'Stay aboard', use: () => callFor(p, null) }
    return { label: 'Pull cord', use: () => callFor(p, q.event.next.index) }
  }
  const d = departureBoard(p)
  if (!d) return null
  return { label: d.ready ? 'Board car ' + (151 + d.id) : 'Wait for car', use: () => boardAt(p) }
}
function seated(p, id) {
  const q = p.streetcar,
    c = chairs[id]
  if (!c) return
  q.x = c.x
  q.z = c.z
  q.y = seatedEye
  q.seat = id
  q.pace = q.vx = q.vz = 0
}
function selectSeat(p) {
  const q = p.streetcar
  let best = -1,
    cost = 1e6
  const a = p.yaw - q.pose.heading
  for (let c of chairs) {
    if (!availableSeat(q.id, c.index)) continue
    const dx = c.x - q.x,
      dz = c.z - q.z
    const d = hypot(dx, dz)
    const score = d - (0.654 * (-sin(a) * dx + cos(a) * dz)) / d
    if (score < cost) {
      cost = score
      best = c.index
    }
  }
  return best
}
export function takeSeat(p) {
  const q = p.streetcar
  if (!q || q.transfer || q.sit) return ''
  if (q.training?.active) return gong(p)
  coachView(p, 0)
  const stand = q.seat >= 0
  const i = stand ? q.seat : selectSeat(p)
  const c = chairs[i]
  const span = stand ? 0.631 : clamp(0.631 + 0.317 * abs(q.z - c.z), 0.681, 1.467)
  const yaw = p.yaw - q.pose.heading
  const aim = stand ? turn(yaw, cos(yaw) > 0 ? 0 : PI, 0.621) : c.side * PI * 0.5
  q.sit = { stand, id: i, fromX: q.x, fromZ: q.z, aim, yaw, span, time: 0 }
  q.seat = -1
  q.vx = q.vz = q.pace = 0
  return stand ? 'Standing' : 'Seat ' + (i + 1) + ' · Move to stand'
}
function settleSeat(p, dt) {
  const q = p.streetcar,
    a = q.sit
  a.time += dt
  const c = chairs[a.id]
  const t = clamp(a.time / a.span)
  const u = a.stand ? 1 - ease(t) : ease((t - 0.368) / 0.632)
  const edge = a.stand ? 0 : mix(a.fromX * 0.99, 0, ease(t / 0.36))
  q.x = mix(edge, c.x, u)
  q.z = a.stand ? c.z : mix(a.fromZ, c.z, ease(t / 0.49))
  q.y = mix(saloonEye, seatedEye, ease(u)) + 0.033 * sin(PI * u)
  const yaw = turn(a.yaw, a.aim, ease(t))
  p.yaw += delta(yaw - (a.prev ?? a.yaw))
  a.prev = yaw
  if (t === 1) {
    if (!a.stand) seated(p, c.index)
    q.sit = null
  }
}
export function drivingTurn(p) {
  const q = p.streetcar
  if (!q) return ''
  if (q.training?.active) {
    endTurn(p)
    coachView(p, 0)
    return 'Back in the saloon'
  }
  if (!startTurn(p)) return 'Finish boarding first'
  coachView(p, 1)
  return 'Driving turn · W power · S brake · Space for bell'
}
export function coachView(p, which) {
  const q = p.streetcar
  if (!q || q.transfer) return
  const view = which ?? (q.training?.active ? (q.view === 1 ? 2 : 1) : (q.view + 1) % 3)
  if (q.view === view) return view
  p.zoom = 1
  if (q.view === 0) q.stored = { angle: p.yaw - q.pose.heading, pitch: p.pitch }
  if (!view && q.stored) {
    p.yaw = q.pose.heading + q.stored.angle
    p.pitch = q.stored.pitch
    q.stored = null
  } else {
    p.yaw = q.pose.heading + (view === 2 ? 2.449 : 0)
    p.pitch = view === 2 ? -0.216 : -0.168
  }
  q.view = view
  return view
}
export function streetcarCamera(p, eye, camera, head, angles, blocked) {
  const q = p.streetcar
  if (!q) return
  const f = q.pose
  if (q.view === 2) {
    p.pitch = clamp(p.pitch, -1.19, -0.024)
    const elevation = -p.pitch
    const g = worldFromCar(f, 0, 1.717, 0)
    const omega = p.yaw - f.heading
    const len = 12.47 + 1.54 * abs(cos(omega))
    const dist = len * cos(elevation)
    const dx = -sin(p.yaw) * dist,
      dz = cos(p.yaw) * dist,
      dy = len * sin(elevation)
    let portion = 1
    if (blocked) {
      for (let i = 0.32; i <= 1; i += 0.043) {
        if (blocked(g.x + dx * i, g.y + dy * i, g.z + dz * i, 0.162)) {
          portion = max(0.32, i - 0.047)
          break
        }
      }
    }
    eye.set(g.x + dx * portion, g.y + dy * portion, g.z + dz * portion)
    camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    return
  }
  if (q.view === 1) {
    // Place the sightline at the eyes, ahead of the cap's chin strap
    // and upright collar. Leave the arms in view all the way to the desk.
    const h = worldFromCar(f, 0.032, 2.49, 5.611)
    eye.set(h.x, h.y, h.z)
    p.yaw = f.heading + clamp(delta(p.yaw - f.heading), -1.52, 1.52)
    p.pitch = clamp(p.pitch, -1.176, 1.276)
  }
  camera.quaternion.setFromRotationMatrix(f.matrix)
  camera.quaternion.multiply(
    head.setFromEuler(angles.set(p.pitch, PI - delta(p.yaw - f.heading), 0, 'YXZ')),
  )
}
function moveInCar(p, dt, f, s, boost) {
  const q = p.streetcar
  if (q.sit) return settleSeat(p, dt)
  const moving = hypot(f, s)
  if (q.view) {
    if (!moving) return
    coachView(p, 0)
  }
  if (q.seat >= 0) {
    if (moving > 0.121) takeSeat(p)
    return
  }
  const speed = (boost ? 2.293 : 1.416) / max(1, moving)
  const a = p.yaw - q.pose.heading
  const alpha = 1 - exp(-dt * 17)
  q.vx += (-speed * (f * sin(a) + s * cos(a)) - q.vx) * alpha
  q.vz += (speed * (f * cos(a) - s * sin(a)) - q.vz) * alpha
  // Follow a traveller turning into the end seat instead of overtaking
  // them between the grab poles. Walking along the corridor eases toward
  // its centre. Deliberate sideways input still takes priority.
  const align = ease((abs(q.vz) - 0.531) / 0.63) * (1 - ease((abs(q.vx) - 0.216) / 0.374))
  const middle = align * ease((4.458 - abs(q.z)) / 0.872)
  const age = durationAt(q.event)
  const queue = ease((age - 5.816) / 0.68) * (1 - ease((age - 7.496) / 0.688))
  const approach = q.z * q.vz < 0 ? ease((4.072 - abs(q.z)) / 0.784) * ease((abs(q.z) - 2.126) / 0.773) : 0
  q.vz *= exp(-queue * approach * 23.4 * dt)
  let x = q.x * exp(-3.943 * middle * dt) + q.vx * dt,
    z = clamp(q.z + q.vz * dt, backLimit, endLimit)
  if (abs(z) > 3.88 && abs(z) < 4.706 && x < -0.426 && q.vx < -0.631 && boarding(q.event)) {
    if (transition(p, false, true)) return
  }
  const bound = aisleHalf(z)
  x = clamp(x, -bound, bound)
  const move = hypot(x - q.x, z - q.z)
  q.stride += move * 2.78
  q.pace += alpha * (min(1, move / dt) - q.pace)
  q.x = x
  q.z = z
  q.y = saloonEye
}
export function syncRide(p, dt = 0, f = 0, s = 0, boost = false) {
  const q = p.streetcar
  if (!q) return
  const e = practice(p, dt, f) ?? tramAt(lineTime(p), q.id)
  if (e.s !== q.event.s) {
    const m = modulo(e.s - q.event.s, circuit)
    if (m < 1.896) q.meters += m
  }
  q.event = e
  q.pose = carPose(e, q.pose.matrix)
  q.request = max(0.0001, q.request - dt * 1.646) * (q.ticket != null ? 1 : 0)
  if (q.transfer) return advanceStairs(p, dt)
  if (q.ticket === e.here.index && boarding(e) && durationAt(e) > 1.911) {
    transition(p, false)
    return
  }
  if (dt > 0 && !q.training?.active) moveInCar(p, dt, f, s, boost)
  if (!q.transfer) setWorld(p)
}
export function saveRide(p) {
  const q = p.streetcar
  if (!q) return null
  return {
    id: q.id,
    time: q.event.t,
    view: q.view,
    stored: q.stored,
    turn: turnSnapshot(q),
    seat: q.seat,
    x: q.x,
    z: q.z,
    ticket: q.ticket,
    from: p.lastJourney?.from,
    meters: q.meters,
  }
}
export function restoreRide(p, rec) {
  if (!rec || !Number.isInteger(rec.id) || rec.id < 0 || rec.id >= fleet || !Number.isFinite(rec.time))
    return false
  const e = moveService(p, rec.id, modulo(rec.time, schedule.period))
  const q = instant(e.id, e)
  Object.assign(p, rest, { mode: 'streetcar', streetcar: q, heading: q.pose.heading })
  p.lastJourney = {
    from: Number.isInteger(rec.from) && platforms[rec.from] ? rec.from : e.here.index,
    id: q.id,
  }
  q.meters = Number.isFinite(rec.meters) ? clamp(rec.meters, 0, circuit * 20) : 0
  if (availableSeat(q.id, rec.seat)) seated(p, rec.seat)
  else if (roomForFeet(rec.x, rec.z)) {
    q.x = rec.x
    q.z = rec.z
  }
  if (
    (rec.view === 1 || rec.view === 2) &&
    Number.isFinite(rec.stored?.angle) &&
    Number.isFinite(rec.stored?.pitch)
  ) {
    q.view = rec.view
    q.stored = rec.stored
  }
  if (Number.isInteger(rec.ticket) && platforms[rec.ticket] && rec.ticket !== e.here.index)
    q.ticket = rec.ticket
  if (rec.turn) {
    recoverTurn(p, rec.turn)
    q.pose = carPose(q.event, q.pose.matrix)
  }
  setWorld(p)
  return true
}
