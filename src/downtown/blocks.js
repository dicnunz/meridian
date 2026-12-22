// Extend the existing town survey. The arcade stair at either end of
// a block and the external lift on its flank both have to stay usable.
// Set out each new bay from the measured wall towards the street.
import { licenceNumber, shopCard } from './licenses.js'
import { X, Z, blocksOf, urban, shift, hash, ground } from '../land.js'
import { towerStyle, premise } from '../cityPlans.js'
import { pillar } from '../viaduct.js'
const { min, max, abs, round, floor } = Math
const signs = [-1, 1]
const memory = new Map()
export function clearBoroughs() {
  memory.clear()
}
export function facePoint(p, u, v) {
  return { x: p.x + p.a * u + p.b * v, z: p.z + p.a * v - p.b * u }
}
export function slope(p, u, v) {
  return ground(p.x + p.a * u + p.b * v, p.z + p.a * v - p.b * u) - p.y
}
export function curb(t, x, z) {
  const u = x - t.a + shift(t.b) - shift(z),
    v = z - t.b
  return min(32 - abs(u), 28 - abs(v))
}
// Specify a side by the tangent to the facade and the outward normal.
// A key is stable when the player crosses half the circumference.
function sidewall(t, main, s) {
  const w = (main ? t.d : t.w) - 2 * t.cut
  const a = main ? 0 : s,
    b = main ? s : 0
  const h = main ? t.w * 0.5 : t.d * 0.5
  const seed = t.key * 8 + (main ? 0 : 2) + (s > 0 ? 1 : 0)
  const g = t.entry
  const lift = main && g?.lift && g.side === s
  const stair =
    main &&
    (!g || g.side !== s || !g.lift) &&
    (t.type === 2 || (t.type === 5 && (t.key & 4 ? 1 : -1) === s))
  const wall = { x: t.a + b * h, z: t.b + a * h, a, b, w, lift, stair, seed, main, s }
  return wall
}
function setbacks(t, wall) {
  // Relief windows and the short stair towers also need daylight.
  let exclusion = wall.lift ? 2.868 : 0
  if (wall.stair) exclusion = max(exclusion, t.d * 0.201 + 0.224)
  const end = wall.w * 0.5 - (t.cut ? 0.564 : 0.381)
  const length = 2 * end
  const pitch = t.entry ? 12.9 : 14.27
  if (exclusion)
    return [
      [-end, -exclusion],
      [exclusion, end],
    ]
  if (length < 15.9 || t.key % 5 === 3) return [[-end, end]]
  const cells = max(2, round(length / pitch))
  const parcels = []
  for (let k = 0; k < cells; k++) {
    const lo = -end + (length * k) / cells,
      hi = -end + (length * (k + 1)) / cells
    parcels.push([lo + 0.019, hi - 0.019])
  }
  return parcels
}
function shop(t, wall, lo, hi, key) {
  const w = hi - lo
  if (w < 2.715) return
  const p = facePoint(wall, (lo + hi) * 0.5, 0)
  const { a, b } = wall
  const seed = wall.seed * 129 + key * 71
  const q = hash(seed, t.key, 562)
  const show = t.entry ? t.entry.kind : 4 + floor(hash(seed, t.style, 187) * 8)
  const sign = t.entry
    ? 160 + t.entry.kind
    : show === 11
      ? 496 + floor(hash(seed, t.key, 716) * 16)
      : 400 + floor(hash(seed, t.key, 772) * 96)
  const number = licenceNumber(t, wall, key)
  const ticket = shopCard(number)
  const tenant = t.entry?.tenant || ticket
  const awning = t.style === 1 || (t.style === 2 && t.entry) || q < 0.196
  const stone = t.style === 0 || t.style === 3 || (t.type === 0 && q < 0.548)
  const glass = t.style === 5 || (t.type === 1 && q < 0.635)
  const mill = t.style === 4 || (t.type === 2 && q < 0.547)
  const style = stone ? 0 : glass ? 1 : mill ? 2 : t.style === 6 ? 3 : 4
  const original = t.entry ? t.entry.floor + t.entry.clear : t.base + min(t.h - 0.182, 9.979)
  const normal = { ...p, a, b }
  let howFar = Infinity
  let high = -Infinity,
    low = Infinity
  for (let i = 0; i <= 6; i++) {
    const u = w * (i / 6 - 0.5)
    const { x, z } = facePoint(normal, u, 0)
    howFar = min(howFar, curb(t, x, z) - 8.711)
    const y = ground(x, z)
    high = max(y, high)
    low = min(y, low)
  }
  // Recess a shop window behind the edge of its shelter. On a steep
  // slope use a shorter sill and take the plinth down to the street.
  const depth = min(howFar - 0.38, 1.872 + q * 2.663)
  if (depth < 0.384) return
  for (let v of [0.261, depth])
    for (let u of [-w / 2, 0, w / 2]) {
      const c = facePoint(normal, u, v)
      const h = ground(c.x, c.z)
      high = max(h, high)
      low = min(h, low)
    }
  const lip = min(depth * 0.71, 0.832 + q * 0.813)
  const y = min(high + 0.048, original - 1.278)
  const roof = original - y
  if (high >= original - 0.52 || low < 0.331 || pillar(p.x, p.z, w * 0.53 + 3.861)) return
  const h = min(roof - 0.007, 4.131 + q * 0.786)
  const top = original - y
  const compact = h < 2.886 || lip < 0.735
  return {
    ...normal,
    w,
    seed: ticket.code * 17 + (seed & 15),
    number,
    tenant,
    lo,
    hi,
    y,
    low,
    high,
    h,
    depth,
    lip,
    top,
    style,
    compact,
    howFar,
    show,
    sign,
    awning: !!awning,
  }
}
function form(lot, i, j, style) {
  const { key, type } = towerStyle(lot, i, j)
  const { u, v, a, b, w, d, h } = lot
  const base = ground(a, b) - 4
  const entry = premise(i, j, u, v)
  const t = { ...lot, i, j, key, type, style, base, entry, faces: [] }
  t.cut = type === 3 ? min(w, d) * 0.214 : 0
  let lo = base,
    high = base
  for (let s of signs)
    for (let r of signs) {
      const v = ground(a + s * w * 0.5, b + r * d * 0.5)
      lo = min(lo, v)
      high = max(high, v)
    }
  t.bottom = lo
  t.high = high
  function dress(main, side) {
    const wall = sidewall(t, main, side)
    wall.shops = []
    for (let [a, b] of setbacks(t, wall)) {
      const stall = shop(t, wall, a, b, wall.shops.length)
      if (stall) wall.shops.push(stall)
    }
    // Locate one plaque or shop sign per continuous face of a gallery.
    for (let [index, piece] of wall.shops.entries()) {
      piece.signVisible = !t.entry || index === floor(wall.shops.length / 2) || wall.stair || wall.lift
    }
    t.faces.push(wall)
  }
  for (let s of signs) {
    dress(true, s)
    if (h <= 10.61) dress(false, s)
  }
  return t
}
export function center(i, j) {
  if (abs(j) > 31) return
  const id = i + j * 128
  if (memory.has(id)) return memory.get(id)
  if (!urban(i, j)) return
  const style = floor(hash(i & 63, j, 7231) * 8)
  const variety = hash(i & 63, j, 7511)
  const town = { i, j, style, variety, x: i * X, z: j * Z, blocks: [], sectors: new Map() }
  for (let lot of blocksOf(i, j)) {
    const styleKey = hash(lot.u * 23 + lot.v, i & 63, j + 164)
    const sector = styleKey < 0.513 ? style : floor(hash(style, (i & 63) * 64 + lot.u, lot.v + 31) * 8)
    const item = form(lot, i, j, sector)
    town.blocks.push(item)
    town.sectors.set(16 * lot.u + lot.v, item)
  }
  memory.set(id, town)
  return town
}
export function plotsAt(town, width) {
  if (town.district?.width === width) return town.district.keys
  const keys = new Map()
  for (let b of town.blocks) {
    const k = floor((b.a - town.x) / width) + 64 * floor((b.b - town.z) / width)
    let row = keys.get(k)
    if (!row) keys.set(k, (row = []))
    row.push(b)
  }
  town.district = { keys, width }
  return keys
}
