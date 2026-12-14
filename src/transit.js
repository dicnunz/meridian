// The same motion law is used for remote trains and the train you board.
// Track distances are parameterised on the outer survey grid.
import { available, cabins } from './commute.js'
import { R, C, X, wrap, mod, clamp, mix } from './land.js'

import { rings, lines } from './viaduct.js'
export { rings, lines }
// Offsets from the origin of the observation car, including the couplers.
export const noseLength = 36.3705
export const tailLength = 8 * 39 + noseLength
export const trackSpeed = 84
export const coachHeight = 1056.37

export function headAt(x, dir, time) {
  const spacing = C / 8
  const lead = dir * mod(trackSpeed * time, spacing) + 3 * X
  return lead + spacing * Math.round((x - lead) / spacing)
}
function pose(p) {
  const r = p.rail
  p.x = wrap(r.head + r.dir * r.forward)
  p.z = rings[r.line] + r.dir * (23 + r.side)
  p.y = coachHeight + (r.seated ? 1.369 : 1.72)
  p.v = trackSpeed * (1 - p.y / R)
  p.bob = 0.014 * Math.sin(4 * p.now) + 0.011 * Math.sin(p.now * 0.8)
  p.roll = 0.0018 * Math.sin(1.3 * p.now)
}
function stand(p) {
  const r = p.rail
  if (!r.seated) return
  const spot = r.previous
  r.side = spot?.side ?? Math.sign(r.side || 1) * (Math.abs(r.side) < 2.64 ? 1.214 : 4.356)
  if (spot) r.forward = spot.forward
  r.seated = false
  r.previous = null
  r.seatNumber = null
  p.vx = p.vz = 0
  pose(p)
}
export function sitAboard(p) {
  const chair = available(p)
  if (!chair) return false
  const r = p.rail
  if (r.seated) stand(p)
  else {
    r.previous = { forward: r.forward, side: r.side }
    Object.assign(r, { forward: chair.forward, side: chair.side, seated: true, seatNumber: chair.number })
    p.vx = p.vz = 0
    p.yaw =
      (r.dir * Math.PI) / 2 + (chair.end === 1 ? Math.PI : 0) - chair.end * chair.flank * chair.edge * 0.536
    p.pitch = -0.113
    pose(p)
  }
  return true
}
export function seat(p) {
  const r = p.rail
  r.view = (r.view + 1) % 4
  const views = [
    [17.22, 0.24, 0.003, 0.025, false],
    [10.85, 3.205, 1.392, -0.04, true, 37],
    [1.15, -3.205, -1.733, -0.04, true, 11],
    [-15.23, 0, 0, -0.02, false],
  ]
  let [forward, side, yaw, pitch, seated, seatNumber] = views[r.view]
  Object.assign(r, { forward, side, seated, seatNumber, previous: null })
  p.yaw = r.dir * Math.PI * 0.5 + yaw
  p.pitch = pitch
  p.vx = p.vz = 0
  pose(p)
  return ['Observation window', 'Right window', 'Left window', 'Main aisle'][r.view]
}
export function board(p, restore) {
  let line = 0
  for (let i = 1; i < rings.length; i++)
    if (Math.abs(p.z - rings[i]) < Math.abs(p.z - rings[line])) line = i
  const dir = restore?.dir === -1 || (!restore && Math.sin(p.yaw) < -0.52) ? -1 : 1
  if (restore && Number.isInteger(restore.line) && rings[restore.line] !== undefined) line = restore.line
  const head = headAt(p.x, dir, p.now)
  p.rail = { line, dir, head, forward: 0, side: 0, view: -1, seated: false }
  p.wet = false
  p.mode = 'rail'
  p.vy = p.vx = p.vz = 0
  p.zoom = 1
  p.cruise = null
  const yaw = p.yaw,
    pitch = p.pitch
  seat(p)
  if (restore && Number.isFinite(restore.forward) && Number.isFinite(restore.side)) {
    Object.assign(p.rail, {
      forward: clamp(restore.forward, -17.7, 18.82),
      side: clamp(restore.side, -6.35, 6.35),
      seated: !!restore.seated,
      seatNumber: restore.seatNumber,
      view: Number.isInteger(restore.view) ? clamp(restore.view, 0, 3) : 0,
    })
    if (p.rail.seated) {
      const chair = cabins[restore.seatNumber]
      if (chair && !chair.passenger) Object.assign(p.rail, { forward: chair.forward, side: chair.side })
      else stand(p)
    }
    p.yaw = yaw
    p.pitch = pitch
    pose(p)
  }
}
function blocked(f, s) {
  if (Math.abs(s) > 6.45 || f < -17.73 || f > 19.37 - 0.19 * Math.abs(s)) return true
  if (Math.abs(s) > 1.48 && Math.abs(s) < 4.01) {
    for (let row = -12; row <= 12; row += 6) if (Math.abs(f - row) < 1.74) return true
  }
  if (Math.abs(s) > 4.29 && (f < -14.99 || (f > 15.14 && f < 16.75))) return true
  return false
}
export function ride(p, dt, forward, side, boost) {
  const r = p.rail
  const speed = (boost ? 4.5 : 2.05) / Math.max(1, Math.hypot(forward, side))
  const a = p.yaw - r.dir * Math.PI * 0.5
  if (forward || side) stand(p)
  const decay = 1 - Math.exp(-dt * 17)
  p.vx = mix(p.vx, speed * (Math.cos(a) * forward - Math.sin(a) * side), decay)
  p.vz = mix(p.vz, speed * (Math.sin(a) * forward + Math.cos(a) * side), decay)
  if (!blocked(r.forward + p.vx * dt, r.side)) r.forward += p.vx * dt
  if (!blocked(r.forward, r.side + p.vz * dt)) r.side += p.vz * dt
  r.head = wrap(r.head + r.dir * trackSpeed * dt)
  pose(p)
}

// Step out into a matching-speed view over the centre of the viaduct.
// Convert from the survey grid to metres at the actual flight altitude.
export function trackTrain(p) {
  const { dir, line, head } = p.rail
  const px = 62.15,
    side = 23,
    angle = Math.atan2(px - 13, side)
  p.x = wrap(head + dir * px)
  p.z = rings[line]
  p.y = coachHeight + 26.49
  p.pitch = -0.473
  p.yaw = dir === 1 ? angle - Math.PI : angle
  p.heading = p.yaw
  p.zoom = 1
  p.v = trackSpeed * (1 - p.y / R)
  p.vx = dir * p.v
  p.vz = p.vy = p.roll = p.bob = 0
  p.mode = 'fly'
  p.cruise = { angle: (dir * Math.PI) / 2, train: { line, dir }, speed: p.v }
  p.rail = null
}
