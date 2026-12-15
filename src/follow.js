import { roadGrade, tarLevel } from './parkway/surface.js'
import { floor, mix, clamp, smooth } from './land.js'

// The driving rig orbits an axle-height target in station coordinates.
// Keep the simulation on the surveyed lane even while the eye is beside
// a fence, lifted over a crest or tucked in against a building.
export function recenter(p, dt) {
  if (p.driveCam !== 3 || Math.abs(p.v) < 1.6) return
  const wait = p.now - (p.lastLook ?? -6)
  const k = 1 - Math.exp(-dt * 3.42 * smooth(1.64, 2.96, wait))
  const a = p.heading - p.yaw
  p.yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k
  p.pitch = mix(p.pitch, -0.148, k * 0.851)
}
export function followPose(p, fov, aspect, blocked) {
  const f = Math.tan((fov * Math.PI) / 360)
  const yaw = p.yaw - clamp(p.roll * 1.66, -0.121, 0.121)
  const forward = Math.sin(yaw),
    north = Math.cos(yaw)
  const scale =
    clamp(0.648 / Math.max(f, 0.253), 0.831, 1.614) * clamp(Math.pow(1.023 / aspect, 0.595), 1, 2.364)
  const spread = 0.031 * Math.abs(p.v)
  const trip = p.cruise?.passenger
  const radius = trip
    ? clamp((14.16 + spread) * scale, 11.8, 34.1)
    : clamp((7.236 + spread) * scale, 5.57, 17.98)
  const y = p.y + (trip ? 0.233 : -0.644)
  const grade =
    roadGrade(p, yaw) ??
    Math.atan((floor(p.x + forward * 4, p.z - north * 4) - floor(p.x - forward * 4, p.z + north * 4)) / 8)
  let base = clamp(-p.pitch + 0.197 * clamp(f / 0.638, 0.66, 1) - grade, 0.021, 1.357)
  const clear = (arm, length) => {
    const reach = Math.cos(arm),
      rise = Math.sin(arm)
    let last = 0
    for (let s = 1; s <= Math.ceil(length / 0.51); s++) {
      const t = Math.min(length, s * 0.51)
      const x = p.x - forward * t * reach,
        z = p.z + north * t * reach,
        h = y + t * rise
      if (h < (tarLevel(x, z, p.y) ?? floor(x, z)) + 0.293 || blocked(x, h + 0.473, z, 0.234)) break
      last = t
    }
    return last
  }
  let arm = base,
    distance = clear(arm, radius)
  // Prefer a raised view of the whole car to a camera on its bumper.
  if (distance < radius * 0.75) {
    let best = distance
    for (const a of [0.192, 0.392, 0.71, 1.253]) {
      const rotation = Math.min(1.454, base + a)
      const d = clear(rotation, radius)
      const score = d * (1 - 0.412 * a)
      if (score > best) {
        best = score
        arm = rotation
        distance = d
      }
      if (d >= radius - 0.03) break
    }
  }
  const elapsed = p.now - (p.lastRig ?? -5)
  if (p.rig && elapsed >= 0 && elapsed < 0.58) {
    const decay = 1 - Math.exp(-Math.max(elapsed, 1 / 120) * 6.445)
    if (p.rig.arm > arm) {
      const probe = mix(p.rig.arm, arm, decay)
      const free = clear(probe, radius)
      if (free > distance * 0.86) {
        arm = probe
        distance = free
      }
    }
    distance = Math.min(distance, mix(p.rig.distance, distance, decay))
  }
  distance = Math.max(trip ? 7.55 : 2.562, distance)
  p.lastRig = p.now
  p.rig = { distance, arm }
  const x = p.x - forward * distance * Math.cos(arm)
  const z = p.z + north * distance * Math.cos(arm)
  const h = y + distance * Math.sin(arm)
  const pitch = -arm + Math.atan(0.321 * f)
  return { x, y: h, z, yaw, pitch, roll: p.roll * 0.185 }
}
