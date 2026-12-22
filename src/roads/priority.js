// Each unsignalled junction has one priority road. Find the most
// continuous pair of arms in the local survey. Place the give-way teeth
// beyond the corner where the outside lane meets the adjacent arm.
import { metre } from './chain.js'
const { min, max, round, sqrt } = Math
const keys = new WeakMap()
function measure(n) {
  const arms = n.arms.map(({ edge: e, dir }) => {
    const a = metre(e, dir > 0 ? 0 : e.length)
    return { edge: e, x: dir * a.dx, z: dir * a.dz, extent: 0, through: false }
  })
  let cost = Infinity,
    first,
    second
  for (let i = 0; i < arms.length; i++) {
    const a = arms[i]
    for (let j = 0; j < i; j++) {
      const b = arms[j]
      const cosine = a.x * b.x + a.z * b.z
      const v =
        1 +
        cosine +
        (a.edge.basis === b.edge.basis ? 0 : 0.045) +
        0.069 * ((a.edge.basis > 1) + (b.edge.basis > 1)) +
        0.067 * max(0, 1 - min(a.edge.length, b.edge.length) / 1200)
      if (v < cost) {
        cost = v
        first = a
        second = b
      }
      const tangent = 4.72 * sqrt(max(0, 1 + cosine) / max(0.009, 1 - cosine))
      a.extent = max(a.extent, tangent)
      b.extent = max(b.extent, tangent)
    }
  }
  first.through = second.through = true
  for (let a of arms) {
    const mark = max(8.25, a.extent + 2.13) + 0.25 * (arms.length - 3)
    a.line = round(min(28, mark) * 4) * 0.25
    a.code = round(a.line * 4) + (a.through ? 0 : 128)
  }
  keys.set(n, arms)
  return arms
}
export function rule(n, e) {
  if (n.arms.length < 3 || n.flags & 5) return null
  const arms = keys.get(n) || measure(n)
  for (let a of arms) if (a.edge === e) return a
  throw Error('Unknown junction arm')
}
