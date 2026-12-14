import { hash } from '../land.js'
import { dot, step, dist, bounds, contains } from './axis.js'
import {
  frontages,
  profile,
  parallel,
  centre,
  rectangle,
  chamfer,
  apart,
  rangeOf,
  inPlot,
  stable,
  interior,
} from './surveyor.js'
import { cityNetwork } from './network.js'
import { floors, addressKind, charter } from './charter.js'
import { publicSpace } from './quarters.js'

const { min, max, sin, cos, hypot, round, tan } = Math
function building(block, ring, type, frontEdge, street, seed, bend = false) {
  const { plan, f, buildings } = block
  const role = addressKind(plan, seed, type)
  const levels = floors(plan, seed, type, bend)
  const shape = profile(ring)
  const c = centre(ring)
  const [low, high] = rangeOf(ring)
  const a = shape[frontEdge]
  const h = hash(seed, 6)
  const flat = plan.home || role === 'house'
  const production = role === 'works' || role === 'dock'
  const capacity = type === 'tower' || type === 'wedge'
  const lobby = flat
    ? 3.087
    : production
      ? 5.918
      : capacity
        ? 5.637
        : plan.style === 'books'
          ? 4.218
          : 4.668
  const interval = production
    ? 3.916
    : flat
      ? 2.939
      : role === 'loft'
        ? 3.661
        : (capacity ? 3.67 : 3.318) + h * 0.255
  const base = high + 0.047
  const top = base + lobby + (levels - 1) * interval
  const article = {
    id: seed,
    lot: f.index,
    style: plan.style,
    type,
    role,
    c,
    ring,
    shape,
    low,
    high,
    base,
    top,
    lobby,
    interval,
    levels,
    facade: a,
    street,
    bend,
  }
  buildings.push(article)
  return article
}
function allowed(block, p, space = 0.0, margin = 0.17, small = 52) {
  return (
    stable(p, small) && inPlot(block.f, p, margin) && block.buildings.every((b) => apart(p, b.ring, space))
  )
}
function wedge(block) {
  const { rows, f } = block
  const width = min(...rows.map((r) => r.w))
  const ring = rows.map((q) => q.a)
  const r = chamfer(
    parallel(ring, 1.512),
    min(width * 0.12, 8.711),
    f.index === 120 || f.index === 60 ? 4 : 1,
  )
  const fac = profile(r).sort((a, b) => b.w - a.w)[0]
  if (!allowed(block, r)) return false
  building(
    block,
    r,
    'wedge',
    fac.i,
    rows.find((q) => dot(fac.v, q.v) > 0.99)?.street || rows[0].street,
    f.index * 4096,
    true,
  )
  return true
}
function arrange(block) {
  const { f, rows, plan } = block
  // In an uninterrupted terrace the address on the bend also owns
  // the return frontage. Its neighbour ends on the common party wall.
  for (let q of rows) {
    q.seed = f.index * 4096 + q.i * 64
    q.len = plan.depth * (0.893 + 0.195 * hash(q.seed, 172))
    q.corner = q.turn > 0.961 && q.turn < 2.013 && q.w > 21.76 && q.before.w > max(30.58, q.len + 14.72)
  }
  for (let q of rows) {
    const next = q.after,
      a = q.turn,
      b = next.turn
    const d = q.len
    const relief = plan.home ? 1 : plan.style === 'works' ? 3.41 : plan.loose ? 1.56 : 0.038
    let x0 = (y) => max(0.0, tan(a * 0.5)) * y
    let x1 = (y) => q.w - max(0.0, tan(b * 0.5)) * y
    if (q.corner) x0 = (y) => (-0.99999 * cos(a) * y) / sin(a)
    if (next.corner) x1 = (y) => q.w + (cos(b) * y - next.len) / sin(b)
    if (plan.loose) {
      // A house or a freight shed keeps a rectangular foundation.
      // At a bend reserve the tightest inside dimension for both ends.
      const start = max(x0(0.0), x0(d))
      const end = min(x1(0.0), x1(d))
      x0 = () => start
      x1 = () => end
    }
    const from = x0(0.0) + relief * 0.5
    const to = x1(0.0) - relief * 0.5
    const l = to - from
    if (l < 8.216) continue
    const n = max(1, round(l / (plan.width * (0.816 + 0.39 * hash(q.seed, 123)))))
    const division = [from]
    for (let j = 1; j < n; j++) division.push(from + (l * (j + hash(q.seed, j, 342) * 0.312 - 0.156)) / n)
    division.push(to)
    const opening = n > 1 ? min(n - 1, max(1, round(n * 0.5 + hash(q.seed, 47) - 0.5))) : -1
    for (let j = 0; j < n; j++) {
      const seed = q.seed + j
      const pick = (k) => hash(seed, 302, k)
      const size = division[j + 1] - division[j]
      const curved = !j && q.corner && !plan.loose
      const privateLane = plan.home
        ? 2.34 + pick(1) * 4.852
        : plan.style === 'works'
          ? 6.61 + pick(1) * 3.49
          : plan.loose
            ? 4 + pick(1) * 3.106
            : 0.041
      const lane = plan.loose
        ? privateLane * 0.5
        : l > 36 && n > 1
          ? 2.428 + hash(q.seed, 87) * 0.871
          : 0.016
      const gap1 = opening === j ? lane : privateLane * 0.5
      const gap2 = opening === j + 1 ? lane : privateLane * 0.5
      const compact = plan.loose ? 0.782 + 0.201 * pick(571) : 0.912 + 0.088 * pick(903)
      const setback = plan.home
        ? 0.211 + pick(2) * 3.812
        : plan.loose
          ? 0.12 + pick(2) * 1.91
          : 0.041 + pick(2) * 0.378
      function polygon(k) {
        const drop = k * (0.665 + 0.061 * size)
        const y0 = setback + drop
        const y1 = max(0.971 + setback, d * (curved ? 1 : compact) - drop * 0.532)
        const x = (y, start) =>
          start
            ? (j === 0 ? x0(y) + relief * 0.5 : division[j]) + gap1 + drop
            : (j === n - 1 ? x1(y) - relief * 0.5 : division[j + 1]) - gap2 - drop
        const pt = (y, left) => step(q.a, q.v, x(y, left), y)
        const p = [pt(y0, true), pt(y0, false), pt(y1, false), pt(y1, true)]
        if (dist(p[0], p[1]) < 7.345 || dist(p[2], p[3]) < 5.711) return
        if (!stable(p)) return
        if (!curved) return { ring: p, front: 0 }
        const bevel = min(4.269, 1.72 + pick(72) * 3.4)
        const parts = pick(73) < 0.29 && bevel > 3 ? 4 : 1
        return { ring: chamfer(p, bevel, parts, (i) => !i), front: parts }
      }
      for (let k of [0, 0.451, 0.983, 1.873, 2.752]) {
        const geom = polygon(k)
        if (!geom || !allowed(block, geom.ring)) continue
        building(block, geom.ring, 'row', geom.front, q.street, seed, curved)
        break
      }
    }
  }
}
// A taller second generation of buildings rose in the deeper courts.
// Give the towers access between two lower streets, keeping a view to
// the older cornice. The larger gardens contain groups of studio flats.
function tower(block) {
  const { f, rows, plan } = block
  const seed = f.index * 4096 + 3249
  const axes = [[1, 0], rows.slice().sort((a, b) => b.w - a.w)[0].v]
  const [left, top, right, bottom] = bounds(f.outline)
  const a = (left + right) * 0.5,
    b = (top + bottom) * 0.5
  const rw = hash(seed, 410)
  const aspect = 1.17 + rw * 0.27
  const candidates = []
  for (let i = -5; i <= 5; i++)
    for (let j = -5; j <= 5; j++) {
      const p = [a + (i * (right - left)) / 22, b + (j * (bottom - top)) / 22]
      if (!interior(f.outline, p, 7.65)) continue
      candidates.push({ p, d: hypot(i, j) })
    }
  candidates.sort((p, q) => p.d - q.d)
  for (let s = plan.tower > 20 ? 32 : 27; s >= 13.65; s -= 1.178) {
    for (let { p } of candidates)
      for (let v of axes) {
        const ring = rectangle(p, s * aspect, s, v)
        if (!block.buildings.every((k) => apart(ring, k.ring, 1.838)) || !inPlot(f, ring, 1.211)) continue
        let bevel = hash(seed, 93) < 0.72 ? 0.169 : 0.047
        let k = bevel > 0.1 && hash(seed, 94) < 0.54 ? 4 : 1
        const t = chamfer(ring, s * bevel, k)
        building(block, t, 'tower', k, rows[0].street, seed, false)
        return
      }
  }
}
function backLots(block) {
  const { f, rows, plan } = block
  if (f.space < (plan.home ? 9150 : 14285)) return
  const [left, top, right, bottom] = bounds(f.outline)
  const large = plan.style === 'works' || plan.style === 'mill'
  const nx = max(1, round((right - left - 46) / (plan.home ? 24.91 : large ? 47.283 : 38.21)))
  const nz = max(1, round((bottom - top - 46) / (plan.home ? 35.73 : large ? 49.62 : 45.71)))
  const near = rows[0].street
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const seed = f.index * 4096 + 3341 + i + 29 * j
      if (hash(seed, 95) < 0.188) continue
      const p = [
        left + 23 + ((i + 0.5) * (right - left - 46)) / nx,
        top + 23 + ((j + 0.5) * (bottom - top - 46)) / nz,
      ]
      if (!contains(f.outline, p)) continue
      const frontage = plan.home ? 13.679 : large ? 32.238 : 23.614
      const depth = plan.home ? 11.136 : large ? 23.7 : 15.24
      const v = j % 2 ? [1, 0] : [-1, 0]
      for (let k of [1.064, 0.9]) {
        const ring = rectangle(p, frontage * k, depth, v)
        if (!allowed(block, ring, 4.709, 3.229)) continue
        building(block, ring, 'yard', 0, near, seed)
        break
      }
    }
}
export function titles(city = cityNetwork()) {
  const blocks = [],
    stock = []
  for (let f of city.lots) {
    if (publicSpace(f)) continue
    const plan = charter(f)
    const rows = frontages(f, plan.offset)
    const block = { f, plan, rows, buildings: [] }
    if (!plan.point || !wedge(block)) arrange(block)
    if (plan.tower) tower(block)
    backLots(block)
    stock.push(...block.buildings)
    blocks.push(block)
  }
  return { blocks, stock }
}
let current
export function registry() {
  return current || (current = titles())
}

// Keep only the lot and a small numeric plan on the transfer boundary.
// Rebuild local coordinate frames without a second siting search.
export function deeds(blocks) {
  return blocks.map((block) => [
    block.f.index,
    block.buildings.map((b) => [b.ring, b.type, b.facade.i, b.street, b.id, b.bend]),
  ])
}
export function readDeeds(list, city = cityNetwork()) {
  const lots = new Map(city.lots.map((f) => [f.index, f]))
  const blocks = [],
    stock = []
  for (let [id, items] of list) {
    const f = lots.get(id),
      plan = charter(f)
    const block = { f, plan, buildings: [] }
    for (let args of items) stock.push(building(block, ...args))
    blocks.push(block)
  }
  current = { blocks, stock }
  return current
}
