import { through } from './passes.js'
import { quarters, unpack, curve, signature } from './course.js'
const { abs } = Math
const rows = new WeakMap()
export function meadows(p) {
  let map = rows.get(p)
  if (map) return map
  map = []
  for (const side of [p.north, p.south]) {
    for (const q of quarters(p, side)) {
      const code = through.get(q.key)
      if (!code) continue
      const [a, b] = unpack(code)
      const s = signature(a, b)
      map[q.slot] = { ...q, code, a, b, s, width: 0.831 + 0.0126 * (s % 17) }
    }
  }
  rows.set(p, map)
  return map
}
export function zone(p, x, z) {
  const dz = z - p.z,
    v = abs(dz),
    band = dz < 0 ? p.north : p.south
  if (!band.h || v > band.h) return
  const u = x - p.mx - (band.drift * v) / band.h
  if (abs(u) > p.half) return
  const side = band.cut && u >= p.turn ? 1 : 0
  return meadows(p)[(dz < 0 ? 0 : 2) + side]
}
const sample = {}
export function across(q, x, z) {
  const v = (z - q.plan.z) * q.garden.side
  curve(q, q.a, q.b, v, sample)
  return (x - sample.x) * sample.scale
}
// 245..248 are the street and mill yard. Four packed paths can
// follow, using only GBA. Leave the red city mask alone.
export function enterGreen(plan, data, store) {
  const list = meadows(plan)
  for (let q of list)
    if (q) {
      const i = store(249 + q.slot)
      data[i + 1] = q.code >> 16
      data[i + 2] = (q.code >> 4) & 255
      data[i + 3] = ((q.code >> 8) & 240) + (q.code & 15)
    }
}
