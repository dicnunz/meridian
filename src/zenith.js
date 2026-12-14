// A chord between two railway terraces. Do all kinematics in the rotating
// Cartesian frame. Only the final camera pose uses surface coordinates.
import { R, clamp, smooth, wrap } from './land.js'
import { terraces } from './viaduct.js'
export const tramEnds = [terraces[1], terraces[2]]
export const setback = 83,
  gangway = 11.5
export const tramPins = tramEnds.map((d, i) => ({
  x: d.x - 70.3,
  z: d.z + gangway,
  deck: d.id,
  yaw: -Math.PI / 2,
  pitch: 0.061,
  zenith: i,
  name: i ? 'Sierra Tram' : 'Harbour Tram',
  kind: 'Zenith line',
}))
const base = R - tramEnds[0].top
const points = tramEnds.map((d) => {
  const a = (d.x - setback) / R
  return { x: base * Math.sin(a), y: -base * Math.cos(a), z: d.z + gangway }
})
const [a, b] = points
const u = b.x - a.x,
  v = b.y - a.y,
  w = b.z - a.z
export const cable = Math.hypot(u, v, w)
export const tramLimit = 159.72
export const rampSeconds = 84
export const dwell = 4.7
export const travelTime = rampSeconds + cable / tramLimit
export const totalTime = travelTime + 2 * dwell
export const tramTitle = 'Zenith Tram'
export const terminal = (i) => (i ? 'Sierra' : 'Harbour')

export function alignCar(f) {
  const x = a.x + u * f,
    y = a.y + v * f,
    z = a.z + w * f
  const radius = Math.hypot(x, y)
  return { x: R * Math.atan2(x, -y), y: R - radius, z, radius, gravity: radius / R }
}

// A half cosine acceleration keeps jerk bounded at each end of the
// cruise segment. Use the same closed form for seeking, audio and motion.
export function cablePose(age, from) {
  const time = clamp(age - dwell, 0, travelTime)
  const t = Math.min(time, travelTime - time)
  const k = Math.min(1, t / rampSeconds) * Math.PI
  const speed = 0.5 * tramLimit * (1 - Math.cos(k))
  const cosRamp = tramLimit * 0.5 * (t - (rampSeconds * Math.sin(k)) / Math.PI)
  const run = t < rampSeconds ? cosRamp : tramLimit * (t - 0.5 * rampSeconds)
  const progress = clamp(time > travelTime * 0.5 ? 1 - run / cable : run / cable)
  const f = from ? 1 - progress : progress
  const gap = Math.min(age, totalTime - age)
  const open = 1 - smooth(1.47, 3.66, gap)
  return { ...alignCar(f), f, open, progress, speed, distance: progress * cable }
}
export function atTram(p) {
  if (p.mode !== 'walk' || p.lift || p.scope) return -1
  const i = tramEnds.indexOf(p.deck)
  if (i < 0) return -1
  const d = tramEnds[i]
  return p.x < d.x - 64.81 && Math.abs(p.z - d.z - gangway) < 2.46 ? i : -1
}
export function onGangway(d, x, z) {
  if (!tramEnds.includes(d)) return false
  return x >= -79.14 && x <= -62.9 && Math.abs(z - gangway) < 1.92
}
export const tramSeats = []
for (const s of [1, -1])
  for (const k of [1, -1])
    for (let j = 0; j < 3; j++) {
      tramSeats.push({ x: s * 2.469, z: k * (2.237 + 0.89 * j), s })
    }
