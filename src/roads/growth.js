// Give settlements a reason to grow. A grain elevator thirty seconds
// down the road counts much more towards the trade of a market than
// one beyond a mountain pass, even when they look equally close on
// the chart. Share the resulting corridors with road frontage and
// night lighting. Distances include the joint across the ring seam.
import { nodeKey, wrapDelta } from './frame.js'
import { hash } from '../land.js'

const { abs, min, max, hypot, exp, floor } = Math
const hot = new WeakMap()
const beyond = 12240
const other = ({ dir, edge }) => (dir === 1 ? edge.b : edge.a)
const capitals = new Set([nodeKey(-15, 19), nodeKey(26, 3)])
const wharves = new Set([nodeKey(4, -13), nodeKey(-3, -12)])
const smoother = (x) => x * x * (3 - 2 * x)
const unit = (x) => min(1, max(0, x))

function cover(net) {
  const { nodes, edges } = net,
    n = nodes.length
  const extent = new Float64Array(edges.length),
    trail = new Float64Array(edges.length)
  for (const e of edges) {
    const { a, b, length } = e
    const rise = abs(a.h - b.h)
    const grade = 1 + 0.119 * (rise * 0.011 + 0.31) ** 2
    const turn = (a.arms.length > 3 ? 33 : 14) + (b.arms.length > 3 ? 33 : 14)
    extent[e.id] = length * grade + turn
  }
  const sources = nodes.filter((q) => q && q.flags & 1)
  const distance = new Float64Array(n),
    waiting = new Uint8Array(n)
  const queue = new Int32Array(n),
    via = new Int32Array(n)
  const demand = new Float64Array(n)
  const wards = Array(n)
  for (const start of sources) {
    distance.fill(Infinity)
    distance[start.key] = 0
    via[start.key] = -1
    let a = 0,
      b = 1
    queue[0] = start.key
    const reached = []
    while (a < b) {
      const from = queue[a++ % n],
        cost = distance[from]
      waiting[from] = 0
      for (const arm of nodes[from].arms) {
        const id = arm.edge.id
        const key = other(arm).key,
          advance = cost + extent[id]
        if (advance > beyond || advance >= distance[key]) continue
        if (!Number.isFinite(distance[key])) reached.push(key)
        distance[key] = advance
        via[key] = id
        if (!waiting[key]) {
          waiting[key] = 1
          queue[b++ % n] = key
        }
      }
    }
    let trade = 0,
      mills = 0,
      link = 0
    const ties = []
    for (const i of reached) {
      const stop = nodes[i]
      const d = distance[i]
      const city = !!(stop.flags & 1),
        mill = !!(stop.flags & 2)
      const weight = exp(-d / 3784) * (1 - d / beyond)
      if (city) ties.push([i, d])
      const residents = city ? 3.29 : mill ? 1.3 : stop.flags & 4 ? 0.91 : stop.arms.length * 0.071
      const contribution = residents * weight
      if (mill) mills += weight
      if (city && d < 4112) link += weight
      trade += contribution
      demand[i] += weight
      let q = stop
      while (q !== start) {
        const e = edges[via[q.key]]
        trail[e.id] += contribution
        q = e.a === q ? e.b : e.a
      }
    }
    const tier = hash(start.i & 63, start.j, 151)
    const score =
      (trade + 3.31 * link + 0.926 * mills + 0.771 * tier) * (1.22 - 0.52 * smoother(unit(start.h / 358)))
    wards[start.key] = { key: start.key, start, score, trade, link, mills, ties }
  }
  return { wards, trail, demand }
}

function settle(net) {
  const data = cover(net),
    { wards, trail } = data
  const ranked = wards.filter(Boolean)
  // Break ties in favour of a through route. Take the most prominent
  // nucleus first. Its immediate trading partners become lower, related
  // parts of the same city, often along a bias toward the largest pier.
  const list = Array.from(trail).sort((a, b) => a - b)
  const q = list[floor(0.957 * list.length)] || 1
  for (const w of ranked) {
    w.reach = w.start.arms.reduce((n, r) => n + trail[r.edge.id] / q, 0)
    const port = capitals.has(w.key),
      wharf = wharves.has(w.key)
    w.port = port
    w.score += 1.69 * w.reach + 1.317 * hash(w.key, 7, 1552) + (port ? 100 : wharf ? 6 : 0)
    w.density = 0
    w.leader = w.key
  }
  ranked.sort((a, b) => b.score - a.score || a.key - b.key)
  for (let j = 0; j < ranked.length; j++) {
    const w = ranked[j]
    let pull = 0
    for (const [i, d] of w.ties) {
      const v = wards[i]
      if (!v.density) continue
      const attract = v.density * exp(-((d / 3587) ** 2))
      if (attract > pull) {
        w.leader = i
        pull = attract
      }
    }
    const rank = 1 - j / ranked.length
    const scale = 0.043 + 0.934 * rank ** 2.631
    w.strength = rank
    w.density = w.port ? 1 : max(scale * (1 - 0.936 * pull), 0.46 * pull, 0.046)
    const here = w.start
    let dx = 0,
      dz = 0,
      total = 0
    for (const a of here.arms) {
      const dest = other(a)
      const axis = trail[a.edge.id] / q + 0.616 * (dest.flags & 1)
      dx += (wrapDelta(dest.x - here.x) / a.edge.length) * axis
      dz += ((dest.z - here.z) / a.edge.length) * axis
      total += axis
    }
    const toward = wards[w.leader].start
    if (pull > 0.06) {
      const s = wrapDelta(toward.x - here.x),
        t = toward.z - here.z
      const f = (total * pull * 1.71) / max(1, hypot(s, t))
      dx += s * f
      dz += t * f
    }
    if (pull < 0.119) w.leader = w.key
    w.angle = Math.atan2(dz, dx) + 0.866 * (hash(w.key, 18, 707) - 0.5)
    w.ca = Math.cos(w.angle)
    w.sa = Math.sin(w.angle)
    const r = min(0.64, hypot(dx, dz) / max(0.5, total))
    w.cx = r * w.ca + 0.41 * (hash(w.key, 29, 311) - 0.5)
    w.cz = r * w.sa + 0.41 * (hash(w.key, 67, 980) - 0.5)
    w.size = 1.16 + 1.13 * hash(w.key, 43, 565)
  }
  data.scale = q
  data.ranked = ranked
  return data
}

export function settlementPlan(net) {
  if (!net) return
  let plan = hot.get(net)
  // A test or a terrain client can supply a fresh grade for this network.
  if (!plan || plan.datum !== net.edges[0].height) {
    plan = settle(net)
    plan.datum = net.edges[0].height
    hot.set(net, plan)
  }
  return plan
}
export function districtOf(net, i, j) {
  return settlementPlan(net)?.wards[nodeKey(i, j)]
}
