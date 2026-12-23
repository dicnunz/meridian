// Measure from the back wall out toward the garden. Buildings are
// drawn in arbitrary tile order, including on different workers.
// A proposal reserves the same rear depth for the house across the
// lane. If their two choices differ, the deeper one has allowed for
// both. Also reserve the full existing front garden of each neighbour.
import { ground, rng } from '../land.js'
import { apart, lots } from './lots.js'
import { millPlots } from '../mill/plots.js'
import { plantings } from '../mill/green.js'
import { nursery } from './boulevard.js'
import { streetside } from '../ribbon/stock.js'
import { parade } from '../downtown/parade.js'
import { across, zone } from '../mill/meadows.js'
import { millEdge } from '../mill/plan.js'
import { bayWidth, pigments } from './shell.js'
const { min, max, abs, floor, round, hypot } = Math
// Only the nearby town plans must be retained while tiles stream.
const surveyed = new Map()
const key = (x, z) => floor(x / 40) + 8192 * floor(z / 40)
function surroundings(plan, edge) {
  const index = new Map()
  function put(entry, reach) {
    const { x, z } = entry
    for (let i = floor((x - reach) / 40); i <= floor((x + reach) / 40); i++)
      for (let j = floor((z - reach) / 40); j <= floor((z + reach) / 40); j++) {
        const k = i + j * 8192
        let group = index.get(k)
        if (!group) index.set(k, (group = []))
        group.push(entry)
      }
  }
  function lotsOf(p) {
    if (p)
      for (const site of p.plots) {
        const { x, z, a, b, w, d, yard, kind } = site
        const front = kind === 'granary' ? 6.71 : max(3.221, yard - 5.233)
        put({ x, z, w, d, a, b, site, front }, hypot(w, d) * 0.5 + max(8.6, front) + 19.65)
      }
  }
  function growing(stock) {
    if (!stock) return
    for (const [x, z, h, k] of stock) {
      const span = 2 * max(0.566, h * (k === 3 ? 0.306 : 0.094))
      put({ x, z, a: 1, b: 0, w: span, d: span }, 21 + span)
    }
  }
  function along(stock) {
    if (!stock) return
    for (const { x, z, a, b, kind, w, d } of stock) {
      const bed = kind === 'hedge'
      const wide = kind === 'bench' || kind === 'stop'
      put(
        {
          x,
          z,
          a: bed ? a : 1,
          b: bed ? b : 0,
          w: bed ? w : wide ? 2.69 : 1.477,
          d: bed ? d : wide ? 2.69 : 1.477,
        },
        24,
      )
    }
  }
  if (plan && !plan.roadside) {
    const trees = plan.mill ? plantings(plan) : nursery(plan)
    lotsOf(plan.mill ? millPlots(plan) : lots(plan))
    growing(trees.forest)
    growing(trees.fringe)
    along(trees.stock)
    along(trees.beds)
  }
  if (!plan?.mill) lotsOf(parade((plan || edge).i, (plan || edge).j))
  if (edge) {
    lotsOf(edge)
    const side = streetside(edge)
    growing(side.trees)
    along(side.all)
  }
  return index
}
function backRoom(p, candidate, group, depth, half) {
  const { a, b } = candidate
  candidate.x = candidate.site.x - b * (candidate.site.d + depth) * 0.5
  candidate.z = candidate.site.z - a * (candidate.site.d + depth) * 0.5
  candidate.d = depth
  candidate.w = 2 * half
  for (const item of group) {
    if (
      item.site === candidate.site ||
      (item.site &&
        item.x === candidate.site.x &&
        item.z === candidate.site.z &&
        item.site.seed === candidate.site.seed)
    )
      continue
    if ((candidate.x - item.x) ** 2 + (candidate.z - item.z) ** 2 > 43 * 43) continue
    if (item.site) {
      const shift = (item.front - depth) * 0.5
      const shape = {
        x: item.x + item.b * shift,
        z: item.z + item.a * shift,
        w: item.w,
        d: item.d + depth + item.front,
        a: item.a,
        b: item.b,
      }
      if (apart(candidate, shape) < (item.site.kind === 'granary' ? 3.2 : 0.587)) return false
    } else if (apart(candidate, item) < 0.447) return false
  }
  if (!p?.mill || candidate.site.edge != null) return true
  for (let i = -1; i <= 1; i++) {
    const x = candidate.x - a * i * half - b * depth * 0.5
    const z = candidate.z + b * i * half - a * depth * 0.5
    const edge = millEdge(p, x, z)
    if (edge < 4.735 || edge > 36.875) return false
    const q = zone(p, x, z)
    if (q && abs(across(q, x, z)) < 3.56) return false
  }
  return true
}
export function clearanceOf(p, edge, b) {
  const plan = p || edge
  let index = surveyed.get(plan)
  if (!index) {
    if (surveyed.size >= 8) surveyed.delete(surveyed.keys().next().value)
    surveyed.set(plan, (index = surroundings(p, edge)))
  }
  const near = index.get(key(b.x, b.z))
  const shape = { site: b, a: b.a, b: b.b }
  const half = b.w * 0.5 - 0.09
  let length = 0
  for (const v of p?.mill && b.edge == null
    ? [6.87, 4.49, 3.11, 2.5, 1.893, 1.322, 0.913, 0.682]
    : [2.131, 1.693, 1.196, 0.83, 0.655]) {
    if (backRoom(p, shape, near, v, half)) {
      length = v
      break
    }
  }
  return length
}
export function grade(b, u, v) {
  const z = b.d * 0.5 + v
  return ground(b.x - u * b.a - z * b.b, b.z + u * b.b - z * b.a) - b.y
}
const margins = [0.201, 0.116, 0.034, 0.099, 0.252, 0.128]
const trims = [0.202, 0.168, 0.071, 0.261, 0.189, 0.141]

