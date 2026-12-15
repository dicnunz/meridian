// The two frontages of the older avenue shops are streamed at different
// scales. Always measure the same pitch, floor, openings and roof.
import { X, Z, shift, ground, mod, hash, rng } from '../land.js'
const palettes = [
  [0xbe6f48, 0x344b51, 0xf3dbad],
  [0xe0d5be, 0x7d422f, 0xe6ba7e],
  [0x62757b, 0x264246, 0xf0d8b7],
  [0xe9e2cf, 0xb97136, 0x52605c],
  [0xae9b77, 0x63463e, 0xf3e7bc],
  [0xdbae78, 0x385953, 0xe8d5a6],
]
const { min, max, floor, PI, cos, sin } = Math
const cache = new WeakMap()
const lots = [-3, -2, -1, 1, 2, 3]
export function civicShop(i, j, side, k, short) {
  const port = mod(i, 64) === 49 && j === 19,
    sol = mod(i, 64) === 26 && j === 3
  const tag = floor(hash(i & 63, j * 11 + k, side * 704) * 1024)
  if (short) {
    if (!(tag % 5) || (port && side === -1)) return
  } else if (((port || sol) && side === -1 && k === 1) || (Math.abs(k) >= 2 && !(tag % 4))) return
  const key = short ? tag + 17 : tag
  const z = j * Z + (short ? k * 56 : side * 16.6)
  const x = i * X + shift(z) + (short ? side * 16.8 : k * 64)
  const rot = short ? -side * PI * 0.5 : side === -1 ? 0 : PI
  const random = rng(key)
  const w = short ? 11.43 : 16 + random() * 7.7,
    d = short ? 7.6 : 10.56
  const y = ground(x, z) + 0.18
  if (y < 4.3 || y > 265) return
  const h = 4.83 + 3.43 * floor(random() * 3.37)
  const [color, trim, sand] = palettes[floor(random() * palettes.length)]
  const a = cos(rot),
    b = sin(rot)
  let lo = 1e6,
    hi = -1e6
  for (let u of [-w * 0.5, w * 0.5])
    for (let v of [-d * 0.5, d * 0.5]) {
      const g = ground(x + u * a + v * b, z - u * b + v * a)
      hi = max(hi, g)
      lo = min(lo, g)
    }
  if (hi - lo > 3.15) return
  return { x, y, z, a, b, rot, w, h, d, key, color, trim, sand, short }
}
export function loadingBays(town, size) {
  let tab = cache.get(town)
  if (tab?.size === size) return tab.plans
  const { i, j } = town,
    plans = new Map()
  for (let k of lots)
    for (let side of [-1, 1])
      for (let narrow of [true, false]) {
        const shop = civicShop(i, j, side, k, narrow)
        if (!shop) continue
        const id = floor((shop.x - town.x) / size) + 64 * floor((shop.z - town.z) / size)
        let q = plans.get(id)
        if (!q) plans.set(id, (q = []))
        q.push(shop)
      }
  cache.set(town, { size, plans })
  return plans
}
