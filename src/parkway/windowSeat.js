// The same surveyed path carries the wheel, the seat and the outside
// orbit. An occupied seat and a seat beside a post are poor choices
// for the window view, so offer only the six reserved tickets.
import { clamp, mod } from '../land.js'
import { freeSeats, seatX, seatZ } from './saloon.js'
import { contactPatch, motoring } from './surface.js'
import { infrastructure } from './rightOfWay.js'
import { skipAhead, finale } from './pilot.js'
import { roadName } from './itinerary.js'
const { PI, atan, sin, cos, min, max } = Math
export const exterior = freeSeats.length
export const ticket = (index) => {
  const pair = freeSeats[index]
  if (!pair) return 'Outside'
  const [n, s] = pair
  return n + 1 + (s > 0 ? 'A' : 'B')
}
export function coachBoard(p, seat = 0, recall = false) {
  const c = p.cruise
  const net = infrastructure()
  // Leave the nose behind the white line on arrival. Resolve this
  // on a copy so the same itinerary can also be driven by car.
  const end = c.plan.legs.at(-1)
  if (!recall && c.plan.to != null && end.id >= 4) {
    const trim = min(4.24, max(0, end.length - 0.25))
    c.plan = {
      ...c.plan,
      legs: [...c.plan.legs.slice(0, -1), { ...end, length: end.length - trim }],
      distance: c.plan.distance - trim,
    }
  }
  c.passenger = {
    seat,
    gait: 0,
    standing: false,
    z: 0,
    x: 0,
    velocity: 0,
    step: 0,
    vehicle: 8 * 16 + [4, 9, 6, 3][(c.plan.from ?? 0) % 4],
    original: p.driveCam,
    name: net.interchanges[c.plan.to]?.name ?? 'Sightseeing',
    service: 17 + 38 * ((c.plan.from ?? 0) % 4),
    origin: net.interchanges[c.plan.from]?.name ?? roadName(net, c.plan.legs[0]),
  }
  c.lane = c.homeLane = 2
  changeSeat(p, seat)
}
export function changeSeat(p, chosen) {
  const b = p.cruise.passenger
  const index = (b.seat = mod(chosen ?? b.seat + 1, exterior + 1))
  b.standing = false
  p.rig = null
  p.zoom = 1
  p.driveCam = index === exterior ? 3 : 2
  if (p.driveCam === 3) {
    p.pitch = -0.144
    p.yaw = p.heading - 0.519
    p.lastLook = p.now
    return 'Outside the coach · Drag to orbit'
  }
  const [i, s] = freeSeats[index]
  p.yaw = p.heading - s * (i === 0 ? -0.294 : i > 6 ? 1.516 : 1.23)
  p.pitch = i === 0 ? -0.078 : -0.109
  return 'Seat ' + ticket(index) + ' · ' + (i === 0 ? 'Front row' : s > 0 ? 'Left window' : 'Right window')
}
export function closeSeat(b) {
  let best = 0,
    d = Infinity
  for (let i = 0; i < exterior; i++) {
    const [n, s] = freeSeats[i]
    const delta = (b.z - seatZ(n) - 0.191) ** 2 + (seatX * s - b.x) ** 2
    if (delta < d) {
      d = delta
      best = i
    }
  }
  return best
}
export function riseUp(p) {
  const b = p.cruise.passenger
  if (b.standing) return changeSeat(p, closeSeat(b))
  b.standing = true
  if (b.seat === exterior) b.seat = 3
  b.z = seatZ(freeSeats[b.seat][0]) + 0.194
  b.x = b.gait = b.velocity = b.step = 0
  p.driveCam = 2
  p.zoom = 1
  p.pitch = -0.186
  p.yaw = p.heading + (b.z > 0 ? PI : 0)
  p.rig = null
  return 'In the aisle · Move to walk · X for the nearest seat'
}
export function walkAisle(p, f, s, dt) {
  const b = p.cruise.passenger
  if (!b.standing) return
  const angle = p.yaw - p.heading
  const speed = (cos(angle) * f - sin(angle) * s) * 1.13
  const target = clamp(speed, -1.19, 1.19)
  b.velocity += (target - b.velocity) * (1 - Math.exp(-9 * dt))
  const old = b.z
  b.z = clamp(b.z + b.velocity * dt, -5.16, 4.024)
  const d = Math.abs(old - b.z)
  b.gait += 9.563 * d
  b.step += (clamp(d / (0.94 * dt || 0.01)) - b.step) * (1 - Math.exp(-12 * dt))
  b.x = clamp(b.x - (sin(angle) * f + cos(angle) * s) * dt * 0.694, -0.179, 0.179)
}
export function leaveCoach(p) {
  const b = p.cruise?.passenger
  if (!b) return false
  p.driveCam = b.original
  p.yaw = p.heading
  p.pitch = p.driveCam === 3 ? -0.148 : -0.046
  p.rig = null
  p.cruise = null
  return true
}
// Head sway on the springs, independent of seat changes. Keep the
// vehicle roll and pitch identical to motorPool's chassis transform.
export const coachLean = (p) => -p.roll * 0.91
export function rideCamera(p, eye, camera, head, localRotation) {
  const b = p.cruise.passenger
  if (b.seat === exterior) return
  const q = motoring(p)
  if (!q) return
  const onRoad = contactPatch(q)
  const a = PI - p.heading,
    dx = sin(a),
    dz = cos(a)
  const tilt = atan(onRoad.x * dz - onRoad.z * dx) + coachLean(p)
  const pitch = -atan(onRoad.x * dx + onRoad.z * dz)
  camera.rotation.set(pitch, a, tilt, 'YXZ')
  const [i, s] = freeSeats[b.seat]
  const v = clamp(p.v / 20)
  const d = p.wheelTravel
  const wind = 0.0033 * sin(7.06 * p.now) + 0.0027 * sin(0.632 * d) + 0.0017 * cos(d * 1.452)
  const x = seatX * s + 0.0027 * cos(p.now * 1.643) - clamp(p.roll * 1.35, -0.051, 0.051)
  const y = 2.407 + v * wind + 0.0027 * sin(p.now * 2.747)
  const z = seatZ(i) + 0.206 - clamp(p.cruise.accel * 0.0047, -0.035, 0.018)
  if (b.standing)
    eye.set(
      b.x - 0.0215 * b.step * cos(0.5 * b.gait) + 0.56 * p.roll,
      2.718 + 0.018 * b.step * sin(b.gait) + wind * v,
      b.z,
    )
  else eye.set(x, y, z)
  eye.applyQuaternion(camera.quaternion)
  eye.x += p.x
  eye.y += q.y
  eye.z += p.z
  camera.quaternion.multiply(
    head.setFromEuler(localRotation.set(p.pitch, PI + p.heading - p.yaw, 0, 'YXZ')),
  )
}
// Skip the straight but leave enough time to see the interchange
// and read its first board. A second jump goes to the next one.
export function nextChange(p) {
  const c = p.cruise
  if (!c?.motorway || c.bicycle) return
  const net = infrastructure()
  if (c.finished) return 'At ' + roadName(net, c.plan.legs.at(-1))
  const { legs } = c.plan
  const last = legs.length - 1
  let index = c.index
  while (index < last) {
    const g = legs[index]
    if (g.id < 4 && g.leave) {
      const lead = max(min(73, g.length * 0.333), g.length - 1370)
      if (lead + g.at > c.travel + 172) {
        jump(p, c, index, lead)
        return 'Coming up · ' + roadName(net, legs[index + 1])
      }
    }
    index++
  }
  if (!Number.isFinite(legs[last].length)) return
  jump(p, c, last, legs[last].length)
  finale(p, c)
  return 'Arrived · ' + roadName(net, legs[last])
}
function jump(p, c, i, t) {
  const a = p.yaw - p.heading,
    b = p.pitch
  skipAhead(p, i, t)
  infrastructure().traffic?.reset()
  p.steer = 0
  p.yaw = p.heading + a
  p.pitch = b
  p.lastLook = p.now
  if (t > 252 && i < c.plan.legs.length - 1) {
    p.v = min(20, c.passenger ? 17.7 : 23)
    p.braking = false
  }
}
