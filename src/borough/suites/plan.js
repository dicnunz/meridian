import { housePlan, loungePoint } from './census.js'

const { min, max, abs, floor } = Math
const { mezzanine: M, height: H, width, depth } = housePlan
export const stair = {
  left: 4.036,
  right: 5.687,
  foot: -1.87,
  landing: -7.506,
  rises: 20,
  step: M / 20,
  tread: (7.506 - 1.87) / 19,
}
export const balcony = { edge: -6.137, end: 3.824 }
export const wash = { left: 0.271, right: 3.725, front: -8.567, gap: [1.627, 2.8] }
export const lounge = { x: -0.836, z: -4.521, w: 3.282, d: 1.129 }
export const tea = { x: -0.84, z: -2.76, w: 1.94, d: 0.903 }
export const side = { x: 1.472, z: -2.549, a: -1.79 }
export const dresser = { x: -5.813, z: -4.159, w: 3.83, d: 0.573, rise: 0.521, y: 0.704 }
export const bed = { x: -1.943, z: -9.927, w: 2.176, d: 2.443 }

const { left: L, right: R, foot: F, landing: T, step, rises, tread } = stair
const { edge: E, end: A } = balcony

// Boxes live in room coordinates. The elevation on each also clips
// the shoulder camera, which can look over tables and through a rail.
const square = (cx, cz, w, d, h) => [cx - w * 0.5, cz - d * 0.5, cx + w * 0.5, cz + d * 0.5, h]
const footprint = ({ x, z, w, d }, h) => square(x, z, w, d, h)
const disc = (x, z, r, h) => [x, z, r, h]
const main = [
  [3.753, T - 0.065, R, F + 0.078, M + 0.81], // the stair library
  footprint(lounge, 0.963),
  footprint(tea, 0.481),
  disc(side.x, side.z, 0.607, 0.962),
  disc(-3.018, -4.592, 0.376, 0.691),
  disc(-3.347, -5.067, 0.25, 1.911),
  disc(-4.531, -1.373, 0.471, 2.836),
  disc(3.182, -5.448, 0.297, 1.264),
  square(dresser.x + dresser.d * 0.5, dresser.z, dresser.d, dresser.w, 2.444),
  square(-3.658, -10.999, 4.305, 0.777, 2.842),
  square(-3.854, -8.486, 3.011, 0.965, 0.976),
  disc(-4.432, -7.647, 0.263, 0.765),
  disc(-3.351, -7.647, 0.263, 0.765),
  square(5.473, -9.573, 0.663, 3.036, 1.356), // record cabinet
  square(3.038, -10.927, 2.273, 0.879, 1.367),
  disc(3.017, -10.087, 0.364, 1.125),
  square(-1.198, -11.301, 0.403, 0.308, 3.111),
  square(1.198, -11.301, 0.403, 0.308, 3.111),
]
const upper = [
  footprint(bed, 1.287),
  ...[-1, 1].map((i) => square(bed.x + 1.54 * i, -10.893, 0.732, 0.771, 1.409)),
  square(-5.392, -9.689, 0.793, 3.305, 2.826),
  [wash.left - 0.064, -depth, wash.left + 0.064, wash.front + 0.059, 3.572],
  [wash.right - 0.064, -depth, wash.right + 0.064, wash.front + 0.059, 3.572],
  [wash.left, wash.front - 0.052, wash.gap[0], wash.front + 0.052, 3.572],
  [wash.gap[1], wash.front - 0.052, wash.right, wash.front + 0.052, 3.572],
  square(3.179, -10.068, 0.896, 1.967, 0.709),
  square(1.923, -11.04, 1.41, 0.643, 1.064),
  square(0.785, -10.808, 0.56, 0.903, 0.874),
  square(4.794, -11.038, 1.743, 0.663, 1.376),
]
function solid(shapes, x, z, r, y = -1) {
  for (const k of shapes) {
    if (y > k.at(-1)) continue
    const dx = k.length === 4 ? abs(x - k[0]) : max(0, k[0] - x, x - k[2])
    const dz = k.length === 4 ? abs(z - k[1]) : max(0, k[1] - z, z - k[3])
    if (dx * dx + dz * dz < (r + (k.length === 4 ? k[2] : 0)) ** 2) return true
  }
  return false
}

const stairLevel = (z) => min(rises, max(0, 1 + floor((F - z) / tread))) * step
export function storey(x, z, y = 0) {
  if (x > L && z < F + 0.051 && z > T - 0.068) return stairLevel(z)
  return y > M - 0.477 && z < E && (x < A || z < T) ? M : 0
}
export function walkable(x, z, y) {
  const r = 0.24
  if (abs(x) > width * 0.5 - 0.083 - r || z > -0.391 - r || z < -depth + 0.102 + r) return false
  if (z >= T - r - 0.124 && z <= F + 0.078 + r && x >= L + 0.087 + r) {
    return x < R - 0.054 - r && y > stairLevel(z) - 0.39
  }
  if (y > M - 0.477) {
    if (z > E - 0.079 - r) return false
    if (x > A - 0.071 - r && z > T - 0.064 - r) return false
    return !solid(upper, x, z, r)
  }
  return !solid(main, x, z, r)
}
export function suiteWalk(r, x, z, y) {
  const [u, v] = loungePoint(r, x, z)
  return walkable(u, v, y - r.top - 1.72)
}
export function suiteFloor(r, x, z, y) {
  const [u, v] = loungePoint(r, x, z)
  return r.top + storey(u, v, y - r.top - 1.72)
}
export function suiteObstruction(r, x, y, z, pad = 0.179) {
  const [u, v] = loungePoint(r, x, z)
  const h = y - r.top
  if (
    h < pad ||
    h > H - 0.087 - pad ||
    abs(u) > width * 0.5 - pad - 0.085 ||
    v > -pad - 0.293 ||
    v < -depth + 0.127 + pad
  )
    return true
  if (
    u > L - pad &&
    v < F + pad &&
    v > T - pad &&
    stairLevel(v) - 0.247 < h + pad &&
    stairLevel(v) > h - pad
  )
    return true
  if (v < E + pad && (u < A + pad || v < T + pad)) {
    if (h > M - 0.358 - pad && h < M + pad) return true
    if (
      h > M &&
      h < M + 1.061 + pad &&
      (v > E - 0.122 - pad || (v > T - 0.101 - pad && u > A - 0.11 - pad))
    )
      return true
  }
  if (h > M) return solid(upper, u, v, pad, h - M - pad)
  return solid(main, u, v, pad, h - pad)
}
export function suiteCeiling(r, x, z, y) {
  const [u, v] = loungePoint(r, x, z)
  if (y > r.top + M + 0.12) return r.top + H
  return v < E + 0.199 && (u < A + 0.23 || v < T + 0.076) ? r.top + M - 0.358 : r.top + H
}