export const reserved = [1, 8, 9]
export function cabinWalk(x, z) {
  if (Math.abs(x) > 2.892 || Math.abs(z) > 5.798) return false
  if (Math.abs(z) > 4.806 && Math.abs(x) + Math.abs(z) > 7.663) return false
  if (Math.abs(x) > 1.691 && Math.abs(Math.abs(z) - 3.137) < 1.662) return false
  if (x < -2.351 && Math.abs(z) < 1.41) return false
  return true
}
function cabinPose(p) {
  const car = p.tram
  const { pose, x, z, h } = car
  // Apply the changing horizontal scale in the chamber itself. Even
  // near the apex a metre of walking still advances one physical metre.
  const vertical = (car.seat >= 0 ? 1.18 : 1.72) + h
  const r = pose.radius - vertical
  p.x = wrap(pose.x + R * Math.atan2(x, r))
  p.z = pose.z + z
  p.y = R - Math.hypot(x, r)
  p.roll = 0
  p.v = pose.speed
  p.bob = 0
}
export function boardTram(p, from, restore) {
  if (from !== 0 && from !== 1) return
  const age = Number.isFinite(restore?.age) ? clamp(restore.age, 0, totalTime) : 0
  const pose = cablePose(age, from)
  const seat =
    Number.isInteger(restore?.seat) && tramSeats[restore.seat] && !reserved.includes(restore.seat)
      ? restore.seat
      : -1
  let x = 0.78,
    z = 0
  if (
    restore &&
    Number.isFinite(restore.x) &&
    Number.isFinite(restore.z) &&
    cabinWalk(restore.x, restore.z)
  ) {
    x = restore.x
    z = restore.z
  }
  if (seat >= 0) {
    x = tramSeats[seat].x
    z = tramSeats[seat].z
  }
  Object.assign(p, {
    mode: 'tram',
    deck: null,
    tram: { from, age, seat, x, z, h: 0, lift: 0, vx: 0, vz: 0, pose },
    rail: null,
    lift: null,
    cruise: null,
    hiker: null,
    walkRig: null,
    wet: false,
    landing: false,
    vx: 0,
    vy: 0,
    vz: 0,
    belt: 0,
    zoom: 1,
  })
  const rig = restore?.outside
  if (rig && Number.isFinite(rig.yaw) && Number.isFinite(rig.pitch))
    p.tram.outside = { yaw: rig.yaw, pitch: rig.pitch }
  if (!restore) {
    p.yaw = from ? -0.43 : Math.PI + 0.43
    p.pitch = -0.098
  }
  cabinPose(p)
}
export function tramRecall(p) {
  if (!p.tram) return null
  const { from, age, x, z, seat } = p.tram
  return { from, age, x, z, seat, outside: p.tram.outside }
}
export function leaveTram(p, skip = true) {
  if (!p.tram) return
  const { from, pose } = p.tram
  const i = skip || pose.progress > 0.5 ? 1 - from : from
  const d = tramEnds[i]
  Object.assign(p, {
    mode: 'walk',
    tram: null,
    deck: d,
    x: d.x - 76.682,
    z: d.z + gangway,
    y: d.top + 1.72,
    yaw: Math.PI / 2,
    pitch: -0.038,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    bob: 0,
    roll: 0,
    zoom: 1,
    wet: false,
    landing: false,
  })
  return d.name
}
export function tramSeat(p) {
  const q = p.tram
  if (!q) return
  if (q.outside) tramCamera(p)
  if (q.seat >= 0) {
    q.seat = -1
    q.x = 1.291 * Math.sign(q.x)
    q.h = q.lift = 0
  } else {
    let d = 1e6,
      best = 0
    for (let i = 0; i < tramSeats.length; i++) {
      if (reserved.includes(i)) continue
      const seat = tramSeats[i]
      const merit = Math.hypot(q.x - seat.x, q.z - seat.z)
      if (merit < d) {
        best = i
        d = merit
      }
    }
    const seat = tramSeats[best]
    q.seat = best
    q.x = seat.x
    q.z = seat.z
    q.h = q.lift = q.vx = q.vz = 0
    p.yaw = seat.s > 0 ? -Math.PI * 0.5 : Math.PI * 0.5
    p.pitch = -0.036
  }
  cabinPose(p)
  return q.seat
}
export function tramStep(p, dt, f, s, rise, boost) {
  const q = p.tram
  q.age += dt
  if (q.age >= totalTime) return leaveTram(p)
  q.pose = cablePose(q.age, q.from)
  if (q.outside && (f || s || rise)) tramCamera(p)
  if (q.seat >= 0 && (f || s || rise)) tramSeat(p)
  if (q.seat < 0) {
    const scale = (boost ? 4.73 : 2.21) / Math.max(1, Math.hypot(f, s))
    const alpha = 1 - Math.exp(-dt * 13)
    const sn = Math.sin(p.yaw),
      cs = Math.cos(p.yaw)
    q.vx += alpha * (scale * (f * sn + s * cs) - q.vx)
    q.vz += alpha * (scale * (s * sn - f * cs) - q.vz)
    const x = q.x + q.vx * dt,
      z = q.z + q.vz * dt
    if (cabinWalk(x, q.z)) q.x = x
    else q.vx = 0
    if (cabinWalk(q.x, z)) q.z = z
    else q.vz = 0
    if (rise > 0 && q.h === 0) q.lift = 2.707
    q.lift -= 9.81 * q.pose.gravity * dt
    q.h += dt * q.lift
    if (q.h < 0) q.h = q.lift = 0
    p.dist += Math.hypot(q.vx, q.vz) * dt
  }
  cabinPose(p)
}

