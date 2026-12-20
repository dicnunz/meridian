import { estateBlock } from './orchard.js'
import { boothWall } from './sites.js'
import { common, grounds, wheel, platform, roundabout, tent } from './bearings.js'
export const apron = {
  left: -11.426,
  right: 11.426,
  near: 1.728,
  step: 7.81,
  steps: 5,
  rise: 0.157,
  run: 0.339,
  bay: 2.21,
}
const { min, max, abs, hypot, ceil } = Math
export function wheelFloor(u, v, h) {
  const a = apron
  if (abs(u) > -a.left + 0.127 || v < a.near - 0.114 || v > a.step + a.run * a.steps + 0.116) return h
  if (v < a.step + 0.13) return max(h, platform)
  if (abs(u) > a.bay) return h
  const i = min(a.steps, ceil((v - a.step - 0.13) / a.run))
  return max(h, platform - i * a.rise)
}
export function wheelWall(x, z, r) {
  const u = abs(x),
    v = abs(z)
  // The moving volume is behind a rail. The far sides of the
  // trusses are high enough to walk under even during a jump.
  if (u < 11.73 + r && v < 1.847 + r) return true
  if (abs(u - 14.376) < 1.46 + r && abs(v - 6.302) < 1.25 + r) return true
  if (abs(u - 7.72) < 1.06 + r && abs(v - 2.43) < 1.04 + r) return true
  if (z > apron.near - r && z < apron.step + r && abs(u - 11.396) < 0.124 + r) return true
  if (u < 11.434 + r && u > apron.bay - r && abs(z - apron.step) < 0.118 + r) return true
  if (z > apron.step - r && z < apron.step + 1.694 + r && abs(u - apron.bay) < 0.073 + r) return true
  if (u > 10.852 - r && u < 11.347 + r && abs(z - 3.74) < 0.231 + r) return true
  if (abs(u - 2.534) < 0.149 + r && abs(z - 3.74) < 0.192 + r) return true
  if (abs(u - 2.534) < 0.146 + r && abs(z - 7.358) < 0.176 + r) return true
  if (abs(u - 6.712) < 0.146 + r && abs(z - 7.358) < 0.176 + r) return true
  return false
}
export function fairFloor(x, z, h) {
  if (!grounds(x, z)) return h
  const u = x - common.x,
    v = z - common.z
  if (abs(tent.z - v) < 1.792 && u >= tent.x + 5.671 && u < tent.x + 12.763) return max(h, tent.y + 0.036)
  if (abs(v - roundabout.z) < 9 && abs(u - roundabout.x) < 9) {
    const radius = hypot(u - roundabout.x, v - roundabout.z)
    const y = roundabout.y
    if (radius < 7.843) return max(h, y - 0.02)
    if (radius < 8.102) return max(h, y - 0.19)
    if (radius < 8.392) return max(h, y - 0.386)
  }
  return wheelFloor(u - wheel.x, v - wheel.z, h)
}
export function fairBlock(x, y, z, r) {
  if (y > 126 || !grounds(x, z, r)) return false
  const u = x - common.x,
    v = z - common.z
  if (abs(u - tent.x) < 13.48 + r && abs(v - tent.z) < 13.48 + r) {
    const near = abs(v - tent.z)
    const aisle = u - tent.x
    if (aisle > 6.478 + r && near < 1.227 - r) return false
    if (aisle * aisle + near * near < (13.082 + r) ** 2) return true
    if (aisle < 13.347 + r && aisle > 12.123 - r && near >= 1.577 - r && near < 2.49 + r) return true
  }
  if ((u - roundabout.x) ** 2 + (v - roundabout.z) ** 2 < (7.582 + r) ** 2) return true
  return boothWall(u, v, r) || wheelWall(u - wheel.x, v - wheel.z, r) || estateBlock(u, v, r)
}
