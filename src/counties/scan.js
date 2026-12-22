import { hamlet } from '../mill/plan.js'
import { region } from '../ribbon/survey.js'
import { streetside } from '../ribbon/stock.js'
import { subdivision, ribbonTile as width } from '../ribbon/town.js'
import { X, Z, urban } from '../land.js'
import { suburbs } from './form.js'
// The shell loader, near-field and collision charts keep their own
// radii. Keep the street grid indexed in settlement coordinates even
// where a trunk road crosses a ward edge or the station seam.
const { abs, min, max, floor, hypot, round, ceil } = Math
const step = width * 0.5
export function streetKey(p, alt) {
  if (alt > 397) return ''
  const i = round(p.x / X),
    j = round(p.z / Z)
  if (max(abs(p.x - X * i), abs(p.z - Z * j)) < 336 && !urban(i, j) && !hamlet(i, j) && !region(i, j))
    return ''
  return [round(p.x / step), round(p.z / step), alt < 168 ? 0 : alt < 277 ? 1 : 2].join()
}
export function search(k) {
  if (!k) return []
  const [fx, fz, high] = k.split(',').map(Number)
  const near = []
  const x = fx * step,
    z = fz * step
  const broad = high === 2 ? 183 : 288
  for (let i = ceil((x - 824 - broad) / X); i * X <= x + 824 + broad; i++) {
    for (let j = ceil((z - 836 - broad) / Z); j * Z <= z + 836 + broad; j++) {
      if (abs(j) > 31) continue
      const u = x - i * X,
        v = z - j * Z
      const village = hamlet(i, j)
      const town = !village && urban(i, j)
      const wayside = subdivision(i, j)
      const edge = wayside?.tiles
      const items = streetside(wayside)?.tiles
      if (!village && !town && !edge) continue
      const expanded = town && !!suburbs(i, j)
      const floorX = floor(max(-805, u - broad) / width),
        ceilX = floor(min(805, u + broad) / width)
      const floorZ = floor(max(-810, v - broad) / width),
        ceilZ = floor(min(810, v + broad) / width)
      for (let a = floorX; a <= ceilX; a++)
        for (let b = floorZ; b <= ceilZ; b++) {
          const dx = (a + 0.5) * width,
            dz = (b + 0.5) * width
          if (!edge?.has(a + 64 * b) && !items?.has(a + 64 * b)) {
            if (village) {
              if (
                abs(dx - village.offset) > village.half + step + 58 ||
                dz > village.south.h + step + 54 ||
                -dz > village.north.h + step + 54
              )
                continue
            } else if (!town || abs(dz) > 768 || (!expanded && (abs(dx) > 511 || abs(dz) > 408))) continue
          }
          const d = hypot(max(0, abs(dx - u) - step), max(0, abs(dz - v) - step))
          if (d > broad) continue
          for (let level = 0; level <= 1; level++) {
            if (level && (high || d > 122)) continue
            const id = ['trim', i, j, a, b, level].join()
            const priority = d + level * 38 - 2200
            near.push({ id, i, j, a, b, level, priority, landmark: 'shopfront' })
          }
        }
    }
  }
  return near
}