const waiting = [cablePose(0, 0), cablePose(0, 1)]
export function tramPassengers(p, time, people) {
  let pose = p.tram?.pose
  if (!pose) {
    if (Math.abs(p.y - tramEnds[0].top) > 91) return
    pose = waiting.find((d) => Math.abs(p.x - d.x) < 68 && Math.abs(p.z - d.z) < 74)
    if (!pose) return
  }
  for (const [j, i] of reserved.entries()) {
    const seat = tramSeats[i]
    const x = pose.x + R * Math.atan2(seat.x, pose.radius),
      z = pose.z + seat.z
    const base = pose.y + 0.019
    const angle = (-seat.s * Math.PI) / 2
    const look = [-0.26, -0.313, 0.213][j]
    const role = ['chat', 'listen', 'rest'][j]
    people.place(p, x, z, time + 2.103 * j, [4, 17, 21][j], angle, 0, { base, role, look, aboard: 'tram' })
  }
}

export function tramCamera(p) {
  const ride = p.tram
  if (!ride) return
  if (ride.outside) {
    p.yaw = ride.outside.yaw
    p.pitch = ride.outside.pitch
    p.zoom = 1
    ride.outside = null
  } else {
    ride.outside = { yaw: p.yaw, pitch: p.pitch }
    p.yaw = ride.from ? 1.084 : 1.93
    p.pitch = -0.219
    p.zoom = 1
  }
  return !!ride.outside
}
export function followTram(p, aspect) {
  const { pose } = p.tram
  // A camera offset in arc metres would shrink towards zero at the
  // axis. Convert a local metric camera offset, then rebuild its look
  // vector in the tangent frame at that new position.
  const bank = smooth(18, 86, pose.y - tramEnds[0].top)
  const toward = Math.atan2(Math.sin(p.yaw - Math.PI / 2), Math.cos(p.yaw - Math.PI / 2))
  const yaw = Math.PI * 0.5 + clamp(toward, -0.661 - bank * 2.491, 0.661 + bank * 2.491)
  const pitch = clamp(p.pitch, -0.49 - bank * 0.873, -0.046 + 0.933 * bank)
  const reach = 27.55 / Math.min(1, Math.max(0.45, aspect + 0.136))
  const dx = -reach * Math.sin(yaw) * Math.cos(pitch)
  const dy = -reach * Math.sin(pitch)
  const dz = reach * Math.cos(yaw) * Math.cos(pitch)
  const below = pose.radius - 3.764 - dy
  const ang = Math.atan2(dx, below)
  const x = wrap(pose.x + R * ang),
    y = R - Math.hypot(below, dx),
    z = pose.z + dz
  const ax = -dx * Math.cos(ang) - dy * Math.sin(ang)
  const ay = dx * Math.sin(ang) - dy * Math.cos(ang)
  return { x, y, z, yaw: Math.atan2(ax, dz), pitch: Math.atan2(ay, Math.hypot(ax, dz)) }
}
