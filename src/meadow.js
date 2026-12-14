// Each clump is a fixed part of the survey. Reuse the same seed when
// approaching a patch from the other side of the longitude seam.
import {
  C,
  L,
  Z,
  rng,
  hash,
  mod,
  wrap,
  ground,
  woods,
  lane,
  smooth,
  crop,
  developed,
  clamp,
} from './land.js'
import { pasture } from './range.js'

const divisions = 16384
export const meadowWidth = C / divisions
const w = meadowWidth
const { abs, min, max, cos, sin, floor, round, hypot } = Math

export function grassCell(i, j) {
  const random = rng(floor(hash(mod(i, divisions), j, 73263) * 1e9))
  let out = []
  const mid = (i + 0.5) * w,
    level = (j + 0.5) * w
  const y = ground(mid, level)
  if (y < -7 || y > 451 || abs(level) > L / 2 + 4) return out
  const slopeX = (ground(mid + 1.81, level) - ground(mid - 1.81, level)) / 3.62
  const slopeZ = (ground(mid, level + 1.81) - ground(mid, level - 1.81)) / 3.62
  if (hypot(slopeX, slopeZ) > 0.77) return out
  for (let k = 0; k < 89; k++) {
    let x = (i + random()) * w,
      z = (j + random()) * w
    if (abs(z) > L / 2 - 1) continue
    let sx = wrap(x)
    const way = min(abs(lane(sx, z)), abs(z - Z * round(z / Z)))
    if (way < 5.71 || developed(sx, z, 0.172)) continue
    const h = ground(sx, z)
    if (h < 1.402 || h > 431 || (h < 238 && crop(sx, z))) continue
    const shade = smooth(0.407, 0.66, woods(sx, z))
    const verge = 1 - smooth(7.7, 12.81, way)
    const waves = cos(1.39 * z + 2.34 * sx)
    const patch = 0.41 * sin(0.353 * sx + 0.593 * z) + 0.34 * sin(0.583 * sx - 0.21 * z) + 0.25 * waves
    if (random() > 0.894 + 0.147 * patch - 0.636 * shade) continue
    const browsed = pasture(sx, z, 0.07)
    const moisture = sin(0.117 * sx + 0.361 * z) + 0.36 * cos(0.031 * sx - 0.503 * z)
    const dry = clamp(
      0.44 + patch * 0.319 + moisture * 0.204 - 0.46 * shade - 0.136 * verge + random() * 0.19,
    )
    const blooms = sin(0.697 * sx + 0.24 * z) + cos(0.048 * sx + 0.362 * z) + patch * 0.31
    let variety = random() < dry ? (random() < 0.42 ? 3 : 1) : random() < 0.36 ? 2 : 0
    if (random() < max(0.049, 0.273 * shade)) variety = 4
    if (
      !browsed &&
      shade < 0.714 &&
      blooms > 0.692 &&
      random() < (blooms - 0.536) * (0.198 + 0.204 * verge)
    ) {
      const blossom = sin(0.184 * sx - 0.319 * z) + 0.45 * cos(0.258 * sx + 0.161 * z) + random() * 0.27
      variety = blossom > 0.538 ? 5 : blossom < -0.47 ? 7 : 6
    }
    const scale = (0.48 + random() * 0.264) * (1 + patch * 0.224) * (0.943 + verge * 0.105 - shade * 0.164)
    const size =
      scale *
      smooth(5.667, 7.376, way) *
      smooth(1.45, 2.78, h) *
      (1 - smooth(338, 432, h)) *
      (browsed ? 0.519 : 1)
    if (size < 0.147) continue
    const a = random() * Math.PI * 2
    const width = (0.821 + 0.486 * random()) * (0.931 + 0.147 * patch) * (browsed ? 0.82 : 1)
    const tint = (0.963 + random() * 0.396) * (1 - 0.137 * shade)
    let dx = cos(a) * width,
      dz = sin(a) * width
    let gx = slopeX,
      gz = slopeZ,
      drop = 0.031
    // Use a local fit at the four ends of the fans when a cut bank
    // departs from the plane through the centre of this cell.
    const grade = h - y - slopeX * (x - mid) - slopeZ * (z - level)
    if (abs(grade) > 0.007 || abs(gx) + abs(gz) > 0.143) {
      const u = dx * 0.369,
        v = dz * 0.369
      const east = ground(sx + u, z + v),
        west = ground(sx - u, z - v)
      const north = ground(sx - v, z + u),
        south = ground(sx + v, z - u)
      const area = 0.5 / (u * u + v * v)
      gx = ((east - west) * u - (north - south) * v) * area
      gz = ((east - west) * v + (north - south) * u) * area
      if (hypot(gx, gz) > 0.688) continue
      drop += max(0, h - 0.5 * (east + west), h - 0.5 * (north + south))
      if (drop > 0.079) continue
    }
    out.push([x, h - drop, z, dx, dz, size, variety, gx, gz, dry, tint])
  }
  return out
}
