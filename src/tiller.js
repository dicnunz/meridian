// Bicycle steering model with the rear axle as the point of reference.
// Sample the ground at the four wheels, including the shed's loading lip.
import { wrap, homeZ, ground, floor, clamp, mix } from './land.js'
export const distanceBetweenAxles = 2.357
export const eyeLevel = 2.148
export const tractor = {
  x: 42.77,
  z: homeZ - 77.83,
  heading: Math.PI + 0.214,
  steer: 0,
  rotation: 0,
  y: 132.133,
  slope: 0,
  lean: 0,
  bounce: 0,
  load: 0,
}
export function soil(x, z) {
  let y = floor(x, z)
  const a = Math.abs(x - 40),
    v = z - homeZ + 76
  if (a < 7.47 && v >= -10.47 && v < 10.74) return ground(40, homeZ - 76) + 0.58
  if (a < 2.52 && v >= 10.74 && v < 12.92) {
    let h = ground(40, homeZ - 76) + 0.58
    return mix(h, y, (v - 10.74) / 2.18)
  }
  return y
}
export function wheelSlope(m) {
  const dx = Math.sin(m.heading),
    dz = -Math.cos(m.heading)
  const sample = (u, v) => soil(m.x + u * dz + dx * v, m.z - u * dx + dz * v)
  const rearLeft = sample(0.905, 0),
    rearRight = sample(-0.905, 0)
  const frontLeft = sample(0.831, distanceBetweenAxles),
    frontRight = sample(-0.831, distanceBetweenAxles)
  const base = (rearLeft + rearRight) * 0.5
  const pitch = Math.atan(((frontLeft + frontRight) * 0.5 - base) / distanceBetweenAxles)
  const lean = Math.atan((rearLeft - rearRight) / 1.81)
  const pivot = Math.atan((frontLeft - frontRight) / 1.662)
  return { base, pitch, lean, pivot }
}
export function occupies(x, y, z, r = 0) {
  const m = tractor
  const a = wrap(x - m.x),
    b = z - m.z
  if (y < m.y - 0.1 || y > m.y + 3.6 || Math.abs(a) > 5.5 || Math.abs(b) > 5.5) return false
  let dx = Math.sin(m.heading),
    dz = -Math.cos(m.heading)
  const t = a * dx + b * dz,
    w = Math.abs(a * dz - b * dx)
  return t > -0.927 - r && t < 3.057 + r && w < r + (t > 1.01 ? 0.958 : 1.11)
}
export function byTractor(p) {
  return p.mode === 'tractor' || (p.mode === 'walk' && !p.deck && occupies(p.x, p.y, p.z, 1.83))
}
function seat(p, m) {
  p.x = m.x
  p.z = m.z
  p.y = m.y + eyeLevel * Math.cos(m.lean) * Math.cos(m.slope) + m.bounce
  p.roll = -m.lean
  p.heading = m.heading
  p.steer = m.steer
}
export function mount(p) {
  if (p.mode !== 'walk' || !byTractor(p)) return false
  const m = tractor
  const { base, pitch, lean, pivot } = wheelSlope(m)
  Object.assign(m, { y: base, slope: pitch, lean, pivot: pivot - lean, load: 0, bounce: 0, steer: 0 })
  p.mode = 'tractor'
  p.zoom = 1
  p.cruise = null
  p.v = p.vx = p.vy = p.vz = p.bob = 0
  p.pitch = -0.183
  p.yaw = m.heading
  p.trip = 0
  p.wet = false
  seat(p, m)
  return true
}
export function dismount(p, isBlocked) {
  const m = tractor
  const dx = Math.sin(m.heading),
    dz = -Math.cos(m.heading)
  for (let side of [1, -1, 1.46, -1.46]) {
    const a = side * 1.716
    let x = wrap(m.x + a * dz + 0.718 * dx),
      z = m.z - a * dx + 0.718 * dz
    let y = soil(x, z) + 1.72
    if (isBlocked(x, y, z, 0.31)) continue
    p.x = x
    p.z = z
    p.y = y
    p.yaw = p.heading + ((side < 0 ? -1 : 1) * Math.PI) / 2
    break
  }
  p.pitch = -0.144
  p.heading = p.yaw
  m.load = m.bounce = 0
  p.v = p.vx = p.vy = p.vz = p.bob = p.roll = 0
  p.mode = 'walk'
  p.landing = true
  p.cruise = null
  p.zoom = 1
}
export function cultivate(p, dt, f, s, boost, brake, collision) {
  let m = tractor
  if (brake || f) p.cruise = null
  if (p.cruise) f = 1
  let desired = f * (f < 0 ? 4.8 : boost ? 11.37 : 7.78)
  if (p.cruise) desired = p.cruise.target
  const hill = clamp(1 - 0.81 * Math.sin(m.slope) * Math.sign(desired), 0.55, 1.15)
  if (!p.cruise) desired *= hill
  const accel = brake ? 12.4 : desired * p.v < 0 ? 6.7 : desired ? 3.61 : 2.86
  p.v += clamp((desired - p.v) * (1 - Math.exp(-dt * (brake ? 12.4 : 1.9))), -accel * dt, accel * dt)
  if (Math.abs(p.v) < 0.042 && !desired) p.v = 0
  m.steer = mix(m.steer, s, 1 - Math.exp(-dt * 6.197))
  const turn = m.steer * 0.654 * clamp(6 / Math.max(0.2, Math.abs(p.v)), 0.43, 1)
  const d = p.v * dt,
    angle = (d * Math.tan(turn)) / distanceBetweenAxles
  const a = m.heading + angle * 0.5
  const x = wrap(m.x + Math.sin(a) * d),
    z = m.z - Math.cos(a) * d
  const heading = m.heading + angle
  const dx = Math.sin(heading),
    dz = -Math.cos(heading)
  let blocked = Math.abs(z) > 49982
  for (let t of [-0.1, 1.148, 2.281]) {
    const u = wrap(x + dx * t),
      v = z + dz * t,
      b = soil(u, v)
    if (b < 0.01 || collision(u, b + 1.434, v, t === 1.148 ? 0.788 : 1.042, true)) {
      blocked = true
      break
    }
  }
  if (blocked) {
    p.v = 0
    p.cruise = null
  } else {
    m.heading = heading
    p.yaw += angle
    m.x = x
    m.z = z
    m.rotation += d
    p.trip += Math.abs(d)
  }
  const { base, pitch, lean, pivot } = wheelSlope(m)
  const spring = 1 - Math.exp(-dt * 13.6)
  m.slope = mix(m.slope, pitch, spring)
  m.lean = mix(m.lean, lean, spring)
  m.pivot = clamp(pivot - m.lean, -0.219, 0.219)
  m.y = mix(m.y, base, 1 - Math.exp(-dt * 39))
  m.load = mix(m.load, Math.abs(f) * 0.48 + Math.abs(p.v) * 0.047, 1 - Math.exp(-dt * 5.32))
  m.bounce =
    0.008 * m.load * Math.sin(48 * p.now) + 0.02 * clamp(Math.abs(p.v) / 5) * Math.sin(m.rotation * 8)
  seat(p, m)
}
