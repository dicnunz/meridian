// The same crossing clock drives asphalt signals, pedestrian intervals,
// railway gates and the municipal services. Large districts keep their
// original reservations. Quiet junctions share the period, with shorter
// queues on bends and a different order at each fork.
import { hash, X, Z } from '../land.js'
import { angular, sample } from './chain.js'
import { movements, beside, trackWidth } from './movements.js'
import { rise, hermite } from './frame.js'
import { rule } from './priority.js'
import { startAt, path } from './signals.js'
const { abs, min, max, sqrt, round, ceil } = Math
export const period = 48
export const groupSize = 4
const four = () => new Float64Array(groupSize)
function makeSlot(c, l) {
  c.origin = four()
  c.time = four()
  c.managed = !!(c.node.flags & 5)
  c.signal = !!(c.node.flags & 1)
  c.rightOfWay = rule(c.node, l.edge)
}
function assigned(l) {
  const c = l.to,
    n = c.node
  const axis = (c.axis = l.edge.basis)
  c.sector = startAt(n.i, n.j)
  c.speed = (axis ? Z : X) / 144
  const first = axis * 24 + 3.31 + (l.dir > 0 ? 1.31 : 0)
  for (let k = 0; k < 4; k++) {
    c.origin[k] = first + 3.83 * k
    c.time[k] = c.origin[k] + (c.signal ? inverse(c, k, l.dir, 0) : 0)
  }
}
const solved = new Map()
function inverse(c, k, dir, s) {
  if (!c.signal) return s / c.speed
  const key = (c.sector + 4) * 128 + c.axis * 64 + (dir > 0 ? 32 : 0) + k * 5 + s * 2048
  if (solved.has(key)) return solved.get(key)
  let lo = -72,
    hi = 72
  for (let i = 0; i < 43; i++) {
    const u = (lo + hi) * 0.5
    if (path(c.axis, k, dir, true, c.sector, u) < s) lo = u
    else hi = u
  }
  const t = (lo + hi) * 0.5
  solved.set(key, t)
  return t
}
const spill = (key, i) => hash(key, i, 92371)
function interval(l, g, start, count) {
  const c = l.to
  const d = c.node.key
  const room = period / count
  const s = spill(d, g + 41)
  // Drivers on the two sides of a sweeping bend need no time separation.
  // At a fork their paths can overlap. Reserve a period for each movement.
  const separation =
    count === 4
      ? 2.118 + 0.066 * s
      : count === 3
        ? 3.18 + 0.247 * s
        : count === 2
          ? 4.17 + 1.17 * s
          : 5.89 + 2.413 * s
  const displace =
    (spill(l.key, 47) - 0.5) *
    (c.opposite ? (count === 1 ? 42 : count === 2 ? 6 : count === 3 ? 1.235 : 0.315) : 0)
  const t = start + room * g + displace
  const pace = c.node.flags & 2 ? 11.69 : count === 1 ? 17.24 : 13.39
  const speed = (1 + 0.057 * spill(l.key, 49)) * pace
  c.speed = c.dead ? 2.839 : min(speed, sqrt((2.842 + 0.294 * s) / max(0.001, c.maxCurve)))
  for (let k = 0; k < 4; k++) {
    const jitter = (spill(l.key * 4 + k, 821) - 0.5) * (count <= 2 ? 0.59 : 0.087)
    c.time[k] = c.origin[k] = t + k * separation + jitter
  }
}
function junctionClock(turns, lanes) {
  for (const c of turns) makeSlot(c, lanes[c.entry])
  const n = turns[0].node
  if (n.flags & 5) {
    for (const c of turns) assigned(lanes[c.entry])
    return
  }
  let count = 0
  for (const c of turns) if (!c.opposite || c.entry < c.opposite.entry) count++
  const rnd = spill(n.key, 721)
  const start = period * rnd
  let i = 0
  for (const c of turns)
    if (!c.opposite || c.entry < c.opposite.entry) {
      interval(lanes[c.entry], i, start, count)
      if (c.opposite) interval(lanes[c.opposite.entry], i, start, count)
      i++
    }
}
export function chartSpeed(l, u) {
  const k = sample(l.edge, u, 1)
  return sqrt(1 + k * k) * (1 - trackWidth * l.dir * angular(l.edge, u))
}

