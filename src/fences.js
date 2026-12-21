import {bySiding} from './works/approach.js'
import { setback } from './parkway/rightOfWay.js'
import { inBorough } from './bell/survey.js'
import { southApron } from './south.js'
import { driveDistance, ground, hash, homeZ, mod, shift, urban, X, Z } from './land.js'
import { entrance } from './parcels.js'
import { pasture } from './range.js'

// Roadside builders and collision queries use the same four-metre intervals.
// Keep pasture gates, lanes, driveways and the gaps by crossings open.
export function openInterval(a, j, k) {
  if(bySiding(a,j+2,3.2))return true
  if (setback(a, j + 2, 3.39, 10.38)) return true
  if (inBorough(a, j, 23)) return true
  if (j > 49830 && southApron(a, j + 2, 1.64)) return true
  if (entrance(a, j + 2, 2.36)) return true
  if (k === 1 && driveDistance(a, j) < 2.21) return true
  if (k === 1 && Math.abs(j - homeZ) < 19 && driveDistance(a + shift(j + 4) - shift(j), j + 4) < 2.21)
    return true
  return mod(j, 76) < 13 && Math.abs(j - homeZ) >= 26
}
export function stretch(i, a, j, k) {
  return k === 1 || (!pasture(a, j, 0.02) && hash(i, Math.floor(j / 180), 246) > 0.5)
}
export function roadsideBarrier(x, y, z, r) {
  const center = shift(z),
    i = Math.round((x - center) / X)
  const u = x - center - i * X,
    k = u < 0 ? -1 : 1
  if (Math.abs(Math.abs(u) - 9.6) > r + 0.53) return false
  const begin = Math.floor((z - r - 0.26) / 4) * 4,
    end = z + r + 0.26
  for (let j = begin; j < end; j += 4) {
    const at = i * X + shift(j) + k * 9.6
    const row = Math.round(j / Z),
      gap = Math.abs(j - row * Z)
    if (gap < 11) continue
    const h = ground(at, j)
    if (h <= 3) continue
    const street = gap < 380 && urban(i, row)
    if (!street && openInterval(at, j, k)) continue
    const post = (a, b, c, width, top) =>
      Math.hypot(x - a, z - c) < width + r && y > b - 0.21 && y < b + top + 0.96
    if (street) {
      if (j % 32 === 0 && post(at, h, j, 0.119, 6.55)) return true
      continue
    }
    if (k < 0 && j % 48 === 0 && post(at, h, j, 0.183, 9.76)) return true
    if (!stretch(i, at, j, k)) continue
    if (post(at, h, j, 0.107, 1.342)) return true
    const next = i * X + shift(j + 4) + k * 9.6,
      high = ground(next, j + 4)
    if (post(next, high, j + 4, 0.107, 1.342)) return true
    const dir = next - at
    const t = Math.min(1, Math.max(0, ((x - at) * dir + (z - j) * 4) / (dir * dir + 16)))
    const altitude = y - h - t * (high - h)
    if (altitude > 0.419 && altitude < 2.041 && Math.hypot(x - at - dir * t, z - j - 4 * t) < r + 0.067)
      return true
  }
  return false
}
