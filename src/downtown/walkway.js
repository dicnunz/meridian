// The four high streets run over a sheared survey grid. The width to
// the asphalt stays true to the road normal, while the centres of the
// tree wells stay fixed on the original planting lines.
import { ground, shift, hash, smooth } from '../land.js'
import { court } from '../counties/flagstones.js'

const { abs, min, max, hypot, floor, ceil } = Math
const sides = [-1, 1]
const intervals = new WeakMap()
const edging = 0xbab2a5

export function promenades(town, width) {
  let tiles = intervals.get(town)
  if (tiles) return tiles
  tiles = new Map()
  const { x, z, i, j } = town
  for (let axis = 0; axis < 2; axis++)
    for (const side of sides) {
      const pitch = axis ? 56 : 64
      const trees = axis ? 12.96 : 16
      for (let k = -6; k <= 6; k++) {
        if (!k) continue
        const centre = k * pitch
        const half = pitch * 0.5 - 4.964
        const b = axis ? centre : side * 7.21
        const a = shift(z + b) + (axis ? side * 7.21 : centre)
        const key = floor(a / width) + 64 * floor(b / width)
        let bucket = tiles.get(key)
        if (!bucket) tiles.set(key, (bucket = []))
        const address = (i & 63) * 137 + j
        const seed = floor(65535 * hash(address, k * 7 + side, axis + 19861))
        bucket.push({ x, z, axis, side, centre, half, trees, seed })
      }
    }
  intervals.set(town, tiles)
  return tiles
}

function position(row, u, r) {
  const { axis, x, z, side, centre } = row
  const at = z + (axis ? centre + u : side * r)
  return [x + shift(at) + (axis ? side * r : centre + u), at]
}
export function streetSection(row, u) {
  const { axis, z, centre, half } = row
  const along = z + centre + u
  const n = axis ? hypot(1, shift(along + 0.5) - shift(along - 0.5)) : 1
  // Keep the far lip just shy of the joint at the private walk.
  // Match the taper of the outer parking bays on the last block.
  const taper = smooth(393, 410, abs(centre + u))
  const inside = 4.649 * n + 2.873 * taper
  const outside = 9.147 * n
  const gutter = axis ? 8.81 : 8.47
  const end = half - abs(u)
  const ramp = min(1, max(0.049, (end - 0.426) / 1.685))
  const points = []
  let low = Infinity
  function survey(r, h) {
    const [x, z] = position(row, u, r)
    const base = ground(x, z)
    low = min(low, base)
    const p = [x, base + h, z, u, r - gutter, r - inside, outside - r]
    points.push(p)
  }
  const lift = 0.022 + 0.077 * ramp
  survey(inside - 0.073, -0.137)
  survey(inside - 0.053, lift - 0.029)
  survey(inside, lift)
  survey(inside + 0.211, lift - 0.004)
  survey(inside + 0.258, 0.033 + 0.034 * ramp)
  survey(inside + 0.416 * (outside - inside), 0.037 + 0.017 * ramp)
  survey(inside + 0.722 * (outside - inside), 0.034 + 0.011 * ramp)
  survey(outside, 0.033)
  return { low, points }
}

export function highStreet(B, row) {
  const { axis, side, half, seed, trees } = row
  B.origin(0, 0, 0)
  const n = ceil(half / 1.719)
  const roll = axis ? side < 0 : side > 0
  const style = axis ? 6 : 5
  let previous
  for (let k = -n; k <= n; k++) {
    const part = streetSection(row, (k * half) / n)
    if (previous && previous.low > 3.1 && part.low > 3.1) {
      const a = roll ? previous.points : part.points
      const b = roll ? part.points : previous.points
      for (let l = 0; l < 7; l++) {
        if (l < 2) {
          B.quad(a[l], a[l + 1], b[l + 1], b[l], edging, 61, 0.211, half / n, l ? 0.91 : 0.69)
        } else {
          court(B, a[l], a[l + 1], b[l + 1], b[l], seed, trees, style)
        }
      }
    }
    previous = part
  }
}
