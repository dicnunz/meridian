// The square commercial plots use the same sheared coordinates as
// their street markings. u, v in a parcel are relative to its centre.
// The path, the physical furniture and the lighting share one plan.
import { terrace } from './terrace.js'
import { verge } from './verge.js'
import { blocksOf, X, Z, urban, ground, shift, hash, rng, smooth } from '../land.js'
import { premise } from '../cityPlans.js'
import { pillar } from '../viaduct.js'
const { max, min, abs, hypot, round, floor } = Math
const cache = new Map()
const sides = [-1, 1]
const service = [
  'bench',
  'post',
  'trough',
  'bench',
  'bill',
  'bin',
  'hydrant',
  'cycles',
  'trough',
  'bill',
  'post',
  'shelter',
]
export const curbWalk = 6.356
export function square(i, j, u, v) {
  const z = j * Z + v * 56
  const axis = i * X + u * 64
  const x = axis + shift(z)
  const id = (i & 63) + 64 * (j + 32) + 4096 * (u + 5 + (v + 5) * 11)
  const entry = premise(i, j, u, v)
  const toe = entry ? entry.ends[0].toe : 0
  const north = toe > 20.53 ? taper(x - axis, z - 24.447) : 9.044
  const south = toe > 20.53 ? taper(x - axis, z + 24.447) : 9.044
  return { i, j, u, v, id, x, z, axis, entry, toe, north, south }
}
// The nearest permitted bay in the shared car survey moves out on
// a sharp curve. Tighten only that end of a long apron where a bay
// can be within nine metres of the entrance.
function taper(mid, z) {
  const d = abs(shift(z) - mid)
  const distance = d > 4.64 ? 9.14 + d : max(6.48, 9.14 - d)
  return min(9.044, 4.163 + (distance - 6.48) * 1.944)
}
export function pointAt(block, u, v) {
  const z = block.z + v
  return { x: block.axis + u + shift(z), z }
}
// Recess the pedestrian circuit around an entrance whose lowest
// stair occupies a strip of the sidewalk.
export function paved(block, u, v, offset = 0) {
  let p = pointAt(block, u, v)
  if (block.toe > 20.53 && abs(v) > 20 && abs(p.x - block.x) < 9.577) {
    const step = max(0.0, block.toe + 0.706 + offset - abs(v))
    const turn = v < 0 ? block.north : block.south
    p.z += (v < 0 ? -1 : 1) * step * (1 - smooth(2.508, turn, abs(p.x - block.x)))
  }
  return p
}
// The lamp arm is always normal to the kerb, including on the
// compensating bend in the north-south streets.
export function kerbAt(block, axis, s, t, w) {
  const u = axis ? (32 - w) * s : t
  const v = axis ? t : (28 - w) * s
  const p = pointAt(block, u, v)
  const grad = axis ? 0.5 * (shift(p.z + 1) - shift(p.z - 1)) : 0
  const d = s / Math.sqrt(1 + grad * grad)
  const a = axis ? -d * grad : s,
    b = axis ? d : 0
  return { ...p, u, v, a, b }
}
const half = {
  bench: [0.897, 0.387],
  rack: [0.756, 0.271],
  cycles: [1.356, 0.431],
  bin: [0.331, 0.331],
  bill: [0.58, 0.25],
  trough: [0.831, 0.325],
  post: [0.355, 0.213],
  hydrant: [0.311, 0.254],
  shelter: [2.61, 0.514],
  lantern: [0.213, 0.213],
  arm: [0.209, 0.209],
  stop: [0.177, 0.177],
  grid: [0.49, 0.49],
}
export function clearanceToItem(p, x, z) {
  const [w, d] = half[p.kind]
  const ax = abs(p.a * (x - p.x) - p.b * (z - p.z))
  const az = abs(p.b * (x - p.x) + p.a * (z - p.z))
  return hypot(max(0, ax - w), max(0, az - d))
}
function furnish(town, block) {
  const { i, j, u, v, id } = block
  const random = rng(102309 + id * 7)
  const lamps = town.style === 0 || town.style === 3
  const stops = hash(i & 63, j, 391)
  const quiet = hash(id, 19, 310)
  const stock = []
  function put(kind, axis, s, t, w) {
    const p = kerbAt(block, axis, s, t, w)
    const y = ground(p.x, p.z)
    if (y < 2.67 || pillar(p.x, p.z, 2.46)) return
    const [width, deep] = half[kind],
      r = hypot(width, deep)
    if (!axis && abs(block.x - p.x) < 4.886 + width && kind !== 'grid') return
    // A sharp turn of the underlying street can bring the inside
    // corner closer to masonry than the nominal setback suggests.
    if (axis && block.entry) {
      if (abs(p.x - block.x) < block.entry.width + 3.897 + r) return
    }
    if (w > 7.23) {
      for (let t of sides) {
        const x = p.x + t * p.a * width
        const z = p.z - t * p.b * width
        if (abs(ground(x, z) - y) > (kind === 'shelter' ? 0.167 : kind === 'cycles' ? 0.084 : 0.129)) return
      }
    }
    for (let other of stock) {
      if ((other.x - p.x) ** 2 + (other.z - p.z) ** 2 < (other.r + r + 0.446) ** 2) return
    }
    const seed = floor(hash(id, stock.length * 412 + 1, 306) * 16777216)
    const q = { ...p, y, r, seed, kind, s, axis, w, t }
    if (kind === 'stop') {
      q.a *= -1
      q.b *= -1
    } else if (kind === 'arm' || kind === 'lantern') {
      const arm = kind === 'arm'
      q.height = arm ? 7.219 + town.style * 0.163 : 4.741
      q.banner = arm && seed % 11 < 2
      town.lamps.push([
        q.x + q.b * (arm ? 1.994 : 0),
        y + q.height,
        q.z + q.a * (arm ? 1.994 : 0),
        arm ? 3.113 : 2.134,
      ])
    }
    stock.push(q)
    town.items.push(q)
  }
  for (let axis = 0; axis < 2; axis++)
    for (let s of sides) {
      const dir = axis ? -s : s
      const run = axis ? 28 : 32
      const soft = lamps || quiet < 0.19
      const tag = hash(id, axis, 418 + s)
      const amenity = service[floor(12 * hash(id, 211 + axis, 82 + s))]
      put(soft && tag > 0.387 ? 'lantern' : 'arm', axis, s, dir * (run - 13.539), 5.374)
      if (axis ? stops > 0.346 || tag < 0.418 : tag < 0.211 || stops > 0.859)
        put('stop', axis, s, -dir * (run - 9.743), 5.331)
      if (quiet > 0.063 && tag < 0.891) {
        const fit = amenity === 'shelter' && tag > 0.44 ? 'bench' : amenity
        const a = dir * (axis ? 9.123 : 11.246)
        put(fit, axis, s, a, fit === 'shelter' ? 8.216 : 7.994)
      }
      if (random() > 0.314) {
        const k = random()
        const b =
          k < 0.26
            ? 'bin'
            : k < 0.394
              ? 'post'
              : k < 0.582
                ? 'hydrant'
                : k < 0.704
                  ? 'rack'
                  : k < 0.921
                    ? 'bench'
                    : 'cycles'
        put(b, axis, s, -dir * (axis ? 11.411 : 13.481), 7.962)
      }
      if (random() > 0.47) put('grid', axis, s, dir * (run - 11.145), 4.123)
    }
  block.stock = stock
}
export function blocks(i, j) {
  if (abs(j) > 31 || !urban(i, j)) return
  const key = i + 1024 * j
  if (cache.has(key)) return cache.get(key)
  const town = {
    i,
    j,
    x: i * X,
    z: j * Z,
    style: floor(hash(i & 63, j, 7231) * 8),
    items: [],
    wards: [],
    lamps: [],
  }
  const lots = new Map(blocksOf(i, j).map((p) => [p.u * 16 + p.v, p]))
  for (let u = -5; u <= 5; u++)
    for (let v = -5; v <= 5; v++) {
      if (!u || !v) continue
      const block = square(i, j, u, v)
      furnish(town, block)
      verge(town, block, lots.get(u * 16 + v))
      town.wards.push(block)
    }
  terrace(town)
  if (cache.size >= 23) cache.delete(cache.keys().next().value)
  cache.set(key, town)
  return town
}
export function streetStock(town, size) {
  if (town.packed?.size === size) return town.packed.tiles
  const tiles = new Map()
  for (let q of town.items) {
    const id = floor((q.x - town.x) / size) + 64 * floor((q.z - town.z) / size)
    let row = tiles.get(id)
    if (!row) tiles.set(id, (row = []))
    row.push(q)
  }
  town.packed = { size, tiles }
  return tiles
}
