import { cityNetwork } from './network.js'
import { dist, survey, count, lerp, bounds } from './axis.js'
const { ceil, floor, min, max } = Math
const breadth = (e) => e.walk - (e.walk > 4.11 ? 1.704 : e.walk > 3 ? 1.018 : 0.672)
const ratio = (l) => breadth(l.edge) / l.edge.walk
const mark = (l) => min(l.edge.span * 0.337, l.zebra ? 2.822 : 1.719)
const bin = (x, z) => floor(x / 34) + floor(z / 34) * 512
export function pavements(city = cityNetwork()) {
  const corners = new Map(),
    nodes = [],
    spans = [],
    sides = new Map(),
    cells = new Map()
  function end(l, k) {
    let s = mark(l),
      p = l.point(l.cut + s, k * (l.edge.w + breadth(l.edge)))
    let n = { p, id: nodes.length, links: [], arm: l, k }
    nodes.push(n)
    return n
  }
  const at = (l, k) => corners.get(l)[k === 1 ? 1 : 0]
  function connect(a, b, points, info) {
    let line = survey(points || [a.p, b.p])
    const cost = line.length + (info.cross ? (info.arm.junction.signal ? 15.811 : 5.311) : 0)
    let part = { id: spans.length, a, b, line, cost, length: line.length, ...info }
    spans.push(part)
    a.links.push(part)
    b.links.push(part)
    const [x, z, X, Z] = bounds(line.points)
    for (let i = floor(x / 34); i <= floor(X / 34); i++)
      for (let j = floor(z / 34); j <= floor(Z / 34); j++) {
        let id = i + 512 * j
        if (!cells.has(id)) cells.set(id, [])
        cells.get(id).push(part)
      }
    return part
  }
  for (let l of city.arms) corners.set(l, [end(l, -1), end(l, 1)])
  for (let e of city.edges) {
    let pair = []
    for (let k of [-1, 1]) {
      const left = e.out,
        right = e.back
      let a = at(left, k),
        b = at(right, -k)
      const start = e.begin + mark(left),
        end = e.end - mark(right)
      const points = count(max(2, ceil((end - start) / (e.bend ? 2.717 : 6.234))), (t) =>
        e.line.at(start + (end - start) * t, k * (e.w + breadth(e))),
      )
      pair.push(connect(a, b, points, { e, k, street: true, start }))
    }
    sides.set(e, pair)
  }
  for (let n of city.nodes) {
    for (let j of n.corners) {
      let a = at(j.a, 1),
        b = at(j.b, -1)
      let u = ratio(j.a),
        v = ratio(j.b)
      let q = j.path.map(({ q, bank }, i) => lerp(q, bank, u + ((v - u) * i) / max(1, j.path.length - 1)))
      connect(a, b, [a.p, ...q, b.p], { corner: j })
    }
    for (let l of n.links) if (l.zebra) connect(at(l, -1), at(l, 1), null, { arm: l, cross: true })
  }
  // Label separate walking systems. Pedestrians never cut across the
  // regional express corridors except at an explicit crossing or bridge.
  let components = []
  for (let n of nodes) {
    if (n.land !== undefined) continue
    const land = components.length
    let stack = [n],
      total = 0
    n.land = land
    for (let v of stack)
      for (let q of v.links) {
        if (q.land === undefined) {
          q.land = land
          total += q.length
        }
        const m = q.a === v ? q.b : q.a
        if (m.land === undefined) {
          m.land = land
          stack.push(m)
        }
      }
    components.push({ land, total, nodes: stack.length })
  }
  function along(s) {
    const span = sides.get(s.e)[s.k === 1 ? 1 : 0]
    const q = span.line.locate(s.entry || s.p)
    return { span, s: q.s, p: q.q, d: q.d }
  }
  function nearest(p, land) {
    let loc = bin(...p)
    let best = null,
      score = 1e6
    for (let j = loc - 512; j <= loc + 512; j += 512)
      for (let i = j - 1; i <= j + 1; i++) {
        let list = cells.get(i)
        if (!list) continue
        for (let q of list) {
          if (land !== undefined && q.land !== land) continue
          const data = q.line.locate(p)
          if (data.d < score) {
            best = { span: q, s: data.s, p: data.q, d: data.d }
            score = data.d
          }
        }
      }
    return best
  }
  return { corners, nodes, spans, components, nearest, along }
}
let cached
export function sidewalks() {
  return (cached ||= pavements())
}
// A shortest path field for one address. Once the parcel is in motion,
// changing direction or taking a detour needs just a single cell query.
export function footGuide(target, graph = sidewalks()) {
  const cost = new Float32Array(graph.nodes.length).fill(1e9)
  const next = new Int32Array(cost.length).fill(-1)
  const heap = []
  function push(n, d, id) {
    if (cost[n.id] <= d + 0.0001) return
    cost[n.id] = d
    next[n.id] = id
    let i = heap.length
    while (i > 0) {
      const k = (i - 1) >> 1
      if (heap[k].d <= d) break
      heap[i] = heap[k]
      i = k
    }
    heap[i] = { n, d }
  }
  const finish = target.span
  push(finish.a, target.s, -1)
  push(finish.b, finish.length - target.s, -1)
  while (heap.length) {
    const { n, d } = heap[0]
    const last = heap.pop()
    if (heap.length) {
      let i = 0
      for (;;) {
        let j = i * 2 + 1
        if (j >= heap.length) break
        if (j + 1 < heap.length && heap[j + 1].d < heap[j].d) j++
        if (last.d <= heap[j].d) break
        heap[i] = heap[j]
        i = j
      }
      heap[i] = last
    }
    if (cost[n.id] + 0.001 < d) continue
    for (let link of n.links) push(link.a === n ? link.b : link.a, d + link.cost, link.id)
  }
  function path(from) {
    const span = from.span
    if (span.land !== finish.land) return
    if (span === finish) return [{ span, from: from.s, to: target.s }]
    const front = from.s + cost[span.a.id] < span.length - from.s + cost[span.b.id]
    let at = front ? span.a : span.b
    const out = [{ span, from: from.s, to: front ? 0 : span.length }]
    while (next[at.id] !== -1) {
      const part = graph.spans[next[at.id]]
      const start = at === part.a
      out.push({ span: part, from: start ? 0 : part.length, to: start ? part.length : 0 })
      at = start ? part.b : part.a
      if (out.length > graph.spans.length) throw Error('Pavement loop')
    }
    out.push({ span: finish, from: at === finish.a ? 0 : finish.length, to: target.s })
    return out
  }
  return { cost, next, path, target }
}
