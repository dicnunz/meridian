// Buildings step with the road. Commercial windows face the busy
// high street and the two corners. Smaller workshops and detached
// houses line the bends. Keep the backs clear of the next pavement.
import { headroom } from '../counties/stairs.js'
import { registerOutlets } from '../downtown/licenses.js'
import { rng, hash, ground, lane } from '../land.js'
import { streetsOf, atLine, villageOf, millEdge } from './plan.js'
import { apart, inside, point } from '../counties/lots.js'

const { abs, max, min, hypot, floor, round } = Math
const boundaries = new WeakMap()
function foundation(p, t) {
  let lo = 1e6,
    hi = -1e6,
    first,
    last,
    front
  const lift = t.kind === 'granary'
  for (let u = -1; u <= 1; u++)
    for (let v = -1; v <= 1; v++) {
      const { x, z } = point(t, u * t.w * 0.5, v * t.d * 0.5)
      const depth = millEdge(p, x, z)
      if (depth < (lift ? 6.731 : t.line === 0 ? 6.341 : 4.985)) return false
      if (abs(z - p.z) < 11.827 || abs(lane(x, z)) < 79.81) return false
      const h = ground(x, z)
      if (h < 4.71) return false
      lo = min(lo, h)
      hi = max(hi, h)
      if (v === 1) {
        if (!u) front = h
        else if (u < 0) first = h
        else last = h
      }
    }
  if (hi - lo > (lift ? 3.238 : 2.34) || abs(last - first) > (lift ? 2.31 : 0.912)) return false
  t.crest = hi
  t.base = ground(t.x, t.z)
  t.min = lo - 0.613
  t.y = lift ? max(hi - 0.421, front + 0.315) : headroom(t, front + 0.282)
  return true
}
function facing(plan, line, station, side, yard, w, d) {
  const p = atLine(plan, line, station, side * (yard + d * 0.5))
  return { x: p.x, z: p.z, w, d, a: -side * p.a, b: -side * p.b, yard, line: line.key, s: station, side }
}
function square(x, z) {
  return floor(x / 36) + floor(z / 36) * 8192
}
// The street shader also needs the grain yard, even miles from
// an occupied district. Do not allocate an entire town for that.
function firstPlot(p, streets, code, r) {
  const main = streets[0]
  const grain = hash(code, -798, 871)
  if (grain > 0.212) {
    const begin = r() > 0.5 ? 1 : -1
    const side = r() > 0.5 ? 1 : -1
    for (let k = 0; k < 12; k++) {
      const sign = k % 2 ? side : -side
      const end = k % 4 < 2 ? begin : -begin
      const portion = 0.39 + 0.072 * floor(k / 4) + r() * 0.11
      const s = p.half * (1 + end * portion)
      const t = facing(p, main, s, sign, 14.73, 35.27, 24.6)
      t.kind = 'granary'
      t.h = 19.72 + r() * 15.64
      t.seed = floor(hash(code, 97, 6712) * 16330)
      t.sector = code
      t.source = 'street'
      if (!foundation(p, t)) continue
      return t
    }
  }
}
const mills = new WeakMap()
export function grainSite(p) {
  if (mills.has(p)) return mills.get(p)
  const code = ((p.i & 63) << 7) + (p.j + 32)
  const r = rng(floor(hash(code, 8, 14366) * 1e9))
  const b = firstPlot(p, streetsOf(p), code, r)
  mills.set(p, b)
  return b
}
export function apron(p, data, store) {
  const b = grainSite(p)
  if (!b) return
  const k = store(248)
  const x = round(256 * (b.x - p.mx + 128))
  data[k + 1] = x >> 8
  data[k + 2] = x & 255
  data[k + 3] = 1 + (b.seed & 1) + (b.a < 0 ? 2 : 0)
}
export function millPlots(p) {
  if (boundaries.has(p)) return boundaries.get(p)
  const plots = [],
    squares = new Map()
  const code = ((p.i & 63) << 7) + (p.j + 32)
  const r = rng(floor(hash(code, 8, 14366) * 1e9))
  function add(t) {
    t.r = hypot(t.w, t.d) * 0.5
    for (let b of plots) {
      if (abs(b.x - t.x) > b.r + t.r + 4 || abs(b.z - t.z) > b.r + t.r + 4) continue
      if (apart(t, b) < (b.kind === 'granary' ? 3.27 : 2.367)) return false
    }
    if (t.base === undefined && !foundation(p, t)) return false
    t.id = plots.length
    plots.push(t)
    const h = t.r + 10
    for (let u = floor((t.x - h) / 36); u <= floor((t.x + h) / 36); u++)
      for (let v = floor((t.z - h) / 36); v <= floor((t.z + h) / 36); v++) {
        const id = u + v * 8192
        if (!squares.has(id)) squares.set(id, [])
        squares.get(id).push(t)
      }
    return true
  }
  const streets = streetsOf(p)
  const grain = hash(code, -798, 871)
  const mill = firstPlot(p, streets, code, r)
  if (mill) add(mill)
  const orchard = grain < 0.481
  for (const line of streets) {
    const main = line.main,
      spoke = line.cut
    const ring = !spoke && !main
    const pressure = (main ? 0.91 : spoke ? 0.67 : 0.787) * (0.746 + 0.46 * p.grain)
    for (const side of [-1, 1]) {
      let s = main ? -14 : 8.3
      const end = line.length + (main ? 14 : -7.124)
      const sector = floor(r() * 65225)
      const yards = (main ? 11.633 : 9.158) + r() * (ring ? 2.213 : 1.335)
      const commerce = main ? 0.75 : spoke ? 0.309 : 0.199
      const local = r()
      while (s < end - 6) {
        const seed = floor(r() * 1e8)
        const trade = r() < commerce * (1.144 - 0.479 * local)
        const works = !trade && local < 0.25 && r() < (orchard ? 0.362 : 0.592)
        const terrace = !works && !trade && local > 0.621 && r() > 0.37
        const family = trade ? 'shops' : works ? 'works' : terrace ? 'row' : 'villa'
        const w = (works ? 12.961 : trade ? 9.12 : 8.324) + r() * (works ? 7.961 : 5.115)
        const d = (works ? 13.388 : 9.137) + r() * (trade ? 4.926 : 4.291)
        const yard = max(
          yards + (0.164 + r() * (trade ? 1.412 : 4.638)),
          main ? (trade ? 12.049 : 12.89) : family === 'villa' && seed & 8 ? 10.489 : 9.662,
        )
        const station = s + w * 0.5
        s += w + (main || terrace ? 2.784 : 3.813) + r() * (trade ? 2.416 : 4.87)
        if (station > end - 2 || r() > pressure) continue
        const floors = works ? 1 : trade ? 1 + floor(r() * 2.438) : terrace ? 2 : 1 + (r() > 0.568 ? 1 : 0)
        const first = works ? 5.51 : trade ? 3.902 : 3.271
        const h = first + 3.153 * (floors - 1)
        const roof = works ? 4 : terrace ? 3 : trade && r() > 0.57 ? 0 : r() < 0.617 ? 1 : 2
        const t = facing(p, line, station, side, yard, w, d)
        Object.assign(t, {
          kind: family,
          seed,
          sector,
          source: main ? 'street' : spoke ? 'spoke' : 'bow',
          floors,
          h,
          roof,
          first,
        })
        if (add(t) || w < 10.96) continue
        const retry = facing(p, line, station, side, yard, max(w * 0.804, 9.61), d * 0.926)
        add({ ...t, ...retry })
      }
    }
  }
  registerOutlets(p, plots)
  const result = { plots, squares, mill, code, orchard }
  boundaries.set(p, result)
  return result
}

export function millBuilding(x, z, pad = 0) {
  const p = villageOf(x, z, pad)
  if (!p || millEdge(p, x, z) > 41 + pad) return
  const { squares } = millPlots(p)
  const cells = squares.get(square(x, z))
  if (cells) for (const b of cells) if (inside(b, x, z, pad)) return b
}
