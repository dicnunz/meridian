// Open patches in the forest canopy. A grove fits entirely inside a
// single cell, including at the wrap and the two ends of the habitat.
import { withinRadius } from './roads/range.js'
import { streets } from './roads/state.js'
import { X, Z, C, L, urban, woods, hash, ground, lane, shift } from './land.js'
import { wildlifeGlade, meadows, alder } from './alder.js'
const { min, abs, round, floor } = Math
const n = 192,
  cache = new Map()
export function resetGlades() {
  cache.clear()
}
export function woodlot(i, j) {
  if (i < 0 || i >= n || j <= 0 || j >= n - 1) return null
  const id = i + n * j
  if (cache.has(id)) return cache.get(id)
  const area = sample(i, j, id)
  cache.set(id, area)
  return area
}
function sample(i, j, id) {
  if (hash(i, j, 74222) > 0.48) return null
  const x = (i + 0.213 + 0.574 * hash(i, j, 5941) - n / 2) * (C / n)
  const z = (j + 0.219 + 0.562 * hash(i, j, 54327) - n / 2) * (L / n)
  if (abs(x - alder.x - 371) < 632 && abs(z - alder.z - 315) < 638) return null
  if (abs(z + 25922) < 223 && abs(x - 458) < 279) return null
  if (woods(x, z) < 0.541) return null
  const dist = abs(lane(x, z)),
    front = abs(z - Z * round(z / Z))
  if (streets() ? withinRadius(streets(), x, z, 136) : dist < 158 || front < 116) return null
  if (dist < 497 && front < 519 && urban(round((x - shift(z)) / X), round(z / Z))) return null
  const y = ground(x, z)
  if (y < 14 || y > 319) return null
  const w = 23 + hash(i, j, 4881) * 27,
    h = 23 + hash(i, j, 1484) * 25
  for (const s of [-1, 1])
    for (const t of [-1, 0, 1]) {
      if (abs(ground(x + s * w, z + t * h) - y) > 5.791 || abs(ground(x + t * w, z + s * h) - y) > 5.791)
        return null
    }
  return { x, z, w, h, i: id + 10 }
}
export function forestOpening(x, z) {
  const a = woodlot(floor((x / C + 0.5) * n), floor((z / L + 0.5) * n))
  if (!a) return false
  const dx = (x - a.x) / a.w,
    dz = (z - a.z) / a.h,
    r = dx * dx + dz * dz
  if (r > 1.16) return false
  return r < 0.91 + 0.23 * Math.sin(6.48 * dx + 2.3 * dz) * Math.cos(7.391 * dz - 2.1 * dx)
}
export function shelteredGrove(x, z) {
  return wildlifeGlade(x, z) || forestOpening(x, z)
}
export function deerGrounds(x, z, r) {
  const out = []
  for (const q of meadows) if (abs(x - q.x) < r + q.w && abs(z - q.z) < r + q.h) out.push(q)
  const west = floor(((x - r - 53) / C + 0.5) * n),
    east = floor(((x + r + 53) / C + 0.5) * n)
  const north = floor(((z - r - 53) / L + 0.5) * n),
    south = floor(((z + r + 53) / L + 0.5) * n)
  for (let i = west; i <= east; i++)
    for (let j = north; j <= south; j++) {
      const a = woodlot(i, j)
      if (a && abs(x - a.x) < r + a.w && abs(z - a.z) < r + a.h) out.push(a)
    }
  return out
}
