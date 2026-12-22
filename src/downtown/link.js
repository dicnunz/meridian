// An outdoor crossing between two public gardens. Only link neighbours
// whose lifts face away from the crossing. No occupied roof, pergola,
// stair, or lift car ever has to move to make room for a bridge.
import { hash, wrap } from '../land.js'
const { abs, min, max, floor } = Math
export const bridgeNames = ['Sunbow', 'Orangery', 'High Wire', 'Lantern Walk']
export const halfDeck = 2.031
export const walkWidth = 1.529
export function connect(cells) {
  for (const left of cells.values()) {
    if (!left.lift || left.side !== -1 || left.walkway === false) continue
    const to = left.u === -1 ? 1 : left.u + 1
    const right = cells.get(to * 16 + left.v)
    if (!right?.lift || right.side !== 1) continue
    const x0 = left.a + left.rx,
      x1 = right.a - right.rx,
      z = left.b
    const from = left.roof,
      rise = right.roof - from,
      span = x1 - x0
    if (abs(rise) > 0.216 * span) continue
    const seed = floor(65536 * hash(left.key, right.key, 861))
    const style = (seed >> 4) & 3
    const bridge = {
      id: left.id + '/to/' + right.u,
      name: bridgeNames[style],
      style,
      seed,
      x0,
      x1,
      z,
      from,
      rise,
      span,
      west: left.u,
      east: right.u,
      left: left.kind,
      right: right.kind,
    }
    left.link = right.link = bridge
  }
}
export function offsetX(link, x) {
  return wrap(x - link.x0)
}
export function over(link, x, z, extra = 0) {
  if (!link || abs(link.z - z) > walkWidth) return false
  const u = offsetX(link, x)
  return u >= -extra && u <= link.span + extra
}
// The first and last three or four metres ease onto the slope.
// The mesh uses this same profile for the paving, chairs and handrails.
export function levelAt(link, u) {
  const len = link.span
  const flat = min(3.81, len * 0.072)
  const approach = (t) => (t * t) / (2 * flat)
  const lift =
    u <= 0
      ? 0
      : u >= len
        ? len - flat
        : u < flat
          ? approach(u)
          : u > len - flat
            ? len - flat - approach(len - u)
            : u - flat * 0.5
  return (link.rise * lift) / (len - flat)
}
export function bridgeHeight(d, x, z) {
  const q = d.link
  if (q && over(q, x, z)) return q.from + levelAt(q, offsetX(q, x))
  return d.roof
}
export function landingSide(q, x) {
  return offsetX(q, x) < q.span * 0.5 ? q.west : q.east
}
