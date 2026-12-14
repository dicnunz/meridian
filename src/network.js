// Route on the physical street grid. The long roads weave, but every one
// of them has the same profile. A table of their arc length makes the
// cost of travelling between two latitudes independent of the column.
import { C, X, Z, shift, clamp, wrap } from './land.js'

let table
const north = -50000,
  end = 49867
function station(z) {
  if (!table) {
    table = new Float64Array(25001)
    for (let i = 1; i < table.length; i++) {
      const u = north + (i - 1) * 4
      table[i] = table[i - 1] + Math.hypot(4, shift(u + 4) - shift(u))
    }
  }
  const k = clamp((z - north) * 0.25, 0, 25000)
  const i = Math.min(24999, Math.floor(k))
  return table[i] + (k - i) * (table[i + 1] - table[i])
}
function dist(a, b) {
  return Math.hypot(wrap(b.x - a.x), b.z - a.z)
}
export function tangent(z) {
  return 0.5 * (shift(z + 1) - shift(z - 1))
}
export function roadPoint(leg, u, offset = 2.12) {
  const v = offset * leg.dir
  return leg.along ? { x: wrap(leg.index * X + shift(u) - v), z: u } : { x: wrap(u), z: leg.index * Z + v }
}
export function roadAngle(leg, u) {
  return leg.along ? Math.atan2(tangent(u) * leg.dir, -leg.dir) : Math.PI * 0.5 * leg.dir
}
export function gapToEnd(leg, p, actual = true) {
  if (leg.along) return leg.dir * (actual ? station(leg.to) - station(p.z) : leg.to - p.z)
  // Work in this leg's unwrapped frame, including antipodal routes.
  const wrapped = leg.dir * wrap(leg.to - p.x)
  return wrapped < -0.4 * C && leg.length > 0.4 * C ? wrapped + C : wrapped
}
function projection(at, i) {
  const center = i * X
  const distance = (z) => Math.hypot(wrap(at.x - center - shift(z)), z - at.z)
  let z = clamp(at.z, -end, end),
    d = distance(z)
  const bound = d + 2
  for (let u = -bound; u <= bound; u += 48) {
    const candidate = clamp(at.z + u, -end, end)
    const delta = distance(candidate)
    if (delta < d) {
      d = delta
      z = candidate
    }
  }
  let lo = Math.max(-end, z - 48),
    hi = Math.min(end, z + 48)
  for (let k = 0; k < 16; k++) {
    const a = (lo * 2 + hi) / 3,
      b = (lo + 2 * hi) / 3
    if (distance(a) < distance(b)) hi = b
    else lo = a
  }
  z = clamp((lo + hi) * 0.5, -end, end)
  return { i, j: z / Z, along: true, d: distance(z) }
}
function pickRoads(at) {
  const j = clamp(Math.round(at.z / Z), -31, 31)
  const i = Math.round((at.x - shift(at.z)) / X)
  const x = (at.x - shift(j * Z)) / X
  const roads = [{ i: x, j, along: false, d: Math.abs(at.z - j * Z) }, projection(at, i)]
  const other = Math.sign(at.x - shift(at.z) - i * X)
  if (roads[1].d > 0.37 * X) roads.push(projection(at, i + other))
  const d = Math.min(...roads.map((v) => v.d))
  return roads.filter((r) => r.d < d + Math.min(139, 21 + d * 0.54))
}
function ends(a) {
  const k = a.along ? a.j : a.i
  return [...new Set([Math.floor(k), Math.ceil(k)].map((n) => (a.along ? clamp(n, -31, 31) : n)))].map(
    (n) => (a.along ? { i: a.i, j: n } : { i: n, j: a.j }),
  )
}
function compact(nodes) {
  const line = []
  for (const node of nodes) {
    const b = line.at(-1),
      a = line.at(-2)
    if (b && node.i === b.i && node.j === b.j) continue
    if (a && ((a.i === b.i && b.i === node.i) || (a.j === b.j && b.j === node.j))) {
      line.pop()
      if (a.i === node.i && a.j === node.j) continue
    }
    line.push(node)
  }
  return line
}
function street(a, b) {
  const along = a.i === b.i,
    index = along ? a.i : a.j
  if (!Number.isInteger(index)) throw Error('Road join outside grid')
  const from = along ? a.j * Z : a.i * X + shift(index * Z)
  const to = along ? b.j * Z : b.i * X + shift(index * Z)
  const dir = Math.sign(to - from)
  return { along, index, from, to, dir }
}
function apron(leg, start) {
  const u = start ? leg.from : leg.to
  const near = leg.along
    ? Math.round(u / Z) * Z
    : Math.round((u - shift(leg.index * Z)) / X) * X + shift(leg.index * Z)
  if (Math.abs(u - near) > 34) return
  const side = Math.abs(u - near) < 7 ? (start ? leg.dir : -leg.dir) : Math.sign(u - near)
  const margin = side === leg.dir ? 25 : 36
  if (start) leg.from = near + side * margin
  else leg.to = near + side * margin
}
function candidate(from, destination, nodes) {
  const points = compact(nodes)
  let legs = []
  for (let k = 1; k < points.length; k++) legs.push(street(points[k - 1], points[k]))
  if (!legs.length) return
  // Allow a pick-up at the exit of a junction or a drop-off on its approach.
  // A journey never starts, ends or reverses inside an intersection.
  if (legs.length > 1 && Math.abs(legs[0].from - legs[0].to) < 32) legs.shift()
  if (legs.length > 1 && Math.abs(legs.at(-1).from - legs.at(-1).to) < 32) legs.pop()
  apron(legs[0], true)
  apron(legs.at(-1), false)
  let total = 0
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i],
      next = legs[i + 1]
    const delta = (leg.to - leg.from) * leg.dir
    if (delta < 23 || (!leg.along && delta > C * 0.5 + 0.001)) return
    leg.length = leg.along ? Math.abs(station(leg.to) - station(leg.from)) : delta
    leg.start = total
    total += leg.length
    if (next) {
      if (next.along === leg.along) return
      // +1 right, -1 left when looking forward along the incoming lane.
      leg.turn = (leg.along ? -1 : 1) * leg.dir * next.dir
    }
  }
  const origin = roadPoint(legs[0], legs[0].from)
  const stop = roadPoint(legs.at(-1), legs.at(-1).to)
  const pick = dist(from, origin),
    walk = dist(stop, destination)
  const cost = total + pick * 5 + walk * 7 + 53 * legs.length
  if (total >= 64) return { legs, origin, stop, total, pick, walk, cost }
}
export function itinerary(from, destination) {
  if (
    !destination ||
    destination.pod ||
    from.pod ||
    destination.deck === 'helios' ||
    destination.deck === 'cassini' ||
    destination.alt >= 1200
  )
    return null
  const direct = dist(from, destination)
  if (direct < 87) return null
  const starts = pickRoads(from),
    finishes = pickRoads(destination)
  let best = null
  function consider(...points) {
    const option = candidate(from, destination, points)
    if (
      !option ||
      option.total > direct * 3.4 + 1860 ||
      option.walk > direct * 0.86 ||
      option.pick > direct * 0.86
    )
      return
    if (!best || option.cost < best.cost) best = option
  }
  for (const a of starts)
    for (const raw of finishes) {
      // Shift the endpoint by a whole number of circumferences. Try the other
      // direction for the near-antipodal case, then compare true travel lengths.
      const near = raw.i - Math.round((raw.i - a.i) / 64) * 64
      const options = [near]
      if (Math.abs(near - a.i) > 30.6) options.push(near - 64 * Math.sign(near - a.i))
      for (const i of options) {
        const b = { ...raw, i }
        if ((a.i === b.i && Number.isInteger(i)) || (a.j === b.j && Number.isInteger(a.j))) consider(a, b)
        // Every shortest path on this rectangular graph has a version with
        // at most one bend between the two access junctions.
        for (const u of ends(a))
          for (const v of ends(b)) {
            consider(a, u, { i: u.i, j: v.j }, v, b)
            consider(a, u, { i: v.i, j: u.j }, v, b)
          }
      }
    }
  return best
}
