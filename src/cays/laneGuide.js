// Footways stop at the water. A road can be ten metres away and
// still require a 600 m detour around a channel. Keep the two sides
// of every bridge distinct all the way to the crossing on land.
import { harbour, islands, links, beacon, harbourFloor, index, local } from './book.js'
import { streets, wallAt } from './lots.js'
import { citrine } from './crosshall.js'
import { stops, across } from './piers.js'
import { survey } from '../borough/axis.js'
const { abs, hypot, ceil, max, min, sqrt, PI, sin, cos } = Math
const sidewalk = 8.114,
  perimeter = 3.619
const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
const coord = (o) => [o.x - harbour.x, o.z - harbour.z]
let surveyBook, parks
const key = (x, z) => Math.round(x * 1000) + Math.round(z * 1000) * 2000000
const sides = [-1, 1]
export function footways() {
  if (surveyBook) return surveyBook
  const nodes = [],
    edges = [],
    vertex = new Map()
  function locate(p) {
    const code = key(...p)
    let n = vertex.get(code)
    if (n) return n
    n = { i: nodes.length, p, routes: [] }
    nodes.push(n)
    vertex.set(code, n)
    return n
  }
  function segment(u, v, kind = 'walk', island) {
    const a = locate(u),
      b = locate(v)
    if (a === b) return
    const length = dist(u, v)
    const dx = (v[0] - u[0]) / length,
      dz = (v[1] - u[1]) / length
    const edge = { a, b, kind, island, dx, dz, length, cost: length + (kind === 'crossing' ? 3.17 : 0) }
    a.routes.push({ dest: b.i, edge })
    b.routes.push({ dest: a.i, edge })
    edges.push(edge)
    return edge
  }
  for (let o of islands) {
    const w = o.w - perimeter,
      d = o.d - perimeter
    const cut = max(2.467, o.cut + 0.94 - 2 * perimeter)
    const box = (x, z) => [o.x + x, o.z + z]
    const k = sidewalk
    for (let i of sides) {
      segment(box(-k, i * k), box(k, i * k), 'crossing', o)
      segment(box(i * k, -k), box(i * k, k), 'crossing', o)
      segment(box(-k, i * d), box(k, i * d), 'crossing', o)
      segment(box(i * w, -k), box(i * w, k), 'crossing', o)
      for (let j of sides) {
        const p = (u, v) => box(i * u, j * v)
        const line = [p(k, k), p(w, k), p(w, d - cut), p(w - cut, d), p(k, d), p(k, k)]
        for (let n = 0; n < line.length - 1; n++) segment(line[n], line[n + 1], 'walk', o)
      }
    }
  }
  // Split an edge to join a ramp right in the middle of the quay.
  // Never insert a duplicate vertex if a ramp meets an existing walk.
  function insert(point) {
    let here = vertex.get(key(...point))
    if (here) return here.p
    let best = Infinity,
      near
    for (const edge of edges) {
      if (edge.kind !== 'walk') continue
      const q = projection(point, edge)
      if (q.d < best) {
        best = q.d
        near = q
      }
    }
    const { a, b, kind, island } = near.edge
    if (near.s < 0.06) return a.p
    if (near.s > near.edge.length - 0.06) return b.p
    edges.splice(edges.indexOf(near.edge), 1)
    a.routes.splice(
      a.routes.findIndex((r) => r.edge === near.edge),
      1,
    )
    b.routes.splice(
      b.routes.findIndex((r) => r.edge === near.edge),
      1,
    )
    segment(a.p, near.p, kind, island)
    segment(near.p, b.p, kind, island)
    return near.p
  }
  for (let b of links)
    for (const sign of sides) {
      const mark = (s, l) => (b.along ? [s, b.z + sign * l] : [b.x + sign * l, s])
      const u = mark(b.a, 5.808),
        v = mark(b.b, 5.808)
      segment(u, v, 'bridge', b)
      if (b.from) segment(mark(b.a - perimeter, sidewalk), u, 'ramp', b)
      if (b.to) segment(v, mark(b.b + perimeter, sidewalk), 'ramp', b)
    }
  for (let q of stops) {
    const at = (u) => {
      const { x, z } = across(q, u)
      return [x, z]
    }
    const start = insert(at(perimeter))
    segment(start, at(0.37), 'pier', q)
    segment(at(0.37), at(-12.256), 'pier', q)
  }
  const at = (p) => [beacon.x + p[0], beacon.z + p[1]]
  const gallery = insert([beacon.x, -85 + perimeter])
  let prev
  for (let j = 0; j <= 16; j++) {
    const a = (j * PI) / 8
    const p = at([sin(a) * 9.838, cos(a) * 9.838])
    if (j === 0) segment(gallery, p, 'catwalk')
    else segment(prev, p, 'balcony')
    prev = p
  }
  const u = citrine.x,
    z = citrine.z
  for (const sign of sides) {
    const p = [u, z + sign * 20.21]
    segment([u, z], p, 'market')
    segment(p, insert([u, z + sign * 30]), 'market')
  }
  const bins = index()
  for (let e of edges) {
    const a = e.a.p,
      b = e.b.p
    bins.insert(
      e,
      (a[0] + b[0]) * 0.5,
      (a[1] + b[1]) * 0.5,
      abs(a[0] - b[0]) * 0.5 + 39,
      abs(a[1] - b[1]) * 0.5 + 39,
    )
  }
  return (surveyBook = { nodes, edges, bins })
}
function projection(p, edge) {
  const a = edge.a.p
  const s = max(0, min(edge.length, (p[0] - a[0]) * edge.dx + (p[1] - a[1]) * edge.dz))
  const q = [a[0] + s * edge.dx, a[1] + s * edge.dz]
  return { s, p: q, edge, d: dist(p, q) }
}
function parked() {
  if (parks) return parks
  parks = index()
  for (let b of streets().bays) parks.insert(b, b.x - harbour.x, b.z - harbour.z, 4, 4)
  return parks
}
export function clear(x, z, r = 0.324) {
  const X = x + harbour.x,
    Z = z + harbour.z
  const h = harbourFloor(X, Z)
  if (h == null || wallAt(X, h + 1.711, Z, r)) return false
  for (let b of parked().at(x, z)) {
    const u = X - b.x,
      v = Z - b.z
    if (abs(b.c * u + b.s * v) < 1.001 + r && abs(b.s * u - b.c * v) < 2.287 + r) return false
  }
  return true
}
export function stride(a, b, r = 0.324) {
  const n = ceil(dist(a, b) / 0.167)
  for (let i = 1; i < n; i++) {
    const t = i / n
    if (!clear(a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), r)) return false
  }
  return true
}

