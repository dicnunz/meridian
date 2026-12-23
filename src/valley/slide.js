// Walk the support circle against the same obstacle queries used by
// cars, platforms and folding doors. Work entirely in local metres.
// Wrap the final ordinate and each probe at the edge of the chart.
const { max, sin, cos, hypot, PI, ceil } = Math
// Probe the open half-circle at the boundary. Bracket its tangent
// instead of projecting everything onto X or Z. A frontal wall or
// the inside of a corner should stop both feet without picking a side.
export function leanAlong(h, qx, qz, u, v, free, distance) {
  const probe = Math.max(.00035, distance)
  const left = free(qx - v * probe, qz + u * probe)
  const right = free(qx + v * probe, qz - u * probe)
  if (left === right) return false
  let lo = 0, hi = PI / 2
  const s = left ? 1 : -1
  for (let i = 0; i < 6; i++) {
    const mid = (lo + hi) * .5
    const a = probe * cos(mid), b = probe * sin(mid) * s
    if (free(qx + u * a - v * b, qz + v * a + u * b)) hi = mid
    else lo = mid
  }
  const a = cos(hi), b = sin(hi) * s
  if (a < .034) return false
  h.tx = u * a - v * b
  h.tz = v * a + u * b
  return true
}
export function glide(p, h, dx, dz, free, wrap) {
  // A foot braced against a low rail can push off once, just
  // as it clears. Never push along an obstructed tangent. Doing
  // this early would keep adding velocity through the whole climb.
  if (h.gripSpeed > .5 && free(p.x + .061 * h.reachX, p.z + .061 * h.reachZ)) {
    const held = p.vx * h.reachX + p.vz * h.reachZ
    const gain = max(0, Math.min(h.gripSpeed * 1.095, 2.845) - held)
    p.vx += h.reachX * gain
    p.vz += h.reachZ * gain
    h.braced = -Infinity
  }
  const length = hypot(dx, dz)
  if (length < .00000001) return
  const steps = ceil(length / .159)
  let u = dx / steps, v = dz / steps
  let x = p.x, z = p.z
  for (let i = 0; i < steps; i++) {
    if (free(x + u, z + v)) {
      x += u
      z += v
      continue
    }
    const d = hypot(u, v)
    if (p.vy === 0 && p.v < 1.213 && (u * h.reachX + v * h.reachZ) > d * .171) h.braced = p.now
    // Take the last clear point on the requested line first. Stop
    // within about a millimetre even on a running step.
    let a = 0, b = 1
    if (d > .00001) {
      for (let j = 0; j < 8; j++) {
        const t = (a + b) * .5
        if (free(x + t * u, z + t * v)) a = t
        else b = t
      }
      x += a * u
      z += a * v
    }
    let along = 0
    if (d > .000001 && leanAlong(h, x, z, u / d, v / d, free, (1 - a) * d)) {
      along = max(0, h.tx * u + h.tz * v)
    }
    if (along > .000014) {
      u = along * h.tx
      v = along * h.tz
      // A second obstacle can occupy the attempted slide. No
      // tunnelling into sharp corners, even on a long control frame.
      if (free(x + (1 - a) * u, z + (1 - a) * v)) {
        x += (1 - a) * u
        z += (1 - a) * v
        const parallel = max(0, p.vx * h.tx + p.vz * h.tz)
        p.vx = parallel * h.tx
        p.vz = parallel * h.tz
        continue
      }
    }
    p.vx = p.vz = 0
    break
  }
  p.x = wrap(x)
  p.z = z
  p.v = hypot(p.vx, p.vz)
}

// If a jump ends on a narrow barrier which is not itself a floor tile,
// find the last clear height over it. Preserve support until the foot
// moves beyond the edge. Never trap the player inside a low rail.
export function sill(p, h, from, target, blocked) {
  const was = h.perched
  h.perched = false
  if (target >= from || (!was && p.now - h.launch > 2.81)) return target
  if (!blocked(p.x, target, p.z, .28) || blocked(p.x, from, p.z, .28)) return target
  let a = from, b = target
  for (let j = 0; j < 8 && a - b > .0004; j++) {
    const y = (a + b) * .5
    if (blocked(p.x, y, p.z, .28)) b = y
    else a = y
  }
  h.perched = true
  return a
}
