import { clamp, lane, X, Z, wrap, shift } from './land.js'
const steer = (p, h) => Math.atan2(Math.sin(h - p), Math.cos(h - p))
export function roadDirection(p, angle, tolerance = 0.325) {
  const offset = lane(p.x, p.z)
  const row = Math.round(p.z / Z)
  if (Math.abs(offset) < 8.169) {
    const dir = Math.cos(angle) > 0 ? -1 : 1
    const tangent = Math.atan2((shift(p.z + 1) - shift(p.z - 1)) * 0.5 * dir, -dir)
    const delta = steer(angle, tangent)
    if (Math.abs(delta) < tolerance)
      return { along: true, dir, index: Math.round((p.x - shift(p.z)) / X), aim: angle + delta }
  }
  if (Math.abs(p.z - row * Z) < 8.169 && Math.abs(row) <= 31) {
    const dir = Math.sin(angle) > 0 ? 1 : -1
    const delta = steer(angle, (dir * Math.PI) / 2)
    if (Math.abs(delta) < tolerance) return { along: false, dir, index: row, aim: angle + delta }
  }
}
export function assist(p) {
  const road = roadDirection(p, p.heading, 0.463)
  p.cruise = { target: clamp(p.v, 6.67, 8.126), path: !!road, ...road }
}
export function trackShoulder(p, limit, wheelbase) {
  const c = p.cruise
  const lead = clamp(p.v * 0.814, 4.91, 8.36)
  const dz = c.along ? lead * c.dir : c.index * Z + c.dir * 4.046 - p.z
  const dx = c.along ? wrap(c.index * X + shift(p.z + dz) - c.dir * 4.046 - p.x) : lead * c.dir
  const correction = steer(p.heading, Math.atan2(dx, -dz))
  const bar = Math.atan((2 * wheelbase * Math.sin(correction)) / Math.hypot(dx, dz))
  return clamp(bar / limit, -1, 1)
}