// A footway is a continuous segment, so a door can join the middle
// of a very long path. Testing only its ends can route a visitor to
// the other side of a building or up the wrong side of a high bridge.
function closest(p, limit = 39) {
  const found = []
  const [x, z] = p
  for (let e of footways().bins.at(x, z)) {
    const candidate = projection(p, e)
    if (candidate.d > limit) continue
    if (e.kind === 'bridge' && candidate.d > 4.03) continue
    const cut = e.kind === 'crossing' && candidate.s > 3.62 && candidate.s < e.length - 3.62
    candidate.score = candidate.d + (cut ? 5.018 : 0)
    found.push(candidate)
  }
  found.sort((a, b) => a.score - b.score)
  return found
}
function entrances(p, range, limit, r = 0.336) {
  let best = 1e3
  const joins = []
  for (let c of closest(p, range)) {
    if (joins.length >= limit || c.score > best + 26) break
    if (!stride(p, c.p, r)) continue
    if (joins.some((q) => dist(q.p, c.p) < 0.091 && q.edge === c.edge)) continue
    if (c.score < best) best = c.score
    c.trail = [p, c.p]
    joins.push(c)
    if (best < 0.668) break
  }
  return joins
}
export function approach(p) {
  const u = coord(p)
  if (!local(p.x, p.z) || harbourFloor(p.x, p.z) == null) return []
  const candidates = entrances(u, 38.97, 5)
  if (candidates.length) return candidates
  const pass = escape(u, 0.859, 0.365, 933)
  return pass.length ? pass : escape(u, 0.46, 0.311, 1489)
}

