import { ground } from './land.js'

// Sample the real fine-grid triangle under a blade. Return its slope too,
// so each blade can have a separate foot within the same instance.
export function surfaceSampler(tx, tz) {
  const x = tx * 4,
    z = tz * 4
  const grid = []
  for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) grid.push(ground(x + a * 2, z + b * 2))
  return (a, b) => {
    const u = (a - x) * 0.5,
      v = (b - z) * 0.5
    const i = u >= 1 ? 1 : 0,
      j = v >= 1 ? 1 : 0
    const s = u - i,
      t = v - j
    const k = i + j * 3
    let west, north, h
    if (s + t < 1) {
      west = grid[k + 1] - grid[k]
      north = grid[k + 3] - grid[k]
      h = grid[k] + s * west + t * north
    } else {
      west = grid[k + 4] - grid[k + 3]
      north = grid[k + 4] - grid[k + 1]
      h = grid[k + 4] + (s - 1) * west + (t - 1) * north
    }
    return [h - 0.016, west * 0.5, north * 0.5]
  }
}
