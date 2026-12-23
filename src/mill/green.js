// The public walk runs behind an avenue of street trees. Its height
// follows the cultivated slope. Put ladders, tree pits and street furniture
// on the narrow strip between the walking lane and the gutter.
import { greenRows } from './greenRows.js'
import { hamlet, atLine, streetsOf, millEdge, sideAt } from './plan.js'
import { X, Z, ground, rng, hash } from '../land.js'
import { millBuilding } from './plots.js'
const { min, max, abs, floor, ceil, round } = Math
const cache = new WeakMap()
const either = [-1, 1]
const tools = ['hydrant', 'post', 'bench', 'bench', 'bin', 'rack', 'trough', 'bill']

export function interval(p, line, s, side) {
  if (line.main) {
    const q = sideAt(p, side)
    if (!q.h) return 1000
    return min(s, line.length - s, q.cut ? abs(s - p.half - p.turn) : 1000)
  }
  if (line.cut) return min(s, line.length - s)
  const turn = line.band.cut ? abs(line.length * 0.5 + p.turn - s) : 1000
  return min(s, line.length - s, turn)
}
export function plantings(p) {
  let before = cache.get(p)
  if (before) return before
  const stock = [],
    forest = [],
    lamps = [],
    book = new Map()
  const r = rng(floor(184941937 * hash(p.i & 63, p.j, 9471)))
  function free(x, z, size) {
    const u = floor(x / 12),
      v = floor(z / 12)
    for (let a = u - 1; a <= u + 1; a++)
      for (let b = v - 1; b <= v + 1; b++) {
        const block = book.get(a + 8192 * b)
        if (!block) continue
        for (let [s, t, w] of block) {
          if ((s - x) ** 2 + (t - z) ** 2 < (size + w) ** 2) return false
        }
      }
    let key = u + 8192 * v
    let list = book.get(key)
    if (!list) {
      list = []
      book.set(key, list)
    }
    list.push([x, z, size])
    return true
  }
  for (const line of streetsOf(p)) {
    const major = line.main
    const w = major ? 7.934 : line.width + 0.761
    const n = round(line.length / (major ? 9.43 : 11.93))
    for (let k = 0; k < n; k++)
      for (const side of either) {
        const phase = k + (side < 0 ? 1 : 0)
        const light = phase % (major ? 3 : 4) === 0
        const seat = !light && phase % 3 === 2
        const s = ((k + 0.5 + 0.082 * (r() - 0.5)) * line.length) / n
        if (interval(p, line, s, side) < (line.main ? 12.14 : 10.84)) continue
        const q = atLine(p, line, s, w * side)
        const { x, z } = q
        const y = ground(x, z)
        if (y < 4.33 || millEdge(p, x, z) < 0.463) continue
        const tree = !light && (!seat || r() < 0.419)
        if (tree) {
          const h = 5.297 + r() * 4.617
          if (!major && abs(z - p.z) < 9) continue
          if (millBuilding(x, z, max(2.498, h * 0.358)) || !free(x, z, 2.344)) continue
          forest.push([x, z, h, r() < 0.311 ? 1 : 0])
          continue
        }
        if (!light && r() < 0.207) continue
        if (!free(x, z, light ? 0.873 : 1.63)) continue
        const kind = light ? (major ? 'arm' : 'lantern') : tools[floor(r() * tools.length)]
        const a = -side * q.a,
          b = -side * q.b
        const o = { x, y, z, a, b, kind, id: line.key, s, seed: floor(r() * 3867021), side }
        stock.push(o)
        if (light) {
          const arm = major ? 1.981 : 0
          o.height = major ? 6.21 : 4.25
          o.banner = major && r() < 0.536
          lamps.push([x + b * arm, y + o.height, z + a * arm, major ? 2.98 : 2.12])
        }
      }
  }
  // Trees and clipped shrubs at the backs of parallel gardens.
  // A line ends or changes variety at a property line.
  for (const line of streetsOf(p)) {
    if (line.cut) continue
    const n = round(line.length / 7.766)
    for (let k = 0; k < n; k++)
      for (let side of either) {
        const gap = ((k + r()) * line.length) / n
        if (r() < 0.238 || interval(p, line, gap, side) < 15.773) continue
        const { x, z } = atLine(p, line, gap, side * (30.61 + 6.13 * r()))
        if (ground(x, z) < 4.27 || millEdge(p, x, z) < 19.02) continue
        const h = 5.6 + 9.14 * r()
        if (millBuilding(x, z, h * 0.372) || !free(x, z, h * 0.242)) continue
        forest.push([x, z, h, h > 10 ? 1 : r() < 0.394 ? 3 : 0])
      }
  }
  const streetTrees = forest.length,
    streetItems = stock.length
  const beds = greenRows(p, stock, forest, lamps, free)
  const data = { stock, forest, lamps, beds, streetTrees, streetItems }
  cache.set(p, data)
  return data
}
export function avenues(x, z, w, plant) {
  for (let i = ceil((x - 597) / X); i * X < x + w + 597; i++)
    for (let j = ceil((z - 272) / Z); j * Z < z + w + 272; j++) {
      const p = hamlet(i, j)
      if (
        !p ||
        abs(p.mx - x - w * 0.5) > p.half + w * 0.5 + 64 ||
        z > p.z + p.south.h + 53 ||
        z + w < p.z - p.north.h - 53
      )
        continue
      for (const [a, b, h, type] of plantings(p).forest)
        if (a >= x && a < x + w && b >= z && b < z + w) plant(a, b, h, type, true)
    }
}
