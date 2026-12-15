// A node here is a merge into a particular direction on a particular
// ring. A through lane goes past both sides of a cloverleaf. Taking the
// inside loop is a choice, never an artefact of crossing on the map.
import { mod } from '../land.js'
import { trafficSide } from './surface.js'
import { across } from './plans.js'
const { max } = Math
export const stopLine = 4.1
export const gateway = 6.64
export const speedOn = (l) => (l.kind === 'loop' ? 14.62 : l.kind === 'right' ? 26.445 : 21.32)
export const gapAlong = (r, s, to, dir) => mod((to - s) * dir, r.len)
export const approachLength = (v) => (v > 15.8 ? 7 : v > 13.4 ? 69 : v > 8 ? 159 : 296)
export function nextExit(r, s, dir, skip = 0) {
  let best = Infinity,
    exit = null
  for (let e of r.exits) {
    const d = gapAlong(r, s, e.s, dir)
    if (d > skip && d < best) {
      best = d
      exit = e
    }
  }
  return exit
}
export function inbound(site, side) {
  return site.links.find((l) => !l.from && l.to?.side === side)
}
export function outbound(site, side) {
  return site.links.find((l) => !l.to && l.from?.side === side)
}
// Keep the saved route small and serializable. A segment records a
// starting metre and a distance. It may cross the seam of a ring.
export function run(id, start, dir, length, v, enter = false, leave = false) {
  return { id, start, dir, length, v, enter, leave }
}
function slip(l, s = 0, v = 0) {
  return run(l.lane.id, s, 1, max(0, l.lane.len - s - (l.to ? 0 : stopLine)), v)
}
function path(legs, to = null, from = null, elapsed = 0) {
  let distance = 0
  for (let g of legs) {
    g.at = distance
    distance += g.length
  }
  return { legs, distance, to, from, elapsed }
}
function merge(l) {
  const { road, side, s } = l.to
  return { r: road, start: s, dir: side, lateral: across, entry: true }
}
export function roam(q) {
  const r = q.r
  if (r.closed) {
    const side = trafficSide(q)
    return path([run(r.id, q.s, side, Infinity, q.v * side)])
  }
  const l = r.link
  const legs = [slip(l, q.s, q.v)]
  if (l.to) legs.push(run(l.to.route, l.to.s, l.to.side, Infinity, across, true))
  return path(legs, l.to ? null : l.node.i)
}
function depart(l, begin = gateway, v = 0) {
  const initial = slip(l, begin, v)
  return { ...merge(l), key: l.lane.id, seconds: initial.length / speedOn(l), legs: [initial] }
}

// Dijkstra on 48 directed joins, with exact road lengths and an
// allowance for the lower cornering speeds on the four tight loops.
function solve(net, roots, destination, source) {
  if (!roots.length || !net.interchanges[destination]) return null
  const site = net.interchanges[destination]
  const best = new Map(),
    queue = []
  let result = null
  function offer(state) {
    if (state.seconds >= (best.get(state.key) ?? Infinity)) return
    best.set(state.key, state.seconds)
    queue.push(state)
  }
  for (let a of roots) offer(a)
  while (queue.length) {
    let k = 0
    for (let i = 1; i < queue.length; i++) if (queue[i].seconds < queue[k].seconds) k = i
    const u = queue[k]
    queue[k] = queue.at(-1)
    queue.pop()
    if (result && u.seconds >= result.elapsed) break
    if (best.get(u.key) < u.seconds) continue
    const { r, dir, start, lateral } = u
    const window = u.entry ? 151 : approachLength(lateral)
    for (let c of r.contacts) {
      if (c.enter || c.side !== dir) continue
      const l = c.link
      if (!l.to && l.node !== site) continue
      let length = gapAlong(r, start, c.s, dir)
      if (length < window) length += r.len
      const ramp = slip(l)
      const seconds = u.seconds + length / 32.5 + ramp.length / speedOn(l) + (l.to ? 5.56 : 3.97)
      if (result && seconds >= result.elapsed) continue
      if (l.to && seconds >= (best.get(l.lane.id) ?? Infinity)) continue
      const through = run(r.id, start, dir, length, lateral, !!u.entry, true)
      const parts = u.legs.concat([through, ramp])
      if (!l.to) result = path(parts, destination, source, seconds)
      else offer({ ...merge(l), key: l.lane.id, seconds, legs: parts })
    }
  }
  return result
}
export function between(net, source, destination) {
  const first = net.interchanges[source]
  if (!first || source === destination) return null
  return solve(net, [depart(inbound(first, 1)), depart(inbound(first, -1))], destination, source)
}
export function navigate(net, q, destination) {
  if (q.r.closed) {
    const dir = trafficSide(q)
    const state = { r: q.r, dir, start: q.s, lateral: q.v * dir, legs: [], key: -1, seconds: 0 }
    return solve(net, [state], destination, null)
  }
  const l = q.r.link
  if (l.to) return solve(net, [depart(l, q.s, q.v)], destination, null)
  return destination === l.node.i ? roam(q) : null
}
export function roadName(net, leg) {
  const r = net.lanes[leg.id]
  return r.closed ? r.course.name : r.link.node.name
}
// Access the actual directed link, even if two branches at this
// interchange have the same route number.
export function leaveVia(net, q, branch) {
  if (!q.r.closed) return null
  const dir = trafficSide(q)
  if (branch.from?.road !== q.r || branch.from.side !== dir) return null
  const d = gapAlong(q.r, q.s, branch.from.s, dir)
  if (d < approachLength(q.v * dir) || d > q.r.len - 240) return null
  const off = roam({ r: branch.lane, v: 0, s: 0 })
  return path([run(q.r.id, q.s, dir, d, q.v * dir, false, true), ...off.legs], off.to)
}
