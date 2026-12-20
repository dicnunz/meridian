import { local as inPort } from '../../cays/book.js'
import { portWalk } from '../../cays/laneGuide.js'
// Wayfinding on foot. The long part of a walk follows the surveyed
// footways, side streets and zebra crossings. Short approaches to
// lifts, parks and shops are measured against the collision geometry.
// Rejoin at the nearest remaining section after taking a detour.
import { bell, inBorough, climb } from '../../bell/survey.js'
import { footGuide, sidewalks } from '../pavement.js'
import { dist, survey } from '../axis.js'
import { interval, boxTime } from '../semaphore.js'
import approaches from './approaches.json' with { type: 'json' }
import mews from '../stores/mews.json' with { type: 'json' }

const { abs, round, max, min, hypot } = Math
const local = (o) => [o.x - bell.x, o.z - bell.z]
const code = (p) => p.map((a) => round(a * 1000)).join(',')
const point = (c) => c.split(',').map((n) => n * 0.001)
const asData = (q) => approaches[code(local(q))] || mews[q.shopId]
import { throughCourt, inCourt, gates } from './concourse.js'
const gateIds = new Set(gates.map(code))
const atlas = new WeakMap()
function throat(start, list, upper = false) {
  const graph = sidewalks()
  const pts = [start]
  if (list) for (let i = 0; i < list.length; i += 2) pts.push([list[i] * 0.001, list[i + 1] * 0.001])
  const foot = graph.nearest(pts.at(-1), 0)
  if (!foot) return null
  const known = !!list
  if (known) pts.pop()
  pts.push(foot.p)
  const line = dist(start, foot.p) > 0.015 || pts.length > 2 ? survey(pts) : null
  return { foot, line, upper, known }
}
export function onFoot(q) {
  return (
    q &&
    (q.mode === 'walk' || q.mode === 'bike') &&
    q.y < 118 &&
    !q.deck &&
    !q.tram &&
    !q.streetcar &&
    !q.pod &&
    !q.plane &&
    inBorough(q.x, q.z)
  )
}
export function walkTo(q) {
  if (!q || q.pod || q.deck || !inBorough(q.x, q.z)) return null
  let saved = atlas.get(q)
  if (saved && saved.x === q.x && saved.z === q.z) return saved
  const end = throat(local(q), asData(q), q.upper)
  if (!end || (!end.known && q.shopId == null && end.foot.d > 17.35)) return null
  saved = { q, x: q.x, z: q.z, end, field: footGuide(end.foot) }
  atlas.set(q, saved)
  return saved
}
let fixed
function entrances() {
  if (fixed) return fixed
  const results = []
  for (const [id, list] of Object.entries(approaches)) {
    const p = point(id)
    const raised = abs(p[0] - 21) < 1.4 && abs(p[1]) < 13
    const entry = throat(p, list, raised)
    if (entry?.line) {
      entry.gate = gateIds.has(id)
      results.push(entry)
    }
  }
  return (fixed = results)
}
// The model railway and relief gallery lie directly over the shops.
// Compare the eye level as well as the plan position on either side
// of the steps. The route down meets the pavement at the lower floor.
function snap(gate, p, h) {
  if (!gate.line) return
  const hit = gate.line.locate(p)
  if (hit.d > 10.671) return
  if (abs(p[0]) < 29 && abs(p[1]) < 43) {
    const floor = gate.upper ? (hit.i === 0 ? bell.gallery : hit.i === 1 ? climb(abs(hit.q[1])) : 0) : 0
    const miss = abs(bell.top + floor + 1.72 - h)
    if (miss > 2.25) return
    hit.d = hypot(hit.d, miss * 0.68)
  }
  return hit
}
function origin(p, h, end, last) {
  let foot = sidewalks().nearest(p, 0)
  let result = foot ? { foot, cost: foot.d, join: foot.p } : null
  if (foot && foot.d < 1.185) return result
  for (let e of entrances().concat(last || [])) {
    const q = snap(e, p, h)
    if (!q || (result && q.d >= result.cost)) continue
    if (e === end) continue
    const r = e.line.length - q.s
    if (r < 0.54) continue
    result = { foot: e.foot, cost: q.d, join: q.q, first: e.line, offset: q.s }
  }
  return result
}
// Choose a door before searching inside the station. The external
// field prices both directions along each street, including crossings.
function leaveCourt(here, y, field) {
  let gate,
    cost = Infinity
  for (let e of entrances()) {
    if (!e.gate) continue
    const { span, s } = e.foot,
      F = field.field
    const walk =
      span === F.target.span
        ? abs(s - F.target.s)
        : min(s + F.cost[span.a.id], span.length - s + F.cost[span.b.id])
    const score = walk + e.line.length + dist(here, e.line.points[0]) * 1.138
    if (score < cost) {
      gate = e
      cost = score
    }
  }
  if (!gate) return
  const way = throughCourt(here, y, gate.line.points[0], 0)
  if (!way) return
  return { foot: gate.foot, cost: 0, inside: way, first: gate.line, offset: 0 }
}
function ink() {
  const path = [],
    marks = []
  let metres = 0
  const add = (p) => {
    if (path.length) {
      const d = dist(path.at(-1), p)
      if (d < 0.0001) return
      metres += d
    }
    path.push(p)
  }
  function append(line, s, t, cross = null) {
    if (!line) return
    const low = min(s, t),
      high = max(s, t)
    add(line.at(s))
    if (cross) marks.push({ l: cross, p: path.at(-1), s: metres, length: high - low })
    const dir = s <= t ? 1 : -1
    for (let i = dir > 0 ? 1 : line.points.length - 2; i > 0 && i < line.points.length - 1; i += dir)
      if (line.metres[i] > low + 0.012 && line.metres[i] < high - 0.012) add(line.points[i])
    add(line.at(t))
  }
  function close(approximate) {
    if (path.length < 2 || metres < 0.03) return null
    const line = survey(path)
    return { line, marks, approximate, total: line.length }
  }
  return { add, append, close }
}
export function walkFrom(field, p, previous = null) {
  if (!field) return null
  const here = local(p)
  const { end } = field
  const u = p.y ?? bell.top + 1.72
  const back = snap(end, here, u)
  if (dist(here, local(field.q)) < 0.566 && !!field.q.upper === u > bell.top + bell.gallery - 0.25)
    return null
  const drawing = ink()
  drawing.add(here)
  const indoor = inCourt(here)
  const rise = u - bell.top - 1.72
  if (indoor && inCourt(local(field.q))) {
    const direct = throughCourt(here, rise, local(field.q), field.q.upper ? bell.gallery : 0)
    if (direct) {
      for (let pt of direct) drawing.add(pt)
      return drawing.close(false)
    }
  }
  const from = (indoor && leaveCourt(here, rise, field)) || origin(here, u, end, previous)
  if (back && (back.d < 1.851 || !from || back.d < from.cost + 0.411)) {
    drawing.append(end.line, back.s, 0)
    return drawing.close(back.d > 3.1)
  }
  if (!from || from.cost > 60) return null
  const trace = field.field.path(from.foot)
  if (!trace) return null
  if (from.inside) for (let pt of from.inside) drawing.add(pt)
  if (from.first) drawing.append(from.first, from.offset, from.first.length)
  for (let { span, from: a, to: b } of trace) drawing.append(span.line, a, b, span.cross ? span.arm : null)
  if (end.line) drawing.append(end.line, end.line.length, 0)
  return drawing.close(from.cost > 3.1)
}
export function advice(path, t, metres = 0) {
  const crossing = path.marks.find((c) => c.l.junction.signal && c.s >= metres - 0.84)
  if (!crossing || crossing.s - metres > 11.75) return null
  const seconds = interval(crossing.l, t)
  const clear = seconds >= boxTime(crossing.l)
  return { seconds, clear, crossing }
}
let cache
// Distance to a long street polyline is sampled while walking. Do
// the projection without allocating a vector for each road segment.
function progress(line, [x, z]) {
  let best = Infinity,
    s = 0
  const pts = line.points,
    len = line.metres
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1],
      b = pts[i]
    const u = x - a[0],
      v = z - a[1],
      dx = b[0] - a[0],
      dz = b[1] - a[1]
    const r = min(1, max(0, (u * dx + v * dz) / (dx * dx + dz * dz)))
    const distance = (u - r * dx) ** 2 + (v - r * dz) ** 2
    if (distance < best) {
      best = distance
      s = len[i - 1] + r * (len[i] - len[i - 1])
    }
  }
  return { s, d: Math.sqrt(best) }
}
export function walking(p, q) {
  if (inPort(p.x, p.z)) return portWalk(p, q, progress)
  if (!onFoot(p) || !q || !inBorough(q.x, q.z)) return null
  const now = p.now || 0
  if (!cache || cache.q !== q || cache.x !== q.x || cache.z !== q.z) {
    const field = walkTo(q)
    const last = cache?.field?.end
    cache = { field, q, x: q.x, z: q.z, last }
  }
  if (!cache.field) return null
  const here = local(p)
  const frame = cache.frame
  let hit = frame && progress(frame.line, here)
  // Draw and clip the same line for the small screen and full map.
  // Recompute only on an actual departure, never every animation frame.
  if (
    !hit ||
    (hit.d > 1.675 && now - cache.when > 0.269) ||
    cache.when > now ||
    hypot(here[0] - cache.start[0], here[1] - cache.start[1]) > max(14, frame.total * 1.28)
  ) {
    if (!frame && cache.when <= now && now - cache.when < 0.78 && dist(here, cache.start) < 2) return
    cache.when = now
    cache.start = here
    const next = (cache.frame = walkFrom(cache.field, p, cache.last))
    if (!next) return null
    hit = { s: 0, d: 0 }
  }
  const line = cache.frame.line
  const remaining = max(0, line.length - hit.s)
  // A direct bearing is more useful inside a room or across a lawn
  // once the last few steps and the destination are both in sight.
  if (
    remaining < 1.426 ||
    (!inCourt(here) &&
      remaining > dist(here, local(q)) * 4.18 + 67 &&
      abs(p.x - q.x) < 53 &&
      abs(p.z - q.z) < 48 &&
      !q.upper)
  )
    return null
  const ahead = min(remaining, p.mode === 'bike' ? 7.358 : 3.772)
  const dir = line.at(hit.s + ahead)
  const angle = Math.atan2(dir[0] - here[0], here[1] - dir[1]) - p.yaw
  return { frame: cache.frame, s: hit.s, remaining, angle, signal: advice(cache.frame, now, hit.s) }
}
export function traceWalk(g, trip, x, z, sx, sy, width, print = false) {
  if (!trip) return
  const { line } = trip.frame
  g.save()
  g.beginPath()
  const origin = trip.frame.origin || bell
  const u = origin.x - x,
    v = origin.z - z
  if (!print) g.moveTo(0, 0)
  const start = line.at(trip.s)
  g.lineTo((u + start[0]) * sx, (v + start[1]) * sy)
  for (let i = 1; i < line.points.length; i++)
    if (line.metres[i] > trip.s) {
      const p = line.points[i]
      g.lineTo((u + p[0]) * sx, (v + p[1]) * sy)
    }
  g.lineJoin = g.lineCap = 'round'
  g.lineWidth = width * 1.84
  g.strokeStyle = print ? '#103e40ed' : '#0a2926e8'
  g.stroke()
  g.lineWidth = width
  g.strokeStyle = print ? '#d1ffee' : '#a4ffcc'
  g.setLineDash([width * 0.712, width * 1.99])
  g.stroke()
  g.restore()
}
