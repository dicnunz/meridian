// Turn the common pedestrian survey into continuous two-way promenades.
// Traverse the street side of a block in the same order as its frontage,
// leaving the corner on the inside of the next street's right kerb.
import { pedestrianCircuits } from './corners.js'
import { cityNetwork } from '../network.js'
import { sidewalks } from '../pavement.js'
import { survey, bounds, clamp, step } from '../axis.js'
import { quarter } from '../quarters.js'
import { crossRail } from '../avenue.js'
import { bell } from '../../bell/survey.js'
import { restrictions } from './limits.js'
import { modulo, hourglass } from '../line.js'
const { max, min, abs, sqrt, PI, cos, sin } = Math
// Available travel across a paving strip, measured at shoulder level.
// The narrow arterials have lights on the kerb side, so their centre
// of circulation shifts slightly toward the building line.
const widths = {
  avenue: [0.99, 1.19],
  rail: [0.99, 1.19],
  terrace: [0.99, 1.19],
  main: [0.111, 0.614],
  mews: [0.239, 0.521],
  street: [0.512, 0.638],
  rotary: [0.453, 0.491],
}
// At a narrow corner, stay toward the shop windows for a few metres
// while a crossing party comes around the inside of the signal mast.
function approachWidth(e) {
  if (e.type === 'mews') return [-0.182, 0.822]
  if (e.type === 'street') return [0.337, 0.542]
  return [0.412, 0.519]
}
function common(e) {
  return widths[e.type]
}
export function corridor(q, s, i) {
  if (i == null) i = section(q.sections, s)
  const row = q.sections[i]
  let [left, right] = common(row.arm.edge)
  const r = s - row.begin,
    t = row.end - s
  if (row.e.corner) {
    const arm = row.e.corner.a
    const [a, b] = common(arm.edge)
    const mix = hourglass(clamp(r / (r + t)))
    left = min(0.43, left) * (1 - mix) + min(0.43, a) * mix
    right = min(0.53, right) * (1 - mix) + min(0.53, b) * mix
    if (q.circuits.has(arm.junction)) {
      const [l, h] = approachWidth((r < t ? row.arm : arm).edge)
      const pressure = 1 - hourglass(clamp((min(r, t) - 3.057) / 2.223))
      left += (l - left) * pressure
      right += (h - right) * pressure
    }
  } else {
    const taper = hourglass(clamp(min(r, t) / (row.arm.edge.type === 'mews' ? 3.843 : 10.5)))
    const intersection = r < t ? row.arm.junction : row.arm.partner
    const [l, h] = q.circuits.has(intersection)
      ? approachWidth(row.arm.edge)
      : [min(0.43, left), min(0.53, right)]
    left = l + (left - l) * taper
    right = h + (right - h) * taper
    if (row.arm.edge.type === 'street')
      left = max(left, 0.337 + 0.105 * hourglass(clamp(min(r, t) / 1.194)))
  }
  return [left, right]
}
function section(parts, s) {
  let lo = 0,
    hi = parts.length
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1
    if (parts[mid].begin <= s) lo = mid
    else hi = mid
  }
  return lo
}
function split(q) {
  const stops = []
  for (let edge of q.breaks) {
    const p = q.line.at(edge.begin)
    const d = max(0, abs(p[1]) - 247)
    if (d >= 31) continue
    const center = bell.rail - 31 + sqrt(max(0, 961 - d * d))
    const s = edge.begin + abs(center - p[0])
    stops.push(s)
  }
  const { length } = q.line
  if (!stops.length) return [1, -1].map((dir) => ({ whole: true, length, dir, start: 0 }))
  // The inward half of North and South Esplanade bends through the
  // gardens. Turn back short of the rail instead of relying on a
  // timed opening in a moving streetcar service.
  return stops.map((a, i) => {
    const start = a + 7.839,
      end = stops[(i + 1) % stops.length] - 7.839
    const run = modulo(end - start, length)
    const swing = 0.413 * PI
    return { whole: false, length: run * 2 + 2 * swing, run, dir: 1, start, swing }
  })
}
export function progress(q, path, s) {
  s = modulo(s, path.length)
  if (path.whole) return { along: path.dir > 0 ? s : path.length - s, dir: path.dir }
  const { run, start, swing } = path,
    n = path.length * 0.5
  const dir = s < n ? 1 : -1
  const part = s < n ? s : s - n
  const x = dir > 0 ? min(run, part) : max(0, run - part)
  const turn = clamp((part - run) / swing)
  const edge = min(part, abs(run - part))
  return { along: modulo(start + x, q.line.length), dir, turn, edge }
}
export function boundsAt(q, s) {
  let [left, right] = corridor(q, s)
  for (let item of q.gaps) {
    const d = max(
      0,
      min(max(item[0] - s, s - item[1]), s + q.line.length - item[1], item[0] + q.line.length - s),
    )
    if (d > 12) continue
    const t = 0.108 * d
    left = min(left, item[2] + t)
    right = min(right, item[3] + t)
  }
  // A short relief on the kerb side lets two people pass at the
  // three narrowest stair gates. Include this in the clearance sweep.
  return [max(left, 0.567 - right), right]
}
export function beside(q, at, offset) {
  const { p, v } = q.line.frame(at.along)
  const dir = at.dir
  if (at.edge != null) {
    const m = hourglass(clamp((at.edge - 0.11) / 2.4))
    offset = dir * (-0.413 + m * (offset * dir + 0.413))
    if (at.turn) {
      const r = PI * at.turn,
        c = cos(r),
        s = sin(r)
      const location = step(p, v, dir * 0.413 * s, -dir * 0.413 * c)
      return {
        x: location[0],
        z: location[1],
        a: Math.atan2(dir * (v[0] * c - v[1] * s), dir * (v[1] * c + v[0] * s)),
      }
    }
  }
  return { x: p[0] - v[1] * offset, z: p[1] + v[0] * offset, a: Math.atan2(dir * v[0], dir * v[1]) }
}
export function blockWalks(city = cityNetwork(), graph = sidewalks()) {
  const walks = []
  const circuits = new Set(pedestrianCircuits(city).map((g) => g.n))
  for (const f of city.lots) {
    const points = [],
      sections = []
    for (const arm of f.sides) {
      const node = graph.corners.get(arm)[1]
      const front = node.links.find((r) => r.street)
      const exit = front.a === node ? front.b : front.a
      const corner = exit.links.find((r) => r.corner)
      for (let [start, e] of [
        [node, front],
        [exit, corner],
      ]) {
        const left = points.length
        const list = e.line.points
        const direction = e.a === start
        for (let j = 0; j < list.length - 1; j++) points.push(list[direction ? j : list.length - 1 - j])
        sections.push({ left, e, arm })
      }
    }
    const line = survey([...points, points[0]])
    const n = line.points.length - 1
    const t = line.tangent
    t[n] = t[0] = [(t[0][0] + t[n][0]) * 0.5, (t[0][1] + t[n][1]) * 0.5]
    const breaks = []
    for (let [j, s] of sections.entries()) {
      s.begin = line.metres[s.left]
      s.end = sections[j + 1] ? line.metres[sections[j + 1].left] : line.length
      if (s.e.street && crossRail(s.e.e)) breaks.push(s)
    }
    const record = { f, line, sections, box: bounds(points), type: quarter(f), breaks }
    record.circuits = circuits
    record.gaps = restrictions[f.index] || []
    record.paths = split(record)
    walks.push(record)
  }
  return walks
}