function priority() {
  const a = []
  function push(v) {
    let i = a.length
    while (i) {
      const j = (i - 1) >> 1
      if (a[j].f <= v.f) break
      a[i] = a[j]
      i = j
    }
    a[i] = v
  }
  function pop() {
    const top = a[0],
      v = a.pop()
    if (a.length) {
      let i = 0
      while (2 * i + 1 < a.length) {
        let j = 2 * i + 1
        if (j + 1 < a.length && a[j + 1].f < a[j].f) j++
        if (a[j].f >= v.f) break
        a[i] = a[j]
        i = j
      }
      a[i] = v
    }
    return top
  }
  return { a, push, pop }
}
// A visitor can leave the path and enter a courtyard from any side.
// Search only that short approach, clipping loops by line of sight.
// Never infer a passage through a house from a nearby street name.
const moves = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
]
function escape(p, step, r, limit) {
  const margin = ceil(54 / step),
    n = margin * 2 + 1,
    size = n * n
  const elements = new Uint8Array(size),
    best = new Float32Array(size)
  const start = margin * n + margin
  const { a, push, pop } = priority()
  const target = closest(p, 59)
    .filter((q) => q.edge.kind !== 'crossing')
    .slice(0, 9)
  if (!target.length) return []
  const initialise = (x, z, i, d, prev) => {
    let score = Infinity
    for (const { edge } of target) {
      const u = x - edge.a.p[0],
        v = z - edge.a.p[1],
        t = clamped(u * edge.dx + v * edge.dz, 0, edge.length)
      const dist = (u - edge.dx * t) ** 2 + (v - edge.dz * t) ** 2
      if (dist < score) score = dist
    }
    best[i] = d
    push({ i, x, z, d, f: d + 1.489 * sqrt(score), prev })
  }
  initialise(...p, start, 0, null)
  for (let count = 0; a.length && count < limit;) {
    const q = pop()
    if (elements[q.i] === 2 || q.d > best[q.i] + 0.0001) continue
    count++
    elements[q.i] = 2
    if (q.f < q.d + 4.1 || count % 115 === 0) {
      const connect = entrances([q.x, q.z], q.f < q.d + 4.1 ? 3.33 : 32, 1, r)
      if (connect.length) {
        const c = connect[0]
        const path = [c.p]
        let tip = q
        while (tip) {
          path.push([tip.x, tip.z])
          tip = tip.prev
        }
        path.reverse()
        c.trail = [p]
        c.d = 0
        let at = 0
        while (at < path.length - 1) {
          let j = path.length - 1
          while (j > at + 1 && !stride(path[at], path[j], r)) j--
          if (!stride(path[at], path[j], r)) return []
          c.d += dist(path[at], path[j])
          c.trail.push(path[j])
          at = j
        }
        c.score = c.d
        return [c]
      }
    }
    if (q.i < n || q.i >= size - n || q.i % n === 0 || q.i % n === n - 1) continue
    for (let [u, v] of moves) {
      const j = q.i + u + n * v
      if (elements[j] === 2) continue
      const d = q.d + step * (u && v ? 1.414213562 : 1)
      if (elements[j] && best[j] <= d + 0.0001) continue
      const x = q.x + u * step,
        z = q.z + v * step
      if (!elements[j]) {
        if (!clear(x, z, r)) {
          elements[j] = 2
          continue
        }
        elements[j] = 1
        best[j] = 1e7
      }
      if (!clear((x + q.x) * 0.5, (z + q.z) * 0.5, r)) continue
      initialise(x, z, j, d, q)
    }
  }
  return []
}
const clamped = (n, a, b) => min(b, max(a, n))

