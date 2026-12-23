import { roadsideAt, fenceSize, reflector } from '../fences.js'
import { ground, wrap } from '../land.js'
import { markerPosts } from '../works/paddock.js'
import { shoreline as e } from '../works/bounds.js'
import { leanPost } from './delineators.js'
const { abs, floor, max } = Math
export function brushMarkers(p, b) {
  const fromX = b.fromX,
    fromZ = b.fromZ
  const dx = wrap(b.x - fromX),
    dz = b.z - fromZ
  const reach = b.radius + 2 + max(abs(dx), abs(dz))
  if (abs(b.x - e.x) < 80 + reach && abs(b.z - e.z - 72) < 26 + reach) {
    for (const a of markerPosts) {
      const x = a.x + e.x,
        z = a.z + e.z
      if (abs(x - b.x) < reach && abs(z - b.z) < reach) leanPost(p, b, x, z, ground(x, z), dx, dz)
    }
  }
  const east = floor((b.x + reach) / fenceSize),
    south = floor((b.z + reach) / fenceSize)
  for (let i = floor((b.x - reach) / fenceSize); i <= east; i++)
    for (let j = floor((b.z - reach) / fenceSize); j <= south; j++) {
      for (const o of roadsideAt(i, j)) {
        if (o.kind !== reflector) continue
        const a = o.a
        if (abs(b.x - a.x) < reach && abs(b.z - a.z) < reach) leanPost(p, b, a.x, a.z, a.y, dx, dz)
      }
    }
}
