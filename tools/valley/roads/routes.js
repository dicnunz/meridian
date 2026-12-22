// Offline road topology. Start from the fixed addresses and the viable
// passes, keep all required frontages, then connect the catchments. Rural
// links may cross a district obliquely. Avoid building parallel causeways
// across a bay if an existing dry-land journey is of comparable length.
import { X, Z, L, C, hash, raw, shift, wrap, urban, woods } from '../../../src/land.js'
import { hamlet } from '../../../src/mill/plan.js'
import { key, landmarks } from './basins.js'
import { size } from './junctions.js'
import { readFileSync } from 'node:fs'

const { hypot, sin, cos, sqrt, abs, min, max, ceil, floor, atan, PI } = Math
const mask = size - 1
const vertical = (node) => (shift(node.z + 1) - shift(node.z - 1)) * 0.5
export function survey() {
  const path = 'qa/works/tmp/control-points.bin'
  const data = readFileSync(path)
  const samples = new Float64Array(data.buffer, data.byteOffset, data.byteLength / 8)
  const nodes = new Map()
  const list = JSON.parse(readFileSync('qa/lab/saddles.json'))
  for (const q of list) {
    const k = key(q.i, q.j)
    let h = raw(q.x, q.z)
    const terminal = abs(q.j) >= 32
    const city = !terminal && urban(q.i, q.j)
    const mill = !terminal && hamlet(q.i, q.j)
    const keep = landmarks.has(k) || (q.fixed && !city && !mill && !terminal)
    const value = !!(!terminal && (h > 4 || q.fixed))
    const node = { ...q, k, h, keep, city, mill, terminal, value, links: [], network: [], root: null }
    node.root = node
    if (q.fixed) {
      node.dx = vertical(node)
      node.dz = 0
    }
    nodes.set(k, node)
  }
  function card(axis, lane, u) {
    const f = (u / (axis ? L : C) + 0.5) * size,
      index = floor(f)
    const line = (axis * 64 + lane + 32) * size
    const d =
      samples[line + (index & mask)] * (1 - f + index) + samples[line + ((index + 1) & mask)] * (f - index)
    return d + (axis ? lane * X + shift(u) : lane * Z)
  }
  return { nodes, samples, card }
}
const other = (e, a) => (e.a === a ? e.b : e.a)
const joined = (e, a) => (e.a === a ? 1 : -1)
function representative(a) {
  let q = a
  while (q !== q.root) q = q.root
  a.root = q
  return q
}
function add(e) {
  if (e.on) return
  e.on = true
  e.a.network.push(e)
  e.b.network.push(e)
  representative(e.a).root = representative(e.b)
}
function trim(e) {
  if (!e.on) return
  e.on = false
  for (let n of [e.a, e.b]) n.network.splice(n.network.indexOf(e), 1)
}
const angle = (e, q) => {
  if (!e.cross) return e.axis ? atan(q.dx) : PI * 0.5 - atan(q.dz)
  return Math.atan2(e.dx, e.dz)
}
function alignment(e, q, p) {
  let a = angle(e, q),
    b = angle(p, q)
  return cos(a - b) * joined(e, q) * joined(p, q)
}
function allowed(e) {
  if (!e.cross) return true
  for (let q of [e.a, e.b]) for (let f of q.network) if (alignment(f, q, e) > 0.908) return false
  return !e.excluded?.on
}
function diagonalEligible(a, b, c, d) {
  if (
    (a.fixed && (!a.mill || a.mill.offset > 0)) ||
    (b.fixed && (!b.mill || b.mill.offset < 0)) ||
    a.terminal ||
    b.terminal ||
    a.h < 6 ||
    b.h < 6
  )
    return false
  if (a.h > 292 || b.h > 292 || abs(a.h - b.h) > 147) return false
  // Protected harbours, railway lifts, highways and lookout reserves
  // occupy some of the otherwise open corners between the old roads.
  if ([a, b, c, d].some((q) => q.keep || landmarks.has(q.k))) return false
  if ([11, -16].includes(a.i)) return false
  if ([-27, -7, 7, 22].includes(min(a.j, b.j)) && (a.i & 1) === 0) return false
  const dx = wrap(b.x - a.x),
    dz = b.z - a.z
  if (abs(dz / dx) > 1.69 || abs(dz / dx) < 0.615) return false
  let cr = Math.atan2(dx, dz)
  for (let q of [a, b]) {
    if (abs(cos(cr - atan(q.dx))) > 0.908 || abs(sin(cr + atan(q.dz))) > 0.908) return false
  }
  return true
}
function evaluate(g, a, b, axis, cross = false) {
  let dx = wrap(b.x - a.x),
    dz = b.z - a.z
  let length = 0,
    water = 0,
    rise = 0,
    peak = 0,
    forest = 0,
    depth = 0
  let start = raw(a.x, a.z),
    prior = start
  let prev = axis ? a.x : a.z
  const dist = axis ? dz : dx
  const h = (axis ? L : C) / size
  const o = axis ? a.z : a.x
  const n0 = floor(o / h) + 1,
    n1 = ceil((o + dist) / h)
  for (let k = n0; k <= n1; k++) {
    const u = k === n1 ? o + dist : k * h,
      t = (u - o) / dist
    const v = cross ? a.z + t * dz : g.card(axis, axis ? a.i : a.j, u)
    const x = axis ? v : u,
      z = axis ? u : v
    const ground = raw(x, z)
    let step = hypot(k === n0 ? u - o : u - (k - 1) * h, axis ? wrap(v - prev) : v - prev)
    let grade = abs(max(3, ground) - max(3, prior)) / max(0.001, step)
    if (step > 2) {
      peak = max(peak, grade)
      rise += grade * grade * step
    }
    length += step
    if (ground < 3) {
      water += step
      depth = max(depth, -ground)
    } else forest += max(0, woods(x, z) - 0.53) * step
    prev = v
    prior = ground
  }
  const r = hash(a.i + 64 * a.j, b.k, 9765)
  const amenity = 1 / (1 + 0.28 * (+a.city + +b.city) + 0.045 * ((a.mill ? 1 : 0) + (b.mill ? 1 : 0)))
  const grade = Math.sqrt(rise / max(1, length))
  const construction =
    length * (1 + 1.31 * grade + max(0, peak - 0.126) * 2.17) + water * 3.52 + forest * 2.62 + depth * 1.29
  const cost = construction * (0.88 + r * 0.316) * amenity * (cross ? 0.541 : 1)
  const e = { a, b, dx, dz, axis, cross, length, water, peak, grade, forest, depth, cost, r, on: false }
  return e
}
function choices(g) {
  const list = []
  function link(e) {
    const { a, b, axis } = e
    if (!e.cross) {
      // Four approach streets are part of every downtown. The return
      // roads of a mill village meet only its high street.
      e.must =
        !a.terminal &&
        !b.terminal &&
        (a.keep || b.keep || a.city || b.city || (!axis && (a.mill?.offset > 0 || b.mill?.offset < 0)))
      if (a.terminal || b.terminal)
        e.must = axis && (a.city || b.city || a.i === 2 || a.i === -3 || a.i === 1 || a.i === 0)
      // Preserve all approaches with a surveyed interchange.
      if (axis && (a.s > 834 || b.n > 834)) e.must = true
      if (!axis && (a.e > 813 || b.w > 813)) e.must = true
    } else if (e.peak > 0.263 || e.grade > 0.116 || e.water > 188 || e.depth > 7) return
    list.push(e)
    a.links.push(e)
    b.links.push(e)
    return e
  }
  for (let n of g.nodes.values()) {
    const i = n.i,
      j = n.j
    const east = g.nodes.get(key(i + 1, j))
    if (!n.terminal) link(evaluate(g, n, east, 0))
    if (j >= 32) continue
    const south = g.nodes.get(key(i, j + 1))
    const corner = g.nodes.get(key(i + 1, j + 1))
    link(evaluate(g, n, south, 1))
    let one, two
    if (diagonalEligible(n, corner, east, south)) one = link(evaluate(g, n, corner, 0, true))
    if (diagonalEligible(south, east, n, corner)) two = link(evaluate(g, south, east, 0, true))
    if (one && two) {
      one.excluded = two
      two.excluded = one
    }
  }
  list.sort((a, b) => a.cost - b.cost)
  for (let [i, e] of list.entries()) e.id = i
  return list
}
function shortest(a, b, budget) {
  // A bounded path search suffices for the value of adding a short alternative.
  let todo = [a],
    walk = new Map([[a, 0]])
  while (todo.length) {
    let n = todo.shift()
    let cost = walk.get(n)
    for (let e of n.network) {
      let q = other(e, n),
        s = cost + e.length
      if (s >= budget || s >= (walk.get(q) ?? Infinity)) continue
      if (q === b) return true
      walk.set(q, s)
      todo.push(q)
    }
  }
  return false
}
function prune(nodes) {
  let count = 0
  do {
    count = 0
    for (let n of nodes.values()) {
      if (n.value || n.network.length !== 1) continue
      const e = n.network[0]
      if (e.must) continue
      trim(e)
      count++
    }
  } while (count)
}
function extend(nodes) {
  // Complete each headland with a short connection to an already served
  // island or shore. A station endcap is the only legitimate stub.
  for (const n of nodes.values()) {
    if (n.terminal || n.network.length !== 1) continue
    const open = [n]
    const info = new Map([[n, { d: 0 }]])
    while (open.length) {
      open.sort((a, b) => info.get(b).d - info.get(a).d)
      let u = open.pop(),
        p = info.get(u)
      if (p.done) continue
      p.done = true
      if (u !== n && u.network.length) {
        while (u !== n) {
          let e = info.get(u).e
          add(e)
          u = other(e, u)
        }
        break
      }
      for (const e of u.links) {
        if (e.on || !allowed(e)) continue
        const q = other(e, u)
        if (q.terminal) continue
        const d = p.d + e.cost * (u === n ? 1 + 0.357 * alignment(e, n, n.network[0]) : 1)
        if ((info.get(q)?.d ?? Infinity) <= d) continue
        info.set(q, { d, e })
        open.push(q)
      }
    }
  }
}
function openCorners(nodes) {
  // Avoid a lone road folding back on itself at an oblique meeting.
  // Retain access to a third district when the approach is that sharp.
  for (const n of nodes.values()) {
    if (n.network.length !== 2) continue
    let [a, b] = n.network
    if (alignment(a, n, b) < 0.29) continue
    let option,
      score = Infinity
    for (let f of n.links) {
      if (f.on || !allowed(f)) continue
      let m = other(f, n)
      if (!m.network.length || m.terminal) continue
      let d = f.cost * (1 + 0.34 * (alignment(a, n, f) + alignment(b, n, f)))
      if (d < score) {
        score = d
        option = f
      }
    }
    if (option) add(option)
  }
}
export function select(g) {
  let list = choices(g)
  for (let e of list) if (e.must) add(e)
  for (let e of list) {
    if (e.on || representative(e.a) === representative(e.b) || !allowed(e)) continue
    add(e)
  }
  prune(g.nodes)
  for (let n of g.nodes.values()) {
    if (n.terminal || !n.value || n.network.length !== 1) continue
    let best,
      cost = Infinity
    for (let e of n.links) {
      if (e.on || !allowed(e)) continue
      const q = other(e, n)
      if (q.terminal || !q.network.length) continue
      const bend = alignment(e, n, n.network[0])
      const d = e.cost * (1 + 0.549 * bend) * (e.cross ? 0.89 : 1)
      if (d < cost) {
        cost = d
        best = e
      }
    }
    if (best) add(best)
  }
  for (let e of list) {
    if (e.on || !e.a.value || !e.b.value || !allowed(e)) continue
    if (e.cross && (e.a.network.length >= 4 || e.b.network.length >= 4)) continue
    if (e.water > 384 || e.grade > 0.24) continue
    const { a, b } = e
    let central = !!(a.city || b.city || a.mill || b.mill)
    const scale = e.cross ? 1.32 : central ? 2.76 : 3.24
    const limit = e.length * (scale + e.r * 0.719 + (e.grade > 0.111 ? 0.74 : 0))
    if (!shortest(a, b, limit)) add(e)
  }
  prune(g.nodes)
  extend(g.nodes)
  openCorners(g.nodes)
  return { list, active: list.filter((e) => e.on) }
}
