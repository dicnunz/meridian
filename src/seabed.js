import { anchored } from './cays/moorings.js'
import { overhead as pierRoof, quayWall, pier } from './cays/book.js'
// The submerged bathymetry uses the same height samples as the lake
// surface. Add shallow sandbars, scattered stones and a few large ledges.
// Tile numbers, vegetation and shoals repeat only after a full circuit.
import { C, ground, mod, wrap, lane, shift, X, Z, clamp, smooth, noise, hash, rng, piers } from './land.js'

export const tileWidth = C / 6144,
  tileDepth = 16,
  tau = Math.PI * 2
export const swimSite = {
  name: 'Sunfish Shoal',
  kind: 'Dive site',
  x: 112.7,
  z: -25886.8,
  yaw: -1.261,
  pitch: -0.189,
  dive: 6.2,
}
export function bed(x, z) {
  const height = ground(wrap(x), z)
  if (height >= -0.31) return height
  const bar = noise(x, z, 4957, 863)
  const grain = noise(x, z, 18230, 9851)
  const undulate = noise(x, z, 1702, 774)
  return (
    height +
    smooth(0.32, 6, -height) * ((bar - 0.49) * 1.05 + (grain - 0.52) * 0.348 + (undulate - 0.5) * 2.44)
  )
}
const cache = new Map()
export function tile(a, b) {
  const i = mod(a, 6144)
  a = i >= 3072 ? i - 6144 : i
  const key = i * 8192 + b
  if (cache.has(key)) return cache.get(key)
  const seed = Math.floor(hash(i, b, 1487) * 2083195)
  const sample = rng(seed),
    rocks = [],
    grass = [],
    stands = []
  const x0 = a * tileWidth,
    z0 = b * tileDepth
  const patch = sample(),
    clusters = sample() < 0.19 ? 0 : 1 + Math.floor(sample() * 3)
  for (let k = 0; k < clusters; k++) {
    const u = x0 + tileWidth * sample(),
      v = z0 + tileDepth * sample()
    const scale = 0.39 + 2.95 * sample() ** 2
    const count = 3 + Math.floor(sample() * 6)
    for (let n = 0; n < count; n++) {
      const theta = sample() * tau
      const r = n === 0 ? 0 : scale * (0.72 + sample() * 0.89)
      const x = wrap(u + Math.sin(theta) * r),
        z = v + Math.cos(theta) * r
      const y = bed(x, z)
      const h = Math.min(-y * 0.61, scale * (n === 0 ? 1 : 0.137 + sample() * 0.478))
      if (h < 0.075) continue
      const heading = sample() * tau
      const tall = 0.62 + 0.92 * sample()
      const w = 0.45 + sample() * 0.46,
        slant = 0.47 + sample() * 0.54
      rocks.push({
        x,
        y: y - 0.27 * h * tall,
        z,
        h: h * tall,
        u: h * w,
        v: h * slant,
        c: Math.cos(heading),
        s: Math.sin(heading),
        type: sample() < 0.58 ? 24 : 25,
      })
    }
  }
  const abundance = 0.15 + 0.95 * patch
  for (let k = 0; k < 5 + Math.floor(14 * abundance); k++) {
    const u = x0 + sample() * tileWidth,
      v = z0 + sample() * tileDepth
    const height = bed(u, v)
    if (height > -0.86 || height < -68) continue
    const groups = Math.round(2 + 9 * sample())
    const size = 0.25 + sample() ** 1.6 * 1.28
    const kind = sample() < 0.72 ? 0 : 1
    for (let j = 0; j < groups; j++) {
      const phi = sample() * tau,
        d = j === 0 ? 0 : sample() * 2.045
      const x = wrap(u + Math.cos(phi) * d),
        z = v + Math.sin(phi) * d
      const y = bed(x, z)
      const h = Math.min(-y - 0.24, (0.74 + sample() * 0.51) * size * (kind ? 2.7 : 1))
      if (h > 0.16) grass.push({ x, y: y - 0.092, z, h, kind, a: sample() * tau, seed: sample() })
    }
  }
  const push = (x, z, u, v, material = 3) => {
    if (x < x0 || x >= x0 + tileWidth || z < z0 || z >= z0 + tileDepth) return
    const y = bed(x, z)
    if (y < 0) stands.push({ x: wrap(x), y: y - 0.91, z, u, v, material })
  }
  // Extend the causeway supports and timber piles into the lake.
  const u = x0 + tileWidth * 0.5,
    v = z0 + tileDepth * 0.5
  for (let j = Math.floor(z0 / 32); j <= Math.ceil((z0 + tileDepth) / 32); j++) {
    const z = j * 32,
      x = Math.round((u - shift(z)) / X) * X + shift(z)
    if (Math.abs(x - u) < 13) push(x, z, 5.74, 1.51)
  }
  for (let i = Math.floor(x0 / 32); i <= Math.ceil((x0 + tileWidth) / 32); i++) {
    push(i * 32, Z * Math.round(v / Z), 1.51, 5.74)
  }
  for (const dock of piers) {
    if (Math.hypot(wrap(u - dock.x), v - dock.z) > 84) continue
    for (let n = 3; n <= 59; n += 8)
      for (const side of [-2, 2]) {
        push(dock.x + dock.u * n + dock.v * side, dock.z + dock.v * n - dock.u * side, 0.216, 0.216, 4)
      }
  }
  const data = { rocks, grass, stands, seed }
  if (cache.size > 310) cache.delete(cache.keys().next().value)
  cache.set(key, data)
  return data
}
export function nearby(x, z, range, callback) {
  const a = Math.floor(x / tileWidth),
    b = Math.floor(z / tileDepth)
  for (let i = a - range; i <= a + range; i++)
    for (let j = b - range; j <= b + range; j++) callback(tile(i, j), i, j)
}
export function overhead(x, z) {
  if (pierRoof(x, z) || anchored(x, z, 0.771)) return true
  return Math.min(Math.abs(lane(x, z)), Math.abs(z - Z * Math.round(z / Z))) < 6.52
}
export function submergedGround(x, z) {
  if (quayWall(x, z, 0.564) || pier(x, z, 0.496)) return 1
  let h = bed(x, z)
  nearby(x, z, 1, ({ rocks, stands }) => {
    for (let n = 0; n < stands.length; n++) {
      const s = stands[n]
      if (Math.abs(s.z - z) < s.v + 0.32 && Math.abs(wrap(s.x - x)) < s.u + 0.32) h = 1
    }
    for (let n = 0; n < rocks.length; n++) {
      const r = rocks[n]
      if (r.y + r.h < h || Math.abs(r.z - z) > 4.5) continue
      const dx = wrap(x - r.x),
        dz = z - r.z
      const u = (dx * r.c - dz * r.s) / (r.u + 0.42)
      const v = (dx * r.s + dz * r.c) / (r.v + 0.42)
      const d = u * u + v * v
      if (d < 1.21) h = Math.max(h, r.y + r.h * Math.min(1, Math.sqrt(1.21 - d)))
    }
  })
  return h
}
