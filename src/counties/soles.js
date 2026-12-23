// The contact query uses the same float vertices as the visible surface.
// Index the immutable order of the paving, never the draw range (which
// also changes when the player turns around). Small square bins avoid a
// triangle search over the whole street whenever a foot changes support.
import { C } from '../roads/frame.js'
const { abs, min, max, floor } = Math
const cell = (x) => floor(x / 5)
const address = (x, z) => x + 65536 * z
const blocks = new Map(),
  owners = new WeakMap()

export function lay(g) {
  const p = g.attributes.position.array
  if (owners.has(p)) return
  const plot = new Map()
  for (let i = 0; i < p.length; i += 12) {
    const a = cell(min(p[i], p[i + 3], p[i + 6], p[i + 9]) - 0.001)
    const b = cell(max(p[i], p[i + 3], p[i + 6], p[i + 9]) + 0.001)
    const c = cell(min(p[i + 2], p[i + 5], p[i + 8], p[i + 11]) - 0.001)
    const d = cell(max(p[i + 2], p[i + 5], p[i + 8], p[i + 11]) + 0.001)
    for (let x = a; x <= b; x++)
      for (let z = c; z <= d; z++) {
        const key = address(x, z)
        let row = plot.get(key)
        if (!row) plot.set(key, (row = { p, quads: [] }))
        row.quads.push(i)
      }
  }
  for (const [key, row] of plot) {
    let bucket = blocks.get(key)
    if (!bucket) blocks.set(key, (bucket = []))
    bucket.push(row)
  }
  owners.set(p, plot)
}
export function pull(g) {
  const p = g.attributes.position.array
  const plot = owners.get(p)
  if (!plot) return
  for (const [key, row] of plot) {
    const bucket = blocks.get(key)
    if (bucket.length === 1) blocks.delete(key)
    else bucket.splice(bucket.indexOf(row), 1)
  }
  owners.delete(p)
}
function level(x, z, y, bucket) {
  if (!bucket) return y
  for (let j = 0; j < bucket.length; j++) {
    const { p, quads } = bucket[j]
    for (let k = 0; k < quads.length; k++) {
      const a = quads[k],
        dx = x - p[a],
        dz = z - p[a + 2]
      for (let b = a + 3; b <= a + 6; b += 3) {
        const u = p[b] - p[a],
          v = p[b + 2] - p[a + 2]
        const s = p[b + 3] - p[a],
          t = p[b + 5] - p[a + 2]
        const det = u * t - v * s
        if (abs(det) < 0.0000001) continue
        const f = (dx * t - dz * s) / det
        if (f < -0.00008 || f > 1.00008) continue
        const h = (u * dz - v * dx) / det
        if (h < -0.00008 || f + h > 1.00008) continue
        y = max(y, p[a + 1] * (1 - f - h) + f * p[b + 1] + h * p[b + 4])
        break
      }
    }
  }
  return y
}
export function underShoe(x, z, base) {
  if (!blocks.size) return base
  const bucket = blocks.get(address(cell(x), cell(z)))
  if (bucket) return level(x, z, base, bucket)
  if (abs(x) < C * 0.5 - 712) return base
  x += x > 0 ? -C : C
  return level(x, z, base, blocks.get(address(cell(x), cell(z))))
}
