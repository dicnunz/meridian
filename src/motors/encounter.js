// Resolve the first actual contact in the time step. This also covers
// two cars approaching at motorway speed and corners clipping a rear
// quarter, where testing only the end poses loses the collision entirely.
import { place, overlap, resolve, separate } from './impacts.js'
const { abs, min, max, hypot, sin, cos, ceil } = Math
export function from(b, x, z, h, t = 0) {
  b.fromX = x
  b.fromZ = z
  b.fromAngle = h
  b.start = t
  return b
}
// Timetable vehicles arrive at the end pose. A rigid rotating body
// rotates about its centre of mass, not the centre of its bounding box.
export function scheduled(b, dt) {
  const h = b.heading - b.omega * dt
  return from(b, b.cx - b.vx * dt - sin(h) * b.offset, b.cz - b.vz * dt + cos(h) * b.offset, h)
}
export function carry(b, dt) {
  const h = b.heading + b.omega * dt
  return place(b, b.cx + b.vx * dt - sin(h) * b.offset, b.cz + b.vz * dt + cos(h) * b.offset, h)
}
function sample(b, t, out) {
  const f = b.start >= 1 ? 1 : (t - b.start) / (1 - b.start)
  const x = b.fromX + f * (b.x - b.fromX),
    z = b.fromZ + f * (b.z - b.fromZ)
  const h = b.fromAngle + f * (b.heading - b.fromAngle)
  return place(out, x, z, h)
}
function shape(b, o) {
  o.half = b.half
  o.width = b.width
  o.bumper = b.bumper
  o.radius = b.radius
  o.offset = b.offset
}
const left = {},
  right = {},
  test = {}
export function strikeTime(a, b, earliest = 1.00001) {
  const t0 = max(a.start, b.start)
  if (t0 >= earliest) return Infinity
  const dx = a.x - b.x,
    dz = a.z - b.z
  const ux = a.x - a.fromX,
    uz = a.z - a.fromZ
  const vx = b.x - b.fromX,
    vz = b.z - b.fromZ
  const r = a.radius + b.radius
  if (abs(dx) > r + abs(ux) + abs(vx) || abs(dz) > r + abs(uz) + abs(vz)) return Infinity
  const fa = a.start === 1 ? 0 : (1 - t0) / (1 - a.start)
  const fb = b.start === 1 ? 0 : (1 - t0) / (1 - b.start)
  const rx = fa * ux - fb * vx,
    rz = fa * uz - fb * vz
  const fraction = clamp01((rx * dx + rz * dz) / max(1e-12, rx * rx + rz * rz))
  if ((dx - fraction * rx) ** 2 + (dz - fraction * rz) ** 2 > r * r) return Infinity
  const speed =
    hypot(rx, rz) + fa * abs(a.heading - a.fromAngle) * a.half + fb * abs(b.heading - b.fromAngle) * b.half
  // A graze between two rounded corners can be only centimetres
  // long. The broad-phase rejects the rest before this fine check.
  const slices = min(384, max(1, ceil(speed / 0.039)))
  shape(a, left)
  shape(b, right)
  const meets = (t) => overlap(sample(a, t, left), sample(b, t, right), test)
  if (meets(t0)) return t0
  for (let i = 1; i <= slices; i++) {
    let lo = t0 + (1 - t0) * ((i - 1) / slices)
    if (lo >= earliest) return Infinity
    let hi = t0 + (1 - t0) * (i / slices)
    if (!meets(hi)) continue
    for (let k = 0; k < 8; k++) {
      const f = (lo + hi) * 0.5
      if (meets(f)) hi = f
      else lo = f
    }
    return hi
  }
  return Infinity
}
const clamp01 = (x) => min(1, max(0, x))
const hit = {}
// Each active body has its current end pose and the beginning of the
// still-unresolved part of its trajectory. Inactive traffic is promoted
// only after an actual collision. A stopped car can transmit the impulse
// through the rest of a queue in the very same step.
export function exchange(bodies, dt, onHit, advance = carry) {
  let count = 0
  const n = bodies.length
  if (n < 2) return count
  for (let k = 0; k < min(64, n * 12); k++) {
    let a,
      b,
      t = 1.00001
    for (let i = 0; i < n; i++) {
      const l = bodies[i]
      if (!l.dynamic) continue
      for (let j = 0; j < n; j++) {
        const r = bodies[j]
        if (i === j || (r.dynamic && j < i) || abs(l.y - r.y) > 2.063) continue
        const u = strikeTime(l, r, t)
        if (u < t) {
          a = l
          b = r
          t = u
        }
      }
    }
    if (!a || !b) break
    sample(a, t, a)
    sample(b, t, b)
    if (!overlap(a, b, hit)) break
    const j = resolve(a, b, hit)
    hit.impulse = j
    onHit(a, b, hit, t)
    a.dynamic = b.dynamic = true
    separate(a, b, hit, 0.0031)
    from(a, a.x, a.z, a.heading, t)
    from(b, b.x, b.z, b.heading, t)
    if (t < 1) {
      advance(a, dt * (1 - t))
      advance(b, dt * (1 - t))
    }
    count++
  }
  return count
}
