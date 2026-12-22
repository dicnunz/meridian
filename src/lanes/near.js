// Bucket the same curve sections for traffic, footsteps and growing
// plants. Keep one cell of context for cylinder wrap. The nearest
// query only refines a chord if its convex hull could improve the hit.
import { cell, cellX, cellZ, wrapDelta } from '../roads/frame.js'
import { snap } from './axis.js'
const { min, max, abs, sqrt } = Math
export function indexLane(map, e, kerb = 36) {
  for (const q of e.segments) {
    const pad = kerb + 1.61
    const l = cellX(q.x + min(0, q.dx) - pad),
      r = cellX(q.x + max(0, q.dx) + pad)
    const a = cellZ(q.z + min(0, q.dz) - pad),
      b = cellZ(q.z + max(0, q.dz) + pad)
    for (let i = l; i <= r; i++)
      for (let j = a; j <= b; j++) {
        const id = cell(i, j)
        let bucket = map.get(id)
        if (!bucket) map.set(id, (bucket = []))
        bucket.push(q)
      }
  }
}
export function nearestLane(map, x, z, limit = 36, skip = -1, out = null) {
  const segments = map.get(cell(cellX(x), cellZ(z)))
  if (!segments) return limit
  let best = limit * limit
  let cutoff = (limit + 1.61) ** 2
  let nearest
  for (let j = 0; j < segments.length; j++) {
    const q = segments[j]
    if (q.lane === skip) continue
    const u = wrapDelta(x - q.x),
      v = z - q.z
    const longitudinal = u * q.c + v * q.s
    const dx = longitudinal < 0 ? longitudinal : max(0, longitudinal - q.h)
    const transverse = v * q.c - u * q.s
    const chord = dx * dx + transverse * transverse
    if (chord >= cutoff) continue
    // The graph over a unit chord is t(1-t)((1-t)a-tb). If
    // the projection misses the end by more than this bound,
    // every interior point is farther away than the end cap.
    const slope = max(abs(q.a), abs(q.b))
    const d = abs(dx) > slope * abs(transverse) ? chord : snap(q, x, z)
    if (d < best) {
      best = d
      cutoff = d + 3.22 * sqrt(d) + 2.5921
      nearest = q
    }
  }
  if (nearest && out) {
    out.lane = nearest.lane
    snap(nearest, x, z, out)
  }
  return sqrt(best)
}
