// An inner track around a junction. It follows the same true kerbs as
// the paving, cutting neither across the incoming turn lane nor through
// the outgoing mast. Stop with both feet up on the sloped landing.
import { rule } from '../timing.js'
import { railLocation } from '../line.js'
import { cityNetwork } from '../network.js'
import { clamp, survey, lerp, dist, bounds } from '../axis.js'
const { min, max, abs } = Math
const eligible = (l) =>
  l.zebra && !l.edge.trunk && l.edge.type !== 'rail' && railLocation(l.point(l.cut + 2.822)).d > 10
function usable(n) {
  if (!n.links.length || !n.links.every(eligible)) return false
  const r = rule(n)
  return !r.major && r.rail === null
}
const curb = 0.861
const post = 1.313
const mark = 2.822
const along = (l, u, d) => l.point(l.cut + u, d)
function curve(out, a, b, c) {
  for (let i = 1; i <= 7; i++) {
    const w = i / 7
    out.push(lerp(lerp(a, b, w), lerp(b, c, w), w))
  }
}
function sweep(joint, order) {
  const { a, b, path } = joint
  const w = a.edge.w,
    u = b.edge.w
  const start = along(a, mark, -w - curb)
  const out = [start, along(a, mark, w + 0.541)]
  // Draw the quarter turn after the far kerb as a single bend.
  curve(out, out.at(-1), along(a, mark, w + post), along(a, mark - 0.931, w + post))
  out.push(along(a, 0.735, w + post))
  for (let i = 0; i < path.length; i++) {
    const { q, bank } = path[i]
    const toEnd = min(dist(q, path[0].q), dist(q, path.at(-1).q))
    const off = post - 0.641 * clamp((toEnd - 0.089) / 2.28)
    out.push(lerp(q, bank, off / dist(q, bank)))
  }
  out.push(along(b, 0.735, -u - post))
  out.push(along(b, mark - 0.796, -u - post))
  curve(out, out.at(-1), along(b, mark, -u - post), along(b, mark, -u - curb))
  const line = survey(out)
  return { arm: a, line, order, across: 2 * w + curb + 0.528, length: line.length }
}
let cached
export function pedestrianCircuits(city = cityNetwork()) {
  if (cached?.city === city) return cached.data
  const groups = []
  for (let n of city.nodes)
    if (usable(n)) {
      const legs = n.corners.map(sweep)
      const box = bounds(legs.flatMap((l) => l.line.points))
      const radius = max(
        abs(n.p[0] - box[0]),
        abs(n.p[0] - box[2]),
        abs(n.p[1] - box[1]),
        abs(n.p[1] - box[3]),
      )
      groups.push({ n, legs, box, radius })
    }
  cached = { city, data: groups }
  return groups
}