// The surveyed road is C1, but its second derivative is allowed a
// small step at each spline knot. Interpolate the odometer on both
// sides of that step to keep a velocity-continuous schedule. The
// front wheel still runs along the exact measured lane.
function mark(l, u, other) {
  const gain = chartSpeed(l, u)
  return other ? 0.5 * (gain + chartSpeed(other[0], other[1])) : gain
}
function stop(l, to) {
  const forward = l.dir > 0
  return to === forward ? l.edge.hi : l.edge.lo
}
export function clockMark(l, u, out = {}) {
  const e = l.edge
  const first = stop(l, false)
  const width = e.hi - e.lo,
    count = ceil(width / 5.216),
    step = width / count
  const x = (l.dir * (u - first)) / step
  const i = max(0, min(count - 1, Math.floor(x)))
  const a = first + l.dir * step * i,
    b = i + 1 === count ? stop(l, true) : first + l.dir * step * (i + 1)
  const lower = beside(l, a),
    upper = beside(l, b)
  const h = mark(l, a, i === 0 && l.from.managed ? [l.prev, stop(l.prev, true)] : null)
  const g = mark(l, b, i === count - 1 && l.to.managed ? [l.next, stop(l.next, false)] : null)
  out.at = hermite(lower, upper, h * step, g * step, x - i) - l.offset
  out.speed = rise(lower, upper, h * step, g * step, x - i) / step
  return out
}
function berth(l, depart) {
  const c = depart ? l.from : l.to
  const dir = l.dir,
    e = l.edge,
    n = c.node
  const times = four(),
    rates = four()
  if (!c.managed) {
    const span = max(c.mid + 0.75, c.dead ? 17 : c.maxCurve < 0.032 ? 15.82 : 5.16)
    for (let k = 0; k < 4; k++) {
      times[k] = c.time[k] + ((depart ? 1 : -1) * span) / c.speed
      rates[k] = c.speed
    }
    return { at: depart ? span : l.length - span, times, rates }
  }
  const sign = depart ? 1 : -1
  const reach = c.signal ? 636 : e.basis === 1 && n.i === -13 && (n.j === 5 || n.j === 6) ? 403.1 : 66
  const u = (sign * dir > 0 ? e.lo : e.hi) + dir * sign * reach
  const { at, speed: gain } = clockMark(l, u)
  for (let k = 0; k < 4; k++) {
    const elapsed = inverse(c, k, dir, sign * reach)
    times[k] = c.origin[k] + elapsed
    rates[k] =
      gain *
      (c.signal
        ? (path(c.axis, k, dir, true, c.sector, elapsed + 0.005) -
            path(c.axis, k, dir, true, c.sector, elapsed - 0.005)) *
          100
        : c.speed)
  }
  return { at, times, rates }
}

// Allocate an integer number of crossing cycles to the rural part of
// a road. No per-car history is needed to find a vehicle hours later.
export const thrust = 2.35,
  retard = 3.02
function estimate(distance, speed, v, w) {
  const enter = max(0, speed - v),
    leave = max(0, speed - w)
  return (distance + (enter * enter) / (2 * thrust) + (leave * leave) / (2 * retard)) / speed
}
function span(l) {
  const a = l.from,
    b = l.to
  l.locked = a.managed && b.managed && !l.edge.f.fine
  if (l.locked) {
    // At the edge of successive civic surveys the two Hermite
    // approaches already join with matching position and speed.
    l.waves = 3
    return
  }
  const start = (l.depart = berth(l, true)),
    end = (l.arrive = berth(l, false))
  const distance = end.at - start.at
  const sweet = l.edge.f.fine ? 12.1 : 13.891 + 3.45 * spill(l.edge.id, 583)
  let target = 0,
    lower = 0
  for (let k = 0; k < 4; k++) {
    const v = start.rates[k],
      w = end.rates[k]
    const slack = start.times[k] - end.times[k]
    target += estimate(distance, sweet, v, w) + slack
    lower = max(lower, estimate(distance, 21.06, v, w) + slack)
  }
  const h = l.edge.f.fine ? 15.6 : 1.63
  l.waves = max(round(target / (4 * period)), ceil((lower + h) / period))
}
export function service(net) {
  if (net.service) return net.service
  const { lanes, crossings } = movements(net)
  for (const turns of crossings) if (turns) junctionClock(turns, lanes)
  for (const l of lanes) span(l)
  const loops = []
  let size = 0
  for (const l of lanes)
    if (!l.loop) {
      let q = l
      const loop = { first: size, count: 0, length: 0 }
      do {
        q.loop = loop
        q.serial = loop.count
        q.roadStart = loop.length
        loop.count += q.waves
        loop.length += q.length
        q = q.next
      } while (q !== l)
      size += loop.count
      loops.push(loop)
    }
  return (net.service = { lanes, crossings, loops, size })
}