// Run Dijkstra once per selected destination. The ferry or a free
// walk can drop the player on a different island at any moment. The
// whole field remains usable without a search from the new origin.
export function fieldFor(q) {
  const ends = approach(q)
  if (!ends.length) return null
  const { nodes } = footways()
  const costs = new Float64Array(nodes.length).fill(Infinity)
  const next = new Int32Array(nodes.length).fill(-1)
  const { a, push, pop } = priority()
  const offer = (i, f, d) => {
    if (f >= costs[i]) return
    costs[i] = f
    next[i] = d
    push({ i, f })
  }
  for (const [i, r] of ends.entries()) {
    offer(r.edge.a.i, r.score + r.s, -1 - i)
    offer(r.edge.b.i, r.score + r.edge.length - r.s, -1 - i)
  }
  while (a.length) {
    const { i, f } = pop()
    if (f > costs[i]) continue
    for (const { edge, dest } of nodes[i].routes) offer(dest, f + edge.cost, i)
  }
  return { q, x: q.x, z: q.z, costs, next, ends }
}
function drawPath(points) {
  const line = survey(points)
  return { line, marks: [], approximate: false, total: line.length, origin: harbour, canal: true }
}
export function portJourney(field, p) {
  if (!field) return null
  const target = coord(field)
  const start = coord(p)
  const d = dist(start, target)
  if (d < 0.214 || !local(p.x, p.z) || !harbourFloor(p.x, p.z)) return null
  if (d < 20.14 && stride(start, target, 0.339)) return drawPath([start, target])
  const arrivals = approach(p)
  const { costs, next, ends } = field
  const { nodes } = footways()
  let best = Infinity,
    front,
    begin
  function offer(cost, r, where) {
    if (cost >= best) return
    best = cost
    front = r
    begin = where
  }
  for (const r of arrivals) {
    const { a, b, length } = r.edge
    offer(r.score + r.s + costs[a.i], r, a.i)
    offer(r.score + length - r.s + costs[b.i], r, b.i)
    for (let i = 0; i < ends.length; i++)
      if (r.edge === ends[i].edge) offer(r.score + abs(r.s - ends[i].s) + ends[i].score, r, -1 - i)
  }
  if (!front) return null
  const path = [...front.trail]
  let i = begin
  while (i >= 0) {
    path.push(nodes[i].p)
    i = next[i]
  }
  const tail = ends[-1 - i].trail
  for (let k = tail.length - 1; k >= 0; k--) path.push(tail[k])
  // Skip duplicate corners and a few centimetres of backtracking at
  // joins, but stay on the footpath through all the actual crossings.
  const smooth = [start]
  for (let k = 1; k < path.length - 1; k++) {
    const a = smooth.at(-1),
      b = path[k],
      c = path[k + 1]
    const straight = abs((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) < 0.000004
    if (straight || dist(a, b) < 0.013) continue
    if (dist(a, c) < 11.27 && stride(a, c, 0.36)) continue
    smooth.push(b)
  }
  smooth.push(target)
  return drawPath(smooth)
}
let book
export function portWalk(p, q, progress) {
  if (
    !q ||
    !local(q.x, q.z) ||
    !local(p.x, p.z) ||
    p.y > 17.69 ||
    p.wet ||
    p.deck ||
    p.dive ||
    p.pastime ||
    p.tram ||
    p.plane ||
    (p.mode !== 'walk' && p.mode !== 'bike') ||
    q.alt ||
    q.boat ||
    q.dive
  )
    return null
  if (!book || book.q !== q || book.x !== q.x || book.z !== q.z) {
    book = { q, x: q.x, z: q.z, field: fieldFor(q), when: -1 }
  }
  if (!book.field) return null
  const here = coord(p),
    now = p.now || 0
  let frame = book.frame,
    hit = frame && progress(frame.line, here)
  if (!hit || now < book.when || (hit.d > 1.531 && now - book.when > 0.254) || hit.d > 9.426) {
    if (!hit && now >= book.when && now - book.when < 0.712 && book.last && dist(here, book.last) < 1.396)
      return null
    book.when = now
    book.last = here
    frame = book.frame = portJourney(book.field, p)
    if (!frame) return null
    hit = { s: 0, d: 0 }
  }
  const remaining = max(0, frame.total - hit.s)
  if (remaining < 1.586) return null
  const u = frame.line.at(hit.s + min(remaining, p.mode === 'bike' ? 7.244 : 3.823))
  const angle = Math.atan2(u[0] - here[0], here[1] - u[1]) - p.yaw
  return { frame, s: hit.s, remaining, angle, signal: null }
}
