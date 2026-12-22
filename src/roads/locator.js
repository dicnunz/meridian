// Snap saved road views to the closest *travelled lane*, including a
// curved bridge passing to one side of its old straight alignment. This
// never moves a car the player actually takes from a parking space.
import { wrapDelta } from './frame.js'
import { streets } from './state.js'
import { roadsInBox } from './range.js'
import { projection } from './tiles.js'
import { service } from './pulse.js'
import { atLane, beside } from './movements.js'
const { sin, cos, atan2, min, max, hypot, abs } = Math

export function nearestLane(x, z, heading) {
  const net = streets()
  if (!net) return null
  const { lanes } = service(net)
  const q = {},
    k = {},
    fx = sin(heading),
    fz = -cos(heading)
  let best = null,
    score = Infinity
  for (const r of [32, 180, 640, 1800, 4500, 12500]) {
    roadsInBox(net, x - r, z - r, x + r, z + r, (edge) => {
      projection(edge, x, z, q)
      if (q.distance > score + 3 || q.distance > r + 3) return
      const dir = fx * q.dx + fz * q.dz >= 0 ? 1 : -1
      const l = lanes[edge.id * 2 + (dir < 0 ? 1 : 0)]
      const at = max(l.start, min(l.finish, beside(l, q.u) - l.offset))
      atLane(l, at, k)
      const dx = wrapDelta(k.x - x),
        dz = k.z - z
      const d = hypot(dx, dz)
      const rank = d + 5.38 * (1 - abs(fx * k.fx + fz * k.fz))
      if (rank >= score) return
      best = { lane: l, at, x: wrapDelta(x + dx), z: k.z, heading: atan2(k.fx, -k.fz), distance: d }
      score = rank
    })
    if (score < r - 3) break
  }
  return best
}
export function joinCounty(p) {
  const q = nearestLane(p.x, p.z, p.yaw)
  if (!q) return false
  p.x = q.x
  p.z = q.z
  p.yaw = q.heading
  return true
}
