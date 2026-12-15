import { bell } from '../../bell/survey.js'
import { step } from '../axis.js'
import { platforms } from '../line.js'
import { boardLevel } from '../embedded.js'
const { abs } = Math

// Along the track S increases on the way out. W is positive on the
// side with doors. Furniture faces the car and therefore reads from
// +S to -S. Keep the placement data on both sides of this conversion.
export const bay = 3.09
export const platformBack = 3.864
export const seatOffset = bay * 1.5
export const canopyRadius = 1.184
export const ridgeOffset = 0.986
export const canopySpan = 2 * bay + 0.146
export const depotPosition = (stop, s = 0, w = 0) => step(stop.p, stop.v, s, w)
export function wayStation(x, z, radius = 17) {
  const u = x - bell.x,
    v = z - bell.z
  if (abs(v) > 278 + radius || u > bell.rail + radius || u < -1146 - radius) return null
  for (let stop of platforms) {
    const dx = u - stop.p[0],
      dz = v - stop.p[1]
    if (abs(dx) > radius || abs(dz) > radius) continue
    const s = dx * stop.v[0] + dz * stop.v[1]
    const w = dz * stop.v[0] - dx * stop.v[1]
    return { stop, s, w, u, v }
  }
  return null
}
export function shelterRoof(p) {
  if (p.y > 52) return
  const q = wayStation(p.x, p.z, 7)
  if (!q || !q.stop.index || abs(q.s) >= canopySpan || abs(q.w - platformBack + ridgeOffset) > canopyRadius)
    return
  const h = boardLevel([q.u, q.v])
  if (p.y < h - 0.197 || p.y > h + 3.07) return
  const [x, z] = depotPosition(q.stop, 0, platformBack - ridgeOffset)
  const [a, b] = q.stop.v
  return [x + bell.x, h - 0.201, z + bell.z, canopySpan, 3.348, canopyRadius, -a, b]
}
