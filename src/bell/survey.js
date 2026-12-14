// The winter garden sits midway between the original four arterial
// junctions. Keep its frame independent of sample order and the DOM.
const C = 30000 * Math.PI,
  L = 100000
export const bell = {
  x: (-12.5 * C) / 64,
  z: (5.5 * L) / 64,
  grade: 43.25,
  top: 43.57,
  rail: -21.34,
  platform: -18.87,
  aisle: 15,
  edge: 27,
  half: 48,
  step: 6,
  gallery: 6.24,
  course: 13.2,
  rise: 12.8,
}
export const local = (x, z) => [x - bell.x, z - bell.z]
export const pin = (name, kind, x, z, yaw, pitch, ext = {}) => ({
  name,
  kind,
  x: bell.x + x,
  z: bell.z + z,
  yaw,
  pitch,
  ...ext,
})
export const exchange = pin('Bellwether', 'The Glass Quarter', 2.41, 26.35, -0.096, 0.119)
export function inBorough(x, z, pad = 0) {
  const u = x - bell.x,
    v = Math.abs(z - bell.z)
  if (v >= 798 + pad || u > 828 + pad) return false
  return u >= -848 - pad || (u >= -993 - pad && v < 583 + pad) || (u >= -1388 - pad && v < 453 + pad)
}
export function inGarden(x, z, pad = 0) {
  return Math.abs(x - bell.x) < 27 + pad && Math.abs(z - bell.z) < 48 + pad
}
export function inWinterGarden(eye, pad = 0) {
  return inGarden(eye.x, eye.z, pad) && eye.y > bell.top - 0.5 && eye.y < bell.top + 27
}
export const hallAir = [bell.x, bell.top, bell.z, 26.9, 47.81, 23.1, 0.628]
export const hallRoof = [bell.x, bell.top - 0.34, bell.z, 27, 25.8, 48]
const round = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t))
// Match the actual terrain samples used by shaders, collisions, foliage
// and the wide-view height hierarchy. Quantise once prior to compression.
export function fillRidge(ar) {
  const ox = 624,
    oz = 1200,
    n = 2048
  if (ar.length !== n * n * 4) return false
  const middle = 4 * (oz * n + ox)
  const goal = Math.round((bell.grade + 256) * 64)
  const west = middle - 25 * 4
  const quay = Math.round((3.625 + 256) * 64)
  if (
    ar[middle] * 256 + ar[middle + 1] === goal &&
    ar[middle + 2] === 0 &&
    ar[west] * 256 + ar[west + 1] === quay
  )
    return false
  // North, east and south retain their old approaches. A railway
  // terrace leads down from the central ridge to a low western quay.
  // The two ends flatten over 92 metres to ease the change of slope.
  const descend = (t) =>
    t < 0 ? 0 : t < 2 ? (t * t) / 4 : t <= 14 ? t - 1 : t < 16 ? 14 - (16 - t) ** 2 / 4 : 14
  for (let j = -16; j <= 16; j++)
    for (let i = -36; i <= 19; i++) {
      const key = 4 * ((oz + j) * n + ox + i)
      const original = ar[key] * 256 + ar[key + 1]
      const v = Math.abs(j)
      const fadeWest = round((-i - 31) / 5)
      const fadeEast = round((i - 11) / 7)
      const limit = 10 - 4 * round((-i - 15) / 10)
      const cross = round((v - limit) / (16 - limit))
      const weight = (1 - fadeWest) * (1 - fadeEast) * (1 - cross)
      if (weight <= 0) continue
      let datum = goal + ((quay - goal) * descend(-i - 8)) / 14
      if (i < -27) datum = quay - 64 * [0.0, 6.911, 11.863, 15.294, 17.716][Math.min(4, -i - 27)]
      const h = Math.round(original + (datum - original) * weight)
      ar[key] = h >> 8
      ar[key + 1] = h & 255
      const clear = Math.max((v - 13) / 3, (i - 13) / 4, (-i - 27) / 6)
      ar[key + 2] = Math.round(ar[key + 2] * round(clear))
    }
  return true
}

// A shallow bevel where the forecourt meets the asphalt. The rails
// share the same datum. Both walking feet and suspension query this.
export function gardenPaving(x, z, h) {
  const u = Math.abs(x - bell.x),
    v = Math.abs(z - bell.z)
  if (u >= 51 || v >= 72) return h
  return bell.top - (bell.top - h) * round(Math.max(u - 47, v - 68) * 0.25)
}
export const stair = {
  x: 12.43,
  halfWidth: 1.871,
  outer: 32,
  inner: 17,
  landing: 13.061,
  flight: 6.03,
  rise: bell.gallery / 36,
  run: 6.03 / 18,
}
export function climb(v) {
  const d = stair.outer - v
  if (d <= 0) return 0
  const upper = 15 - d
  if (upper <= 0) return bell.gallery
  return (
    bell.gallery * 0.5 * (1 + (Math.min(stair.flight, d) - Math.min(stair.flight, upper)) / stair.flight)
  )
}
export function gardenLevel(x, z, eye, ground) {
  let u = x - bell.x,
    v = Math.abs(z - bell.z)
  if (u < stair.x - stair.halfWidth - 0.041 || u > 26.81 || v > 42.05) return ground
  const above = eye - bell.top
  if ((u >= 14.94 || (v <= 17.015 && v >= stair.landing - 0.01)) && above > bell.gallery - 0.41)
    return bell.top + bell.gallery
  if (v >= 17 && v <= 32 && Math.abs(u - stair.x) <= stair.halfWidth + 0.041) {
    const h = climb(v)
    if (above > h - 0.09) return bell.top + h
  }
  return ground
}
export function underGlass(p, pad = 0) {
  if (!inWinterGarden(p, pad)) return false
  const x = Math.abs(p.x - bell.x)
  return (
    p.y <
    bell.top +
      (x <= 15
        ? bell.course + bell.rise * Math.sqrt(Math.max(0, 1 - (x * x) / 225))
        : 12.634 - 0.158 * (x - 15))
  )
}
