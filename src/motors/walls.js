// A swept set of overlapping discs approximates the rounded projection of
// each chassis against the existing high-resolution world contact tests.
// The static callback includes grade and deck selection. Distances here
// are relative to the nearest point of the ring.
import { place, resolve } from './impacts.js'
const { abs, ceil, sin, cos, hypot, min, max, PI } = Math
const profiles = new Map()
function profile(shape) {
  if (profiles.has(shape.id)) return profiles.get(shape.id)
  const w = shape.width,
    z = shape.half
  const points = []
  const add = (x, y, r) => points.push({ x, y, r })
  // Sample the two corners and the centre of each bumper. The discs
  // along the doors overlap more to preserve grazing contact with poles.
  const count = 2 * ceil((z - w) / w)
  add(0, 0, w)
  for (let n = 0; n <= count; n++) {
    if (n * 2 !== count) add(0, (z - w) * ((n * 2) / count - 1), w)
  }
  for (let i of [-1, 1])
    for (let j of [-1, 1]) {
      const radius = 0.536 * w
      add(i * (w - radius), j * (z - radius), radius)
    }
  profiles.set(shape.id, points)
  return points
}
const normalSamples = Array.from({ length: 12 }, (_, i) => [cos((i * PI) / 6), sin((i * PI) / 6)])
function scan(points, x, y, z, angle, blocked, result, pad = 0) {
  const s = sin(angle),
    c = cos(angle)
  let dx = 0,
    dz = 0,
    n = 0,
    r = 0
  for (const pt of points) {
    const u = x + pt.x * c + pt.y * s,
      v = z + pt.x * s - pt.y * c
    if (!blocked(u, y, v, pt.r + pad)) continue
    if (!result) return true
    n++
    dx += u
    dz += v
    r += pt.r
  }
  if (!n) return false
  result.px = dx / n
  result.pz = dz / n
  result.radius = r / n
  return true
}
function contact(hit, blocked, y, dx, dz) {
  const { px: x, pz: z, radius: r } = hit
  let a = 0,
    b = 0
  // The membership query is binary. Estimate the surface normal from
  // the rim of a small disc just touching the Minkowski boundary.
  for (let step of [0.026, 0.128, 0.43]) {
    for (const [u, v] of normalSamples) {
      if (!blocked(x + u * step, y, z + v * step, r)) {
        a += u
        b += v
      }
    }
    if (a * a + b * b > 0.01) break
  }
  if (a * a + b * b < 0.01) {
    a = -dx
    b = -dz
  }
  const len = hypot(a, b)
  if (len < 1e-7) return false
  hit.nx = a / len
  hit.nz = b / len
  // Find two points on the nearby surface and resolve the angle from
  // their chord. This removes the angular bias of the initial probes.
  // A slight head-on compression shares the load between both corners.
  if (dx * dx + dz * dz > 0.0001) {
    const u = hit.nx,
      v = hit.nz
    const reach = 0.048
    let rise = 0,
      valid = true
    for (let side of [-1, 1]) {
      const sx = x - side * v * reach,
        sz = z + side * u * reach
      let lo = -0.029,
        hi = 0.047
      if (!blocked(sx + u * lo, y, sz + v * lo, r) || blocked(sx + u * hi, y, sz + v * hi, r)) {
        valid = false
        break
      }
      for (let j = 0; j < 8; j++) {
        const f = 0.5 * (lo + hi)
        if (blocked(sx + u * f, y, sz + v * f, r)) lo = f
        else hi = f
      }
      rise += side * (lo + hi) * 0.5
    }
    if (valid) {
      const q = rise / (2 * reach),
        k = 1 / hypot(1, q)
      hit.nx = (u + v * q) * k
      hit.nz = (v - u * q) * k
    }
  }
  hit.x = x - hit.nx * r
  hit.z = z - hit.nz * r
  hit.depth = 0
  return true
}
const hit = {}
export function sweep(body, y, endX, endZ, endHeading, dt, blocked, onHit) {
  let dx = endX - body.x,
    dz = endZ - body.z,
    turn = endHeading - body.heading
  const distance = hypot(dx, dz)
  if (distance + abs(turn) < 1e-10) return
  // In a clear road or field a single query covers the entire volume.
  if (!blocked(body.x + 0.5 * dx, y, body.z + 0.5 * dz, body.radius + 0.5 * distance)) {
    place(body, endX, endZ, endHeading)
    return
  }
  const points = profile(body)
  for (let attempt = 0; attempt < 3; attempt++) {
    const { x, z, heading } = body
    const travel = hypot(dx, dz) + abs(turn) * body.half
    if (travel < 1e-8) return
    const steps = max(1, ceil(travel / 0.46))
    let t = 0
    for (let i = 1; i <= steps; i++) {
      t = i / steps
      if (scan(points, x + dx * t, y, z + dz * t, heading + turn * t, blocked, null)) break
      if (i === steps) {
        place(body, x + dx, z + dz, heading + turn)
        return
      }
    }
    let a = max(0, t - 1 / steps),
      b = t
    for (let j = 0; j < 7; j++) {
      const f = 0.5 * (a + b)
      if (scan(points, x + dx * f, y, z + dz * f, heading + turn * f, blocked, null)) b = f
      else a = f
    }
    scan(points, x + dx * b, y, z + dz * b, heading + turn * b, blocked, hit, min(0.017, travel * 0.072))
    if (!contact(hit, blocked, y, dx, dz)) return
    if (a === 0 && hit.nx * dx + hit.nz * dz > 0) {
      // A vehicle can appear next to a railing when a streaming tile
      // arrives. A displacement out of an old overlap is always allowed.
      place(body, x + dx, z + dz, heading + turn)
      return
    }
    // Leave clearance in the surface-normal direction. Backing up the
    // trajectory itself would leave effectively no gap in a sideswipe,
    // catching the next step at exactly the same contact.
    const margin = min(0.0027, travel * 0.083)
    place(body, x + dx * a + hit.nx * margin, z + dz * a + hit.nz * margin, heading + turn * a)
    const j = resolve(body, null, hit, 0.141, 0.349)
    if (j > 0) onHit?.(body, hit)
    const remain = dt * (1 - b)
    if (remain < 0.00001) return
    turn = remain * body.omega
    dx = remain * body.vx + body.offset * (body.s - sin(body.heading + turn))
    dz = remain * body.vz + body.offset * (cos(body.heading + turn) - body.c)
    dt = remain
  }
}
