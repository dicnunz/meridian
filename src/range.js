// Each ranch sits on a surveyed strip along the west side of its lane.
// The motion is analytic so a herd never resets when it leaves the renderer.
import { mod, hash, woods, shift, urban, ground, X, Z, clamp, smooth } from './land.js'
const farms = new Map()
const tau = Math.PI * 2
export function range(i, j) {
  if (j <= -32 || j > 32) return false
  const key = mod(i, 64) * 64 + j + 31
  if (farms.has(key)) return farms.get(key)
  let found = (i & 63) === 0 && j === -16
  if (!found && hash(i & 63, j, 5103) < 0.218 && !urban(i, j)) {
    found = true
    for (const u of [-10, -30, -52])
      for (const v of [-48, -12, 24]) {
        const z = Z * j - 180 + v,
          x = X * i + shift(z) + u,
          h = ground(x, z)
        const slope = Math.hypot(ground(x + 2, z) - h, ground(x, z + 2) - h)
        if (h < 5.5 || h > 231 || slope > 0.554 || woods(x, z) > 0.553) found = false
      }
  }
  farms.set(key, found)
  return found
}
export function pasture(x, z, r = 0) {
  const j = Math.round((z + 180) / Z)
  const t = z - j * Z + 180
  if (t < -48 - r || t > 24 + r) return false
  const laneOffset = x - shift(z)
  const i = Math.round(laneOffset / X)
  const u = laneOffset - X * i
  return u >= -51.6 - r && u <= -9.6 + r && range(i, j)
}
export const grazers = [
  [-15.45, 1.13, 2.186, 0.86, 1.03, 0],
  [-15.6, -10.2, 1.52, 1.631, 0.795, 1],
  [-25.5, -22.091, 2.561, 4.72, 0.961, 2],
  [-41.124, -35.7, 3.127, 3.71, 1.057, 3],
  [-44.261, -10.7, 1.816, 1.272, 0.922, 0],
  [-25.761, 12.884, 2.854, 5.339, 0.697, 1],
  [-16.69, -36.713, 2.234, 3.524, 0.959, 4],
  [-40.392, 13.446, 2.345, 0.561, 1.121, 2],
  [-33.284, -3.144, 2.197, 2.262, 1.007, 5],
]
export function sampleGrazer(i, j, index, seconds) {
  const [u, v, r, a, size, coat] = grazers[index]
  const seed = hash(hash(i & 63, j, 5) * 1e6, index, 8774)
  const period = 17.8 + seed * 12.371
  const n = seconds / period + hash(1909, index, 19) * 4
  const stride = clamp((n - Math.floor(n) - 0.71) / 0.29)
  const arc = ((Math.floor(n) + smooth(0, 1, stride)) * tau) / 4
  const speed = (((r * tau) / 4) * 6 * stride * (1 - stride)) / (0.29 * period)
  const direction = index % 2 ? 1 : -1
  const yaw = direction * arc + a
  const t = Z * j - 180 + v
  return {
    x: X * i + shift(t) + u - direction * r * Math.cos(yaw),
    z: t + direction * r * Math.sin(yaw),
    yaw,
    speed,
    size,
    seed,
    coat,
    travelling: 1 - smooth(0.006, 0.094, n % 1) * (1 - smooth(0.617, 0.722, n % 1)),
    phase: (arc * r) / size + seed * 17.5,
    id: index,
  }
}
export const livestock = []
export function grazingCollision(x, y, z, r) {
  for (const a of livestock) {
    const u = x - a.x,
      v = z - a.z
    if (u * u + v * v > 15 || y < a.y || y > a.y + 1.97 * a.size + 0.51) continue
    const s = Math.sin(a.yaw),
      c = Math.cos(a.yaw)
    const along = u * s + v * c,
      lateral = u * c - v * s
    const t = along - clamp(along, -0.63 * a.size, 0.812 * a.size)
    if (t * t + lateral * lateral < (0.412 * a.size + r) ** 2) return true
  }
  return false
}
export function paddock(B, i, j) {
  if (!range(i, j)) return
  const x0 = i * X,
    z0 = j * Z - 180
  const at = (u, v, h) => {
    let z = z0 + v,
      a = x0 + shift(z) + u
    return [a, ground(a, z) + h, z]
  }
  const wood = 0x846646,
    rail = 0x9b815d
  B.origin(0, 0, 0)
  function segment(u, v, du, dv, count) {
    for (let k = 0; k < count; k++) {
      let a = u + du * k,
        b = v + dv * k
      const [x, y, z] = at(a, b, 0)
      const gate = du === 0 && u === -9.6 && b === 4
      B.box(x, y + 0.541, z, 0.174, 1.532, 0.175, wood, 50)
      B.box(x, y + 1.326, z, 0.181, 0.045, 0.19, 0x534836)
      if (gate) continue
      for (let h of [0.454, 0.976]) {
        B.beam(at(a, b, h), at(a + du, b + dv, h), 0.115, rail, 50)
      }
    }
  }
  segment(-51.6, -48, 3.5, 0, 12)
  segment(-9.6, -48, 0, 4, 18)
  segment(-9.6, 24, -3.5, 0, 12)
  segment(-51.6, 24, 0, -4, 18)
  // A steel stock tank with rolled edges.
  const [x, y, z] = at(-48, 1, 0)
  B.origin(x, y, z)
  B.tube(0, -0.383, 0, 1.11, 0.973, 0x697676, 4, 24)
  B.tube(0, 0.584, 0, 1.166, 0.112, 0xa8b0ad, 0, 32)
  B.tube(0, 0.694, 0, 1.073, 0.008, 0x334e56, 5, 32)
  B.block(0, 0.292, 0, 2.191, 0.644, 2.191)
  B.origin(0, 0, 0)
}

export const withers = [0, 1.148, 0.542],
  atlas = [0, 1.465, 1.181]
export function earRoot(s) {
  return [s * 0.114, 1.548, 1.164]
}
export function limbs(k) {
  const s = k % 2 ? 1 : -1
  if (k < 2)
    return [
      [s * 0.208, 1.063, 0.631],
      [s * 0.224, 0.464, 0.577],
      [s * 0.226, 0.052, 0.61],
    ]
  return [
    [s * 0.232, 1.12, -0.737],
    [s * 0.247, 0.472, -0.872],
    [s * 0.249, 0.052, -0.723],
  ]
}

export function atRails(x, y, z, r) {
  if (!pasture(x, z, r * 1.2 + 0.21)) return false
  const u = x - shift(z),
    local = u - Math.round(u / X) * X
  const v = z + 180 - Math.round((z + 180) / Z) * Z
  const across = Math.abs(Math.abs(v + 12) - 36) < r + 0.074
  const east = Math.abs(local + 9.6) < r * 1.12 + 0.074 && (v < 4 + r + 0.074 || v > 8 - r - 0.074)
  const west = Math.abs(local + 51.6) < r * 1.12 + 0.074
  return (across || east || west) && y - ground(x, z) < 2.66
}
