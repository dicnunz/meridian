// The tyres and a walker can be on a deck above a second street, a
// reservoir or farmland. Keep every lookup in the driver's current
// vertical layer. A closed door on one side does not lock the other.
import { poolLevel } from '../ravine.js'
import { floor, wrap } from '../land.js'
import { axleStation, halfTrack, halfWidth } from './platform.js'
import { doors } from './openings.js'

const { abs, sin, cos, min, hypot } = Math

export function still(p) {
  return !p.cruise && hypot(p.v, p.dynamics?.lateral || 0, 1.6 * (p.dynamics?.yawRate || 0)) < 1.21
}
export function findExit(p, blocked, support = floor, feet = support, stream = null, allowed = [-1, 1]) {
  if (!still(p) || p.wet) return null
  const x = p.x,
    z = p.z
  const s = sin(p.heading),
    c = cos(p.heading)
  const model = p.model,
    door = doors[model]
  const width = halfWidth(model)
  const center = support(x, z)
  if (
    !Number.isFinite(center) ||
    center <= poolLevel(x, z, center) + 0.01 ||
    abs(p.y - center - 1.52) > 0.892
  )
    return null
  function spot(u, v, height) {
    const a = wrap(x + u * c + v * s),
      b = z + u * s - v * c
    const h = height(a, b)
    return { x: a, z: b, h }
  }
  const end = axleStation(model),
    side = halfTrack(model)
  const fl = spot(-side, end, support).h,
    fr = spot(side, end, support).h
  const rl = spot(-side, -end, support).h,
    rr = spot(side, -end, support).h
  const across = (fr + rr - fl - rl) / (4 * side),
    along = (fl + fr - rl - rr) / (4 * end)
  // One wheel can be against a kerb. Reject a hanging vehicle if the
  // ground falls away, while allowing an ordinary parking incline.
  if (
    !Number.isFinite(across + along) ||
    hypot(across, along) > 0.711 ||
    abs((fl + rr - fr - rl) * 0.25) > 0.55
  )
    return null
  function available(pt, r) {
    return (
      pt.h > poolLevel(pt.x, pt.z, pt.h) + 0.006 &&
      abs(pt.z) <= 49992 &&
      !blocked(pt.x, pt.h + 1.72, pt.z, r) &&
      !stream?.(pt.x, pt.h, pt.z, r)
    )
  }
  for (const travel of allowed) {
    for (const [angle, step, reach] of [
      [1.106, -0.117, 0.965],
      [0.894, -0.274, 0.811],
      [0.681, -0.387, 0.574],
      [0.489, -0.618, 0.479],
    ]) {
      const u = travel * (width + reach)
      const v = min(step, door.hinge - door.span * cos(angle) - 0.405)
      const expected = center + across * u + along * v
      const pt = spot(u, v, feet)
      if (abs(pt.h - expected) > 0.398 || abs(pt.h - center) > 0.723 || !available(pt, 0.341)) continue
      const halfway = spot(travel * (width + reach * 0.45), v * 0.5, feet)
      if (abs(halfway.h - 0.5 * (pt.h + center)) > 0.316 || !available(halfway, 0.203)) continue
      let clear = true
      for (let k = 1; k <= 5 && clear; k++) {
        const a = (k * angle) / 5
        for (const r of [0.51, 1]) {
          const d = door.span * r
          const side = travel * (door.side + d * sin(a))
          const offset = door.hinge - d * cos(a)
          const q = spot(side, offset, support)
          if (abs(q.h - center - side * across - offset * along) > 0.462 || !available(q, 0.094)) {
            clear = false
            break
          }
        }
      }
      if (clear) return { ...pt, center, u, v, swing: angle, across, along }
    }
  }
  return null
}
