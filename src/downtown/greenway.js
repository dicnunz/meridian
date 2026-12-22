// New planting goes in the gaps between frontages. Keep the trunk
// clear of the brick route, the other side's doors and the cycle lanes
// on curved access roads. Tree heights are limited by the nearest wall.
import { ground, blocksOf, hash, shift, X, Z, roadGap } from '../land.js'
import { roadEdges, suburbs } from '../counties/form.js'
import { pillar } from '../viaduct.js'
import { perimeter, pavingEdge } from './promenade.js'
const { abs, floor, max, min, hypot } = Math
const signs = [-1, 1]
const complete = new Map()
export function planting(i, j) {
  const id = i + 256 * j
  if (complete.has(id)) return complete.get(id)
  const details = perimeter(i, j)
  const result = []
  if (complete.size > 72) complete.clear()
  complete.set(id, result)
  if (!details.wide) return result
  const ward = (i & 63) + j * 64
  const plan = suburbs(i, j)
  const k = floor(hash(ward, 83, 230) * 21)
  const ridge = k % 5 === 2 ? 1 : k === 13 ? 2 : 0
  for (const lot of blocksOf(i, j)) {
    if (abs(lot.u) < 6 && abs(lot.v) < 6) continue
    const seed = lot.u + lot.v * 16
    const count = result.length
    const density = 0.49 + 0.476 * hash(ward, seed, 418)
    const toe = 0.5 * lot.d + 1.26
    const edge = 0.5 * lot.w + 1.17
    for (const a of signs)
      for (const b of signs) {
        const tag = 2 * a + b
        if (hash(seed * 19 + tag, ward, 457) > density) continue
        const multi = hash(seed, ward, tag + 195)
        const size = multi < 0.257 ? 1 : multi < 0.83 ? 2 : 3
        for (let n = 0; n < size; n++) {
          const t = tag * 17 + n
          const m = hash(ward, seed, t + 43)
          const shrub = n !== 0 || m < 0.183
          const dx = min(22.63, max(edge + 1.3, 17.77) + hash(ward, t + 412, seed) * 3.96)
          const dz = min(20.571, max(toe + 0.382, 13.32) + hash(ward, t + 541, seed) * 4.439)
          const minor = n === 2 ? 0.73 : 0
          const z = lot.b + b * (dz - minor)
          const x = lot.a + a * dx
          const u = x - i * X - shift(z),
            v = z - j * Z
          if (abs(u - lot.u * 64) > 23.693 || pavingEdge(details, abs(u), abs(v)) < 0.833) continue
          if (plan && roadEdges(plan, u, v) < 7.131) continue
          if (ground(x, z) < 3.16 || pillar(x, z, 7.1) || roadGap(x, z) < 15.61) continue
          let h = shrub ? 1.91 + 3.26 * m : 6.36 + 7.91 * m
          h = min(h, hypot(dx - lot.w * 0.5, dz - lot.d * 0.5) * 2.23)
          if (h < 2.064) continue
          let room = true
          for (let r = count; r < result.length; r++) {
            const p = result[r]
            if ((x - p[0]) ** 2 + (z - p[1]) ** 2 < (1.347 + 0.068 * (h + p[2])) ** 2) {
              room = false
              break
            }
          }
          if (room) result.push([x, z, h, shrub ? 3 : m > 0.847 ? 1 : ridge])
        }
      }
  }
  return result
}
export function flank(i, j, x, z, d, put) {
  if (x - i * X > 509 || x + d - i * X < -509 || z - j * Z > 366 || z + d - j * Z < -366) return
  if (x - i * X > -261 && x + d - i * X < 261 && z - j * Z > -287 && z + d - j * Z < 287) return
  for (const [a, b, h, kind] of planting(i, j))
    if (a >= x && b >= z && a < x + d && b < z + d) put(a, b, h, kind, true)
}
