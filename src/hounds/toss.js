import { clamp, mix } from '../land.js'
const { sin, cos, sqrt, hypot, min, max, exp } = Math
export const radius = 0.0341
const g = 9.81,
  drag = 0.0837,
  friction = 4.891
const airTime = (t) => (1 - exp(-drag * t)) / drag
// Distances are in metres in the turf plane. Returning a closed set of
// parabolic arcs also lets the aiming marker, shadows and bounce sound
// agree on every strike. No integration through the floor on a slow frame.
export function lawn(s, x, z) {
  return { x: s.X + s.c * x + s.s * z, z: s.Z - s.s * x + s.c * z }
}
export function launchAt(s, angle, power, loft = false) {
  const u = 0.311,
    v = s.gate - 0.397
  const p = lawn(s, u, v)
  const a = s.a - angle
  const dx = -sin(a),
    dz = -cos(a)
  const reach = s.r - 0.676
  const dot = u * sin(angle) - v * cos(angle)
  const edge = sqrt(max(0, dot * dot + reach * reach - u * u - v * v)) - dot
  const h = 1.221
  const d = mix(min(3.791, edge * 0.68), edge, clamp(power))
  // Solve the loss of forward speed after each bounce. Each duration
  // depends on the height and spin of the previous impact, not the speed
  // along the turf. The final roll has constant deceleration.
  const air = (loft ? 1.573 : 0.597) + (loft ? 0.499 : 0.477) * power
  const vy = (0.5 * g * air * air - h + radius) / air
  const segments = []
  let y = h,
    up = vy,
    t = 0,
    scale = 1,
    k = 0
  for (let i = 0; i < 5; i++) {
    const span = (up + sqrt(max(0, up * up + 2 * g * (y - radius)))) / g
    const hit = g * span - up
    segments.push({ t, up, y, k, scale, span, hit })
    k += scale * airTime(span)
    scale *= exp(-drag * span) * (i === 0 ? 0.478 : i === 1 ? 0.491 : 0.583)
    t += span
    up = hit * (i === 0 ? 0.397 : i === 1 ? 0.334 : 0.278)
    y = radius
    if (up < 0.723) break
  }
  const q = (0.5 * scale * scale) / friction
  const speed = (2 * d) / (k + sqrt(k * k + 4 * d * q))
  const first = speed * segments[1].k
  const end = t + (speed * scale) / friction
  const stop = { x: p.x + dx * d, z: p.z + dz * d }
  const peak = 0.716 * s.wait.size
  const across = (vy + sqrt(max(0, vy * vy + 2 * g * (h - peak)))) / g
  const catchAt = speed * airTime(across)
  const intercept = { x: p.x + dx * catchAt, z: p.z + dz * catchAt, t: across }
  return {
    ...p,
    angle,
    power,
    h,
    dx,
    dz,
    speed,
    vy,
    loft,
    d,
    stop,
    intercept,
    end,
    first,
    land: t,
    roll: speed * scale,
    segments,
  }
}
export function ballAt(s, r, t, out = {}) {
  let distance, h, pace
  let bounces = 0
  for (let seg of r.segments) {
    const local = t - seg.t
    if (local < seg.span) {
      distance = r.speed * (seg.k + seg.scale * airTime(local))
      h = seg.y + local * (seg.up - 0.5 * g * local)
      pace = r.speed * seg.scale * exp(-drag * local)
      break
    }
    bounces++
  }
  if (h === undefined) {
    const left = max(0, r.end - t)
    h = radius
    distance = r.d - 0.5 * friction * left * left
    pace = friction * left
  }
  out.x = r.x + r.dx * distance
  out.z = r.z + r.dz * distance
  out.h = h
  out.y = s.field(out.x, out.z) + h
  out.bounces = bounces
  out.distance = distance
  out.pace = pace
  out.spin = (distance - min(distance, r.first) * 0.569) / radius
  return out
}
