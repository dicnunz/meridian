import { dressing, gate } from './bearings.js'
// Survey of the fairground. The front of every booth is local +Z.
// Keep this independent of geometry so simulation (walking, throwing,
// chatter and collision) remains available even at the coarsest tier.
const { PI, abs } = Math
export const pier = 5.732
export const gap = 6.827
export const row = 9.235
export const aisle = gate.x
export const stallWidth = 5.777,
  stallDepth = 4.164
export const counterZ = 2.064
export const lastZ = 27.069
export const stalls = []
const hex = [
  0x208264, 0xbc3666, 0x196479, 0xb92921, 0x097974, 0x244968, 0xb02521, 0x17456a, 0x8c1926, 0x932442,
  0xc1601e, 0x228577,
]
function booth(i, x, z, a) {
  const q = { ...dressing(x, 0, z, a, hex[i], i), flat: true }
  q.game = i === 4 || i === 5
  stalls[i] = q
}
for (let k = 0; k < 5; k++) {
  const z = k === 4 ? -8.886 : lastZ - gap * k
  booth([0, 4, 10, 9, 2][k], aisle - row, z, PI * 0.5)
  booth([7, 5, 1, 6, 3][k], aisle + row, z, -PI * 0.5)
}
booth(11, 4.57, -10.668, 0.12)
booth(8, 12.648, -11.642, 0.12)
export function toField(q, u, v) {
  return [q.x + u * q.c + v * q.s, q.z + v * q.c - u * q.s]
}
export function toBooth(q, x, z) {
  const a = x - q.x,
    b = z - q.z
  return [a * q.c - b * q.s, b * q.c + a * q.s]
}
export function boothWall(x, z, r = 0) {
  if (abs(abs(x - aisle) - pier) < 1.371 + r && abs(z - gate.z) < 1.323 + r) return true
  if (z > 30.46 + r || z < -14.36 - r || x > 16.144 + r || x < aisle - row - 2.241 - r) return false
  const w = stallWidth * 0.5 + r,
    d = stallDepth * 0.5 + r
  for (let q of stalls) {
    const u = x - q.x,
      v = z - q.z
    if (abs(q.c * u - q.s * v) < w && abs(q.c * v + q.s * u) < d) return true
  }
  return false
}
