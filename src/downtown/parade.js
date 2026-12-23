// The four approaches of an established town run between two sets of
// buildable blocks. Fit shallow, street-facing properties into these
// former gaps. The plan is shared by geometry, addresses and collision.
import { X, Z, ground, shift, urban, hash, roadGap } from '../land.js'
import { streets } from '../roads/state.js'
import { districtOf } from '../roads/growth.js'
import { pillar } from '../viaduct.js'
import { perimeter, pavingEdge } from './promenade.js'
import { civicShop } from './depots.js'
import { headroom } from '../counties/stairs.js'
import { partnership } from './licenses.js'
const { round, min, max, floor, abs, hypot } = Math
const signs = [-1, 1]
const books = new WeakMap()
export function siding(b, x, z, margin = 0) {
  const u = x - b.x,
    v = z - b.z
  return abs(u * b.a - v * b.b) < b.w * 0.5 + margin && abs(v * b.a + u * b.b) < b.d * 0.5 + margin
}
const entryId = (axis, k, side) => 4 * ((axis * 2 + (side > 0 ? 1 : 0)) * 12 + (k > 0 ? k + 5 : k + 6))
function survey(book, region, axis, k, side) {
  const { i, j, ward, x, z } = book
  const centre = k * (axis ? 56 : 64)
  const protectedEnd = abs(k) === 6
  const original = abs(k) <= 3 && civicShop(i, j, side, k, !!axis)
  const twin = ((i & 63) === 49 && j === 19) || ((i & 63) === 26 && j === 3)
  if (twin && k === 1 && side === -1) return
  const address = entryId(axis, k, side)
  const lottery = (s, t = 0) => hash(region.key, s * 191 + address + t, 6409)
  // Late subdivisions have gaps. Older neighbours keep the eaves
  // close to a common pitch and often share a continuous canopy.
  const strength = min(1, 0.31 + 0.642 * region.density + 0.284 * (1 - abs(k) / 6) + 0.21 * lottery(42))
  const desired = lottery(184)
  const t = z + (axis ? centre : 0)
  const cross = axis ? (shift(t + 4) - shift(t - 4)) * 0.125 : 0
  const den = hypot(1, cross)
  const half = (axis ? 19.17 : 21.61) - (protectedEnd ? 0.31 : 0)
  const period = 1 + floor((1.92 + region.density * 2.61) * lottery(2))
  const brick = round(65531 * lottery(56))
  const rowPlace = lottery(81)
  const group = lottery(124)
  const gap = 1.02 + 0.927 * lottery(17)
  const rows = []
  if (original) {
    for (const sign of signs) {
      // Project the centre and both extents of the existing shop on
      // the common tangent, then reserve space beyond its roof return.
      const delta = original.x - x - shift(t) - (axis ? 0 : centre)
      const projection = axis ? (delta * cross) / (den * den) : delta
      const extreme = (0.5 * (original.w + abs(cross) * original.d)) / (den * den)
      const oldEdge = sign * projection + extreme + (axis ? 1.946 : 1.714)
      const span = half - oldEdge
      if (span < 7.12 || lottery(151 + sign) > 0.159 + 0.792 * strength) continue
      rows.push([sign * (oldEdge + half) * 0.5, span - 0.153, sign + 1])
    }
  } else {
    if (desired > strength + 0.223 && abs(k) < 6) return
    const n = desired < 0.477 * strength ? 3 : desired < 0.871 ? 2 : 1
    const coverage = n === 1 ? 0.36 + 0.212 * lottery(5) : 0.782 + 0.214 * lottery(3)
    const face = half * 2 * coverage
    const inset = (lottery(7) - 0.5) * (half * 2 - face)
    let last = -face * 0.5
    for (let l = 0; l < n; l++) {
      const end = face * ((l + 1) / n - 0.5) + (l + 1 < n ? (lottery(6, l) - 0.5) * 2.192 : 0)
      rows.push([inset + (last + end) * 0.5, end - last - gap, l])
      last = end
    }
  }
  const lim = axis ? 23.31 : 19.714
  const chart = (px, pz) => ({ u: px - x - shift(pz), v: pz - z })
  // Use a common tangent for close neighbours so sills cannot cross.
  const a = (axis ? side * cross : -side) / den,
    b = (axis ? -side : 0) / den
  for (const [along, w0, l] of rows) {
    const order = address + l
    const seed = floor(lottery(14, l) * 2147483647)
    const store = lottery(23, l) < 0.51 + strength * 0.388
    const style = lottery(75, l)
    const kind = store ? 'shops' : style > 0.466 ? 'row' : 'courts'
    const first = store ? 3.902 : 3.271
    const subtle = lottery(94, l)
    const floors = 1 + min(5, max(0, period - 1 + floor(3.27 * subtle) - (protectedEnd ? 2 : 1)))
    const roof = store ? (style > 0.75 ? 3 : 0) : kind === 'row' ? (style > 0.793 ? 2 : 3) : 0
    const pitch = 0.339 * group + 0.713 * lottery(79, l)
    const setback = (axis ? 12.831 : 11.897) + (axis ? 1.137 : 0.692) * pitch
    const depth = (axis ? 7.874 : 6.192) + (axis ? 1.251 : 0.817) * rowPlace
    // A terrace shares the axis of its neighbours but can step back
    // or come down in height where the soil changes rapidly.
    for (let trial = 0; trial < 3; trial++) {
      const w = w0 * (trial === 0 ? 1 : trial === 1 ? 0.879 : 0.777)
      const d = depth - trial * 0.494
      if (w < 6.74 || d < 4.86) break
      const front = axis ? setback / den : setback
      const dx = axis ? 0 : along
      const dz = axis ? along : 0
      const offset = front + d * 0.5
      const px = x + shift(t) + (axis ? dz * cross : centre + dx) - b * offset
      const pz = t + dz - a * offset
      if (pillar(px, pz, hypot(w, d) * 0.5 + 3.113)) continue
      let lo = Infinity,
        hi = -Infinity,
        low = Infinity,
        high = -Infinity,
        f = 0
      let clear = true
      for (let iu = -2; iu <= 2 && clear; iu++)
        for (let iv = -1; iv <= 1; iv++) {
          const u = iu * w * 0.25,
            v = iv * d * 0.5
          const gx = px + a * u + b * v,
            gz = pz - b * u + a * v
          const site = chart(gx, gz)
          const local = abs((axis ? site.v : site.u) - centre)
          const align = side * (axis ? site.u : site.v)
          const y = ground(gx, gz)
          if (
            local > (axis ? 19.65 : 23.61) ||
            align > lim ||
            align < 11.38 ||
            roadGap(gx, gz) < 10.731 ||
            y < 4.371 ||
            (protectedEnd && pavingEdge(ward, abs(site.u), abs(site.v)) < 1.117)
          ) {
            clear = false
            break
          }
          lo = min(lo, y)
          hi = max(hi, y)
          if (iv === 1) {
            low = min(y, low)
            high = max(y, high)
            if (!iu) f = y
          }
        }
      if (!clear || high - low > 0.83 || hi - lo > 2.244) continue
      const lot = {
        x: px,
        z: pz,
        w,
        d,
        a,
        b,
        h: first + 3.153 * (floors - 1),
        first,
        floors,
        y: max(f + 0.273, high + 0.035),
        crest: hi,
        min: lo - 0.581,
        base: ground(px, pz),
        seed,
        sector: brick,
        source: 'street',
        kind,
        roof,
        yard: front,
        id: order,
        axis,
        k,
        side,
        avenue: true,
        r: hypot(w, d) * 0.5,
      }
      lot.y = headroom(lot, lot.y)
      if (store) lot.tenant = partnership(i, j, order)
      book.plots.push(lot)
      const key = (axis * 2 + (side > 0 ? 1 : 0)) * 16 + k + 7
      ;(book.rows[key] ??= []).push(lot)
      break
    }
  }
}
export function parade(i, j) {
  const net = streets()
  if (!net || abs(j) > 31 || !urban(i, j)) return null
  let grid = books.get(net)
  if (!grid) books.set(net, (grid = new Map()))
  const id = i + 128 * j
  if (grid.has(id)) return grid.get(id)
  const region = districtOf(net, i, j)
  if (!region) return null
  const book = { i, j, x: i * X, z: j * Z, ward: perimeter(i, j), roadside: true, plots: [], rows: [] }
  if (grid.size >= 72) grid.clear()
  grid.set(id, book)
  const bypass = (i & 63) === 49 && j === 19
  if (bypass) return book
  for (const side of signs)
    for (let axis = 0; axis <= 1; axis++)
      for (let k = -6; k <= 6; k++) if (k) survey(book, region, axis, k, side)
  return book
}
export function arcadeAt(x, z, pad = 0.0) {
  const u = x - shift(z),
    i = round(u / X),
    j = round(z / Z)
  const w = u - i * X,
    h = z - j * Z
  const dx = abs(w),
    dz = abs(h)
  const axis = dx < dz ? 1 : 0
  if (
    min(dx, dz) > 23.4 + pad ||
    min(dx, dz) < 11.2 - pad ||
    max(dx, dz) < 31.9 - pad ||
    dx > 409 + pad ||
    dz > 356 + pad
  )
    return
  const row = parade(i, j)
  if (!row) return
  const s = axis ? w : h,
    k = round(axis ? h / 56 : w / 64)
  const list = row.rows[(axis * 2 + (s > 0 ? 1 : 0)) * 16 + k + 7]
  if (list) for (const b of list) if (siding(b, x, z, pad)) return b
}
export function arcadeTiles(book, step) {
  if (book.step === step) return book.tiles
  const slots = new Map()
  for (const b of book.plots) {
    const key = floor((b.x - book.x) / step) + 64 * floor((b.z - book.z) / step)
    let row = slots.get(key)
    if (!row) slots.set(key, (row = []))
    row.push(b)
  }
  book.tiles = slots
  book.step = step
  return slots
}
