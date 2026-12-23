// Villages between the large cities. A high street on a parallel
// of the habitat feeds one or two return roads. A cut through the
// village green is optional. The street bends, house foundations,
// agricultural boundaries and tyre noise use the same chart.
import { X, Z, C, hash, rng, shift, ground, urban, woods } from '../land.js'
import { streets, charter } from '../roads/state.js'
import { zone } from './meadows.js'
import { woodlot } from '../wild.js'
const { min, max, abs, sqrt, round, floor, sin, cos, PI } = Math
const mem = new Map()
const notary = new Map()
export function clearSurvey() {
  mem.clear()
  notary.clear()
}
export const sideWidth = 3.671
export const cutWidth = 3.162
export const mainWidth = 4.55
const except = new Set([
  '0,-16',
  '4,-13',
  '-24,6',
  '-12,-25',
  '-3,-12',
  '0,-28',
  '26,3',
  '-15,19',
  '10,-18',
  '-12,5',
  '-13,5',
])
function candidate(i, j) {
  if (streets()) {
    const record = charter(i, j)
    return record?.mill ? record : false
  }
  // Leave the full motorway reservations and approach strips intact,
  // including the bridge foundations built independently at startup.
  if (j < -28 || j > 28 || i === 11 || i === 12 || i === -16 || i === -15) return false
  if (j === -18 || j === -17 || j === 6 || j === 7 || j === 19 || j === 20) return false
  if (except.has(i + ',' + j) || hash(i, j, 5833) > 0.79 || urban(i, j)) return false
  const z = j * Z
  const r = rng(floor(1737252031 * hash(i, j, 24322)))
  const sign = r() < 0.5 ? -1 : 1
  const flip = r() < 0.5 ? -1 : 1
  const both = r() < 0.457
  const cut = r() > 0.27
  // Non-urban cells have no tall buildings in the centre. Keep more
  // than a hectare between the nursery plots and the country lane.
  const half = 89 + floor(68 * r())
  const gap = 301 + floor(r() * 72)
  const turn = floor(35 * r()) - 17
  const grain = r()
  const band = (full, side) => {
    const h = full ? 99 + floor(119 * r()) : 0
    const radius = h ? min(h - 40, 34 + floor(36 * r())) : 0
    const drift = h ? floor(38 * r()) - 18 : 0
    const length = h ? 2 * (h + half) + radius * (PI - 4) : 0
    return { h, radius, drift, length, side, cut: !!h && cut && (flip === side || r() < 0.612) }
  }
  for (let attempt = 0; attempt <= 1; attempt++) {
    const x = i * X
    const offset = gap * (attempt ? -sign : sign)
    const mx = x + offset
    const altitude = ground(mx, z)
    if (altitude < 10.8 || altitude > 284 || woods(mx, z) > 0.565) continue
    const north = band(both || flip < 0, -1)
    const south = band(both || flip > 0, 1)
    const plan = { i, j, x, z, mx, offset, half, north, south, turn, grain, mill: true }
    if (feasible(plan)) return plan
  }
  return false
}
function feasible(plan) {
  const { i, j, mx, z, north, south, half, x } = plan
  const left = mx - half - 56,
    right = mx + half + 56
  if (max(abs(left - x), abs(right - x)) > 594) return false
  const top = z - north.h - 54,
    bottom = z + south.h + 54
  // Check woodland grazing clearings including those belonging to the
  // next cell of the finer wildlife grid. The 75 m strip is wider than
  // a herd at full stride plus a double line of trees.
  for (let u = 3 * i + 94; u <= 3 * i + 97; u++)
    for (let v = 3 * j + 94; v <= 3 * j + 97; v++) {
      const grove = woodlot((u + 192) % 192, v)
      if (!grove) continue
      const local = grove.x + C * floor(u / 192)
      if (local >= left - 76 && local <= right + 76 && grove.z >= top - 76 && grove.z <= bottom + 76)
        return false
    }
  for (let v = top; v <= bottom + 11; v += 11) {
    const here = x + shift(v)
    if (here > left - 84 && here < right + 84) return false
  }
  // The access roads are open to traffic at pavement level, even
  // where roofs aren't profitable. Reject flooded or steep circuits.
  const lines = streetsOf(plan)
  for (const line of lines) {
    let last
    const n = Math.ceil(line.length / 12)
    for (let j = 0; j <= n; j++) {
      const at = atLine(plan, line, (j * line.length) / n)
      const y = ground(at.x, at.z)
      if (y < 5.82 || y > 323) return false
      if (last) {
        const a = at.x - last.x,
          b = at.z - last.z
        if ((y - last.y) ** 2 > 0.147 ** 2 * (a * a + b * b)) return false
      }
      last = { ...at, y }
    }
  }
  return true
}
export function hamlet(i, j) {
  if (j < -28 || j > 28) return
  const k = i + 1024 * j
  let result = mem.get(k)
  if (result !== undefined) return result || undefined
  const col = ((i + 32) & 63) - 32
  const key = col + 32 + 64 * (j + 32)
  if (!notary.has(key)) notary.set(key, candidate(col, j))
  const p = notary.get(key)
  result = !p || i === col ? p : { ...p, i, x: i * X, mx: i * X + p.offset }
  mem.set(k, result)
  return result || undefined
}
export function sideAt(plan, v) {
  return v < 0 ? plan.north : plan.south
}
// x is measured from the village, z from the high street.
export function byway(plan, x, z) {
  const a = sideAt(plan, z)
  const v = abs(z),
    back = v - a.h
  let d = 1000
  if (a.h) {
    const u = x - a.drift * min(1, v / a.h)
    const w = abs(u) - plan.half + a.radius
    const t = back + a.radius
    const ring = max(w, t) <= 0 ? max(w, t) - a.radius : sqrt(max(0, w) ** 2 + max(0, t) ** 2) - a.radius
    d = abs(ring) - sideWidth
    if (a.cut && back <= 0) d = min(d, abs(u - plan.turn) - cutWidth)
  }
  const main = max(v - mainWidth, abs(x) - plan.half - 26)
  return min(main, d)
}
export function millEdge(plan, x, z) {
  return byway(plan, x - plan.mx, z - plan.z)
}
export function villageOf(x, z, pad = 0) {
  const j = round(z / Z),
    v = z - j * Z
  if (abs(v) > 270 + pad) return
  const i = round(x / X),
    u = abs(x - i * X)
  if (u < 79 - pad || u > 596 + pad) return
  const plan = hamlet(i, j)
  if (plan && abs(x - plan.mx) < plan.half + 57 + pad && abs(v) < sideAt(plan, v).h + 53 + pad) return plan
}
export function farmland(x, z, pad = 0) {
  const plan = villageOf(x, z, pad)
  if (!plan) return false
  // The roadside plots include a garden behind the back door.
  return millEdge(plan, x, z) < 38 + pad || !!zone(plan, x, z)
}
const streetBook = new WeakMap()
export function streetsOf(plan) {
  if (streetBook.has(plan)) return streetBook.get(plan)
  const lines = [{ key: 0, main: true, length: plan.half * 2, width: mainWidth }]
  for (const a of [plan.north, plan.south]) {
    if (!a.h) continue
    lines.push({ key: a.side === 1 ? 3 : 1, band: a, length: a.length, width: sideWidth })
    if (a.cut) lines.push({ key: a.side === 1 ? 4 : 2, band: a, length: a.h, cut: true, width: cutWidth })
  }
  streetBook.set(plan, lines)
  return lines
}
export function atLine(plan, line, s, off = 0) {
  const r = line.band
  let u, v, du, dv
  if (line.main) {
    u = s - plan.half
    v = 0
    du = 1
    dv = 0
  } else if (line.cut) {
    u = plan.turn
    v = s
    du = 0
    dv = 1
  } else {
    const { h, radius: t } = r
    const corner = h - t
    const half = plan.half - t
    const end = corner + t * PI * 0.5
    const direction = s <= r.length * 0.5 ? -1 : 1
    const m = direction < 0 ? s : r.length - s
    if (m < corner) {
      u = -plan.half
      v = m
      du = 0
      dv = 1
    } else if (m < end) {
      const angle = (m - corner) / t
      u = -half - t * cos(angle)
      v = corner + t * sin(angle)
      du = sin(angle)
      dv = cos(angle)
    } else {
      u = -half + m - end
      v = h
      du = 1
      dv = 0
    }
    u *= -direction
    dv *= -direction
  }
  if (r) {
    // Each half of the village shears independently with the slope.
    // Width is in drawing metres. The normal used for an actual lot
    // is perpendicular to the resulting world-space tangent.
    u += (r.drift * v) / r.h
    du += (r.drift * dv) / r.h
    v *= r.side
    dv *= r.side
  }
  const size = sqrt(du * du + dv * dv)
  const a = du / size,
    b = -dv / size
  return { x: plan.mx + u + b * off, z: plan.z + v + a * off, a, b }
}
// Store streets in three unused GBA triples at the end of the same
// address survey as the central district. 0 means no settlement.
export function registerMill(p, data, store) {
  if (!p) return
  const q = store(245),
    n = store(246),
    s = store(247)
  data[q + 1] = p.half
  data[q + 2] = p.offset > 0 ? p.offset - 300 : 300 + p.offset + 255
  data[q + 3] = p.turn + 18
  for (let [r, k] of [
    [p.north, n],
    [p.south, s],
  ]) {
    data[k + 1] = r.h
    data[k + 2] = r.radius + (r.cut ? 128 : 0)
    data[k + 3] = r.drift + 32
  }
}
