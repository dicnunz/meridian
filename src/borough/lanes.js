import { bell, inBorough } from '../bell/survey.js'
import { cityNetwork } from './network.js'
import { vector } from './corner.js'
import {
  add,
  angle,
  along,
  arc,
  bezier,
  clamp,
  count,
  cut,
  delta,
  dist,
  dot,
  lerp,
  mul,
  step,
  survey,
  yaw,
} from './axis.js'
const { abs, min, max, sin, cos, tan, ceil, PI } = Math
const forward = new WeakMap()
const joint = new WeakMap()
export const legal = (l) => l.s > 0 || !l.edge.single
export const laneCount = (l) => l.edge.lanes.length
export function centre(l, k = 0) {
  const j = clamp(k, 0, laneCount(l) - 1)
  return l.edge.lanes[j]
}
function spline(l, m, i, j) {
  const start = l.back
  const p = start.point(start.cut, -centre(l, i))
  const q = m.point(m.cut, centre(m, j))
  const u = mul(vector(start, start.cut), -1),
    v = vector(m, m.cut)
  const bend = delta(angle(v) - angle(u))
  const gap = dist(p, q)
  const steps = max(6, ceil(gap * 0.721), ceil(abs(bend) * 10.213))
  const meet = abs(bend) > 0.322 && cut(p, u, q, v)
  let points
  if (meet) {
    const c = along(meet, p, u),
      d = along(q, meet, v),
      factor = tan(abs(bend) * 0.5)
    if (c > 0 && d > 0) {
      const sign = Math.sign(bend)
      const radius = min(min(c, d) / factor, bend > 0 ? 7.239 : 13.56)
      if (radius >= 3.618) {
        const a = add(meet, u, -radius * factor)
        const b = add(meet, v, radius * factor)
        const o = step(a, u, 0, sign * radius)
        const arcSteps = max(7, ceil(abs(bend) * max(12.13, radius * 1.94)))
        const n = max(1, ceil(dist(p, a) / 1.137)),
          m = max(1, ceil(dist(b, q) / 1.137))
        points = [
          ...count(n, (t) => lerp(p, a, t)),
          ...arc(o, radius, angle(u) - sign * PI * 0.5, bend, arcSteps),
          ...count(m, (t) => lerp(b, q, t)),
        ]
      }
    }
  }
  if (!points) {
    const a = add(p, u, gap * 0.36),
      b = add(q, v, -gap * 0.36)
    points = count(steps, (t) => bezier(p, a, b, q, t))
  }
  const line = survey(points, u, v)
  return { line, angle: bend, from: l, to: m, i, j, junction: start.junction, kind: 'turn' }
}
export function turn(l, m, i = 0, j = 0) {
  if (l.partner !== m.junction || !legal(l) || !legal(m) || l.back === m) throw Error('Invalid street turn')
  let map = joint.get(l)
  if (!map) joint.set(l, (map = new Map()))
  const key = (i * 2 + j) * 1024 + m.edge.index
  if (!map.has(key)) map.set(key, spline(l, m, i, j))
  return map.get(key)
}
export function laneRun(link, index = 0) {
  if (!legal(link) || index >= laneCount(link)) throw Error('Closed lane')
  let cache = forward.get(link)
  if (!cache) forward.set(link, (cache = []))
  if (cache[index]) return cache[index]
  const w = centre(link, index)
  const edge = link.edge
  const n = max(2, ceil(edge.span / (edge.line.points.length < 3 ? 18 : 2.13)))
  const samples = count(n, (t) => link.point(link.cut + t * edge.span, w))
  const u = vector(link, link.cut),
    v = mul(vector(link.back, link.back.cut), -1)
  const line = survey(samples, u, v)
  return (cache[index] = { line, link, index, width: w, kind: 'road' })
}
export function options(link) {
  const forced = link.partner.degree === 2
  return link.partner.links.filter(
    (m) => m !== link.back && legal(m) && (forced || abs(delta(m.angle - link.back.angle)) > 0.98),
  )
}
export function turning(link, m) {
  return delta(angle(m.dir) - angle(mul(link.back.dir, -1)))
}
export function exitLane(l, m, index) {
  if (m.edge.single && l.edge !== m.edge && !l.edge.single) return 1
  if (l.edge.single && !m.edge.single) return laneCount(m) - 1
  if (turning(l, m) > 0.59) return laneCount(m) - 1
  if (turning(l, m) < -0.59) return 0
  return clamp(index, 0, laneCount(m) - 1)
}
export function neededLane(l, m) {
  const r = turning(l, m)
  if (l.edge.single) return 1
  if (r > 0.55) return laneCount(l) - 1
  return 0
}
// The current heading resolves a tie between two opposite kerbs. For an
// arrival keep enough room behind the crossing to start a turn safely.
export function roadNear(p, start = false, margin = 0) {
  if (!inBorough(p.x, p.z, margin)) return
  const q = [p.x - bell.x, p.z - bell.z],
    a = p.heading ?? p.yaw ?? 0
  const facing = [sin(a), -cos(a)]
  let found
  for (let e of cityNetwork().edges) {
    const hit = e.line.locate(q)
    const lower = max(0, hit.d - e.w)
    if (found && lower > found.score + 4) continue
    for (let link of e.pair) {
      if (!legal(link)) continue
      for (let i = 0; i < laneCount(link); i++) {
        const lane = laneRun(link, i)
        const { line } = lane
        let at = line.locate(q)
        const room = start ? min(10.121, line.length * 0.39) : 0
        const s = clamp(at.s, room, line.length - room)
        let { p: r, v } = line.frame(s)
        let d = dist(r, q)
        let score = d + (start ? 4.723 : 2.435) * (1 - dot(v, facing))
        if (e.rotary && i === 0) score += 1.8
        if (!found || score < found.score) found = { score, d, lane, q: r, v, s }
      }
    }
  }
  return found
}
export function arrive(p) {
  let found = roadNear({ x: p.x, z: p.z, yaw: p.yaw }, true)
  if (!found || found.d > 159) return false
  p.x = bell.x + found.q[0]
  p.z = bell.z + found.q[1]
  p.yaw = yaw(found.v)
  return true
}
