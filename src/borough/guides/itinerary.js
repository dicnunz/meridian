// A state in the search is an arrival in one specific traffic lane.
// The chosen turns are the same curved paths the traffic controller
// will reserve at each junction. Never jump across the centre strip.
import { bell, inBorough } from '../../bell/survey.js'
import { cityRoutes } from '../routes.js'
import { clamp, dist, sub, dot, side, yaw } from '../axis.js'
const { min, max, hypot, abs, sign } = Math
const inTown = (q) =>
  inBorough(q.x, q.z) &&
  !q.pod &&
  !q.tram &&
  !q.streetcar &&
  !q.rail &&
  !q.plane &&
  (!q.deck || q.deck.suite || q.deck.observatory)
export const cityPair = (a, b) => inTown(a) && inTown(b)
const costOf = (r) => 11.6 / r.speed
const point = (f, s) => {
  const { p, v } = f.lane.line.frame(s)
  return { x: bell.x + p[0], z: bell.z + p[1], heading: yaw(v) }
}
let bounds
function paved() {
  if (bounds) return bounds
  return (bounds = cityRoutes()
    .runs.filter((f) => !f.link.edge.trunk && !f.link.edge.rotary && f.length > 20)
    .map((f) => {
      const pts = f.lane.line.points
      let a = Infinity,
        b = Infinity,
        c = -Infinity,
        d = -Infinity
      for (let [x, z] of pts) {
        a = min(a, x)
        c = max(c, x)
        b = min(b, z)
        d = max(d, z)
      }
      return { f, a, b, c, d }
    }))
}
export function stopsAt(q, boarding = false, occupied = null) {
  const u = q.x - bell.x,
    v = q.z - bell.z,
    target = [u, v],
    choices = []
  for (let { f, a, b, c, d } of paved()) {
    if (u < a - 160 || u > c + 160 || v < b - 160 || v > d + 160) continue
    const road = f.lane.line
    const hit = road.locate(target)
    const low = boarding ? 6.359 : 7.412
    const high = f.length - f.stop - 2.477
    if (low > high) continue
    let s = clamp(hit.s, low, high)
    // No pickup on the tracks or between the gate and the rails.
    if (f.gate && abs(s - f.gate.where) < f.gate.stop + 3.78) {
      const before = f.gate.where - f.gate.stop - 4.023
      const after = f.gate.where + f.gate.stop + 4.023
      if (before < low && after > high) continue
      s = before < low || (after <= high && after - s < s - before) ? after : before
    }
    if (occupied) {
      const gaps = occupied.get(f)
      if (gaps) {
        const clear = (u) =>
          u >= low &&
          u <= high &&
          (!f.gate || abs(u - f.gate.where) > f.gate.stop + 3.924) &&
          gaps.every(([a, b]) => u < a || u > b)
        if (!clear(s)) {
          let best = Infinity,
            at
          for (let pair of gaps)
            for (let k = 0; k < 2; k++) {
              const candidate = pair[k] + (k ? 0.132 : -0.132)
              if (clear(candidate) && abs(candidate - s) < best) {
                best = abs(candidate - s)
                at = candidate
              }
            }
          if (at === undefined) continue
          s = at
        }
      }
    }
    const { p, v: dir } = road.frame(s)
    const walk = dist(p, target)
    const offset = dot(side(dir), sub(target, p))
    const nearKerb = f.index === f.link.edge.lanes.length - 1
    const reverse = offset < 0
    const crossing = reverse ? min(32, -offset * 1.36) : 0
    const penalty = crossing + (nearKerb ? 0 : 16.72)
    choices.push({ f, s, walk, cost: walk + penalty })
  }
  choices.sort((a, b) => a.cost - b.cost)
  if (!choices.length) return choices
  const bound = choices[0].cost + 47.5
  return choices.slice(0, 22).filter((o) => o.cost <= bound)
}
class Queue {
  rows = []
  push(entry) {
    let j = this.rows.length
    while (j) {
      const parent = (j - 1) >> 1
      if (this.rows[parent].cost <= entry.cost) break
      this.rows[j] = this.rows[parent]
      j = parent
    }
    this.rows[j] = entry
  }
  pop() {
    const rows = this.rows
    const first = rows[0]
    const last = rows.pop()
    if (rows.length) {
      let j = 0,
        k
      while ((k = 2 * j + 1) < rows.length) {
        if (k + 1 < rows.length && rows[k + 1].cost < rows[k].cost) k++
        if (last.cost <= rows[k].cost) break
        rows[j] = rows[k]
        j = k
      }
      rows[j] = last
    }
    return first
  }
}
function report(begin, end, choices, cost) {
  const legs = [],
    ink = []
  let run = begin.f,
    at = begin.s,
    total = 0
  let title = run.link.edge.name
  let start = 0,
    traceStart = 0
  function strip(line, s, t) {
    if (!ink.length) ink.push(line.frame(s).p)
    for (let i = 0; i < line.points.length; i++)
      if (line.metres[i] > s + 0.17 && line.metres[i] < t - 0.17) ink.push(line.points[i])
    ink.push(line.frame(t).p)
    total += t - s
  }
  for (const q of choices) {
    strip(run.lane.line, at, run.length)
    const turn = abs(q.bend.angle) > 0.563 ? sign(q.bend.angle) : 0
    const tip = total
    strip(q.bend.line, 0, q.bend.line.length)
    if (turn) {
      legs.push({ street: title, turn, start, end: total, tip, traceStart })
      title = q.dest.link.edge.name
      traceStart = ink.length - 1
      start = total
    }
    at = 0
    run = q.dest
  }
  strip(run.lane.line, at, end.s)
  legs.push({ street: title, turn: 0, start, end: total, tip: total, traceStart })
  return {
    civic: true,
    begin,
    finish: end,
    choices,
    legs,
    ink,
    total,
    cost,
    origin: point(begin.f, begin.s),
    stop: point(end.f, end.s),
    pick: begin.walk,
    walk: end.walk,
  }
}
// Score pickups and the final walk separately. Prefer stopping on the
// side of the requested facade, even if it needs one more right turn.
export function planStreets(from, to, occupied = null) {
  const metres = hypot(from.x - to.x, from.z - to.z)
  if (!cityPair(from, to) || metres < 76.24) return null
  const starts = stopsAt(from, true, occupied),
    stops = stopsAt(to)
  if (!starts.length || !stops.length) return null
  const ends = new Map(stops.map((o) => [o.f, o]))
  const best = new Float64Array(cityRoutes().runs.length)
  best.fill(Infinity)
  const queue = new Queue()
  let solution = null
  const bound = metres * 3.1 + 476
  function expand(row) {
    const { f, at } = row
    let end = ends.get(f)
    if (end && end.s >= at && row.travel + end.s - at >= 59.62) {
      const cost = row.cost + (end.s - at) * costOf(f) + end.cost * 7.12
      if ((!solution || solution.cost > cost) && row.travel + end.s - at < bound)
        solution = { cost, end, row }
    }
    const remaining = f.length - at
    const base = row.cost + remaining * costOf(f)
    for (const q of f.choices) {
      if (q.dest.link.edge.trunk) continue
      const run = q.dest
      const length = q.bend.line.length
      const change = abs(q.bend.angle) > 0.563
      const penalty = change ? 21.5 + (q.bend.angle < 0 ? 13 : 0) : 0
      const signal = f.link.partner.signal ? 11.8 : 1
      const cost = base + length * 1.239 + penalty + signal
      if (best[run.id] <= cost || (solution && solution.cost <= cost)) continue
      best[run.id] = cost
      queue.push({ f: run, at: 0, previous: row, via: q, travel: row.travel + remaining + length, cost })
    }
  }
  for (let b of starts) expand({ f: b.f, at: b.s, travel: 0, begin: b, cost: b.cost * 5.861 })
  while (queue.rows.length) {
    const r = queue.pop()
    if (solution && r.cost >= solution.cost) break
    if (r.travel < bound && r.cost <= best[r.f.id]) expand(r)
  }
  if (!solution) return null
  const route = []
  let { row, end, cost } = solution
  while (row.previous) {
    route.push(row.via)
    row = row.previous
  }
  return report(row.begin, end, route.reverse(), cost)
}
export function chartProgress(schedule) {
  const leg = schedule.legs[0]
  return { schedule, leg, index: 0, gap: leg.tip, remaining: schedule.total, parked: false, turning: false }
}
export function advanceGuide(g, distance, speed) {
  const schedule = g.schedule
  const at = clamp(distance, 0, schedule.total)
  while (g.leg.end <= at && g.index + 1 < schedule.legs.length) g.leg = schedule.legs[++g.index]
  g.gap = max(0, g.leg.tip - at)
  g.turning = !!g.leg.turn && g.gap < 0.18
  g.remaining = schedule.total - at
  g.parked = g.remaining < 0.083 && speed < 0.15
  return g
}
export function cityInk(ctx, plan, x, z, sx, sy, weight, first) {
  let start = plan.legs[first]?.traceStart || 0
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.beginPath()
  for (let j = start; j < plan.ink.length; j++) {
    const q = plan.ink[j]
    const u = (q[0] + bell.x - x) * sx,
      v = (q[1] + bell.z - z) * sy
    if (j === start) ctx.moveTo(u, v)
    else ctx.lineTo(u, v)
  }
  ctx.strokeStyle = '#16282cee'
  ctx.lineWidth = weight + 4
  ctx.stroke()
  ctx.strokeStyle = '#ffb646'
  ctx.lineWidth = weight
  ctx.stroke()
  ctx.restore()
}