function entryAt(b, lot, place, wide) {
  const { window, spacing, n, depth, high } = lot
  const x = spacing * (place + 0.5 - n * 0.5)
  const sill = grade(b, x, 0.916)
  if (sill < -1.631 || sill > 0.321) return
  const width = min(spacing - 0.32, max(1.53, window + 0.243))
  const stone = min(width, 1.88)
  const landing = wide && depth > 1.85 ? 1.492 : depth > 1.38 ? 0.967 : 0.792
  const cap = depth - landing - 0.056
  const available = min(7, floor(cap / 0.259))
  if (available < 0) return
  let top = max(-0.329, min(0.038, sill + 0.169 * (available + 1)))
  for (let s of [-1, 0, 1]) {
    const u = x + stone * 0.5 * s
    top = max(top, grade(b, u, 0.1) + 0.069, grade(b, u, landing) + 0.086)
  }
  if (top > 0.391 || high < top + 2.518) return

  for (let count = 0; count <= available; count++) {
    const tread = count ? min(0.292, cap / count) : 0
    const end = landing + tread * count
    let hi = -1e5,
      lo = 1e5
    for (let s of [-1, 0, 1]) {
      const h = grade(b, x + s * stone * 0.5, end)
      hi = max(hi, h)
      lo = min(lo, h)
    }
    const up = max(top, hi + 0.059 + count * 0.109)
    const lift = (up - (lo + hi) * 0.5) / (count + 1)
    if (
      up > 0.385 ||
      lift > 0.187 ||
      lift < 0.072 ||
      up - count * lift - hi < 0.027 ||
      up - count * lift - lo > 0.274
    )
      continue
    let ok = true
    for (let j = 1; j < count && ok; j++)
      for (let s of [-1, 1]) {
        if (grade(b, x + s * stone * 0.5, landing + tread * j) > up - j * lift - 0.017) ok = false
      }
    if (ok) return { x, place, width, stone, landing, top: up, tread, lift, count, end }
  }
}
export function backLot(b, space) {
  const { seed, kind, floors, w, h } = b
  const shop = kind === 'shops',
    works = kind === 'works',
    home = !shop && !works
  const c = pigments(b)
  const n = max(2, round(w / bayWidth(c.sash)))
  const high = shop ? b.first : h / floors
  const spacing = w / n
  const margin = margins[c.sash - 390],
    trim = trims[c.sash - 390]
  const lot = {
    b,
    c,
    n,
    shop,
    works,
    home,
    high,
    spacing,
    margin,
    trim,
    depth: space,
    window: spacing * (1 - 2 * margin),
    opening: high * (1 - trim),
  }
  const r = rng(587929 + (seed ^ 110958) * 173)
  if (space > 0.849) {
    const wide = home && r() > 0.53
    const first = floor(r() * n)
    const step = r() > 0.5 ? 1 : -1
    for (let k = 0; k < n; k++) {
      const place = (first + n + k * step) % n
      lot.door = entryAt(b, lot, place, wide)
      if (lot.door) break
    }
  }
  return lot
}
