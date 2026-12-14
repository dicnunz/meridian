import { contact } from '../batch.js'
import { bell, stair, climb } from './survey.js'

// Conservative planar grid. A single look-up handles an ordinary walk.
// Keep measurements in the workshop's coordinate system even at a large
// survey offset so a cylinder translation never changes clearances.
export function collider() {
  const grid = new Map()
  const bin = (x) => Math.floor(x * 0.25)
  const key = (u, v) => u + v * 1024
  function register(bounds) {
    for (const b of bounds) {
      const d = Math.hypot(b[3], b[5]) + 1.57
      const a = bin(b[0] - d),
        c = bin(b[0] + d),
        z = bin(b[2] - d),
        t = bin(b[2] + d)
      for (let u = a; u <= c; u++)
        for (let v = z; v <= t; v++) {
          const k = key(u, v)
          if (!grid.has(k)) grid.set(k, [])
          grid.get(k).push(b)
        }
    }
  }
  function test(x, y, z, r) {
    const cell = grid.get(key(bin(x), bin(z)))
    if (!cell) return false
    for (const b of cell) if (y > b[1] - b[4] && y - 1.56 < b[1] + b[4] && contact(b, x, z, r)) return true
    return false
  }
  return { register, test, grid }
}
export const precinct = collider()
export function galleryObstacle(x, y, z, r = 0.29) {
  const s = stair,
    v = Math.abs(z)
  // A walker can pass below the upper flight.
  if (Math.abs(x - s.x) < s.halfWidth + r && v >= s.inner - r && v <= s.outer + r) {
    const h = climb(v)
    if (y > h - 0.44 && y <= h + 0.073 && h > 1.05) return true
    if (y > h + 0.21 && y < h + 2.65 && Math.abs(Math.abs(x - s.x) - s.halfWidth) < r + 0.061) return true
  }
  return false
}
export function gardenBlocked(x, y, z, r) {
  const u = x - bell.x,
    v = z - bell.z
  if (Math.abs(u) > 58 + r || Math.abs(v) > 79 + r || y > bell.top + 33) return false
  const h = y - bell.top
  return galleryObstacle(u, h, v, r) || precinct.test(u, h, v, r)
}
export function relocate(bounds, repeat) {
  if (!repeat) return bounds
  const result = []
  for (let [x, y, z, t = 0] of repeat) {
    const a = Math.cos(t),
      b = Math.sin(t)
    for (const box of bounds) {
      const [u, v, w, d, h, l, c = 1, s = 0] = box
      const j = [x + u * a + w * b, y + v, z + w * a - u * b, d, h, l]
      if (box.length === 7) j.push(1)
      else if (t || box.length > 7) j.push(c * a - s * b, c * b + s * a)
      result.push(j)
    }
  }
  return result
}
