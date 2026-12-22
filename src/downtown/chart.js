// Shared 3D survey for glazing. The first 128 rows are a spatial
// directory. Each cell names up to three oriented boxes, then links to
// another bucket if the street corner or a setback has more neighbours.
// The pointers are integer texel numbers, never normalised coordinates.
import { recordWidth } from '../counties/outline.js'
const { abs, max, min, floor, ceil } = Math
export const page = 128,
  pitch = 13,
  depth = 224
const grid = page * page
export function streetChart() {
  const atlas = new Float32Array(4 * page * depth)
  function build(data, x, z) {
    atlas.fill(0)
    const n = data.length / recordWidth
    let next = grid + n * 3,
      spill = 0,
      links = 0
    // Keep a valid last cell on sparse or empty maps.
    if (next > page * depth) return null
    for (let k = 0; k < n; k++) {
      const a = k * recordWidth,
        id = grid + k * 3
      const cx = data[a] - x,
        cz = data[a + 2] - z
      const u = data[a + 4],
        v = data[a + 5],
        w = data[a + 6],
        d = data[a + 7]
      const rx = abs(u) * w + abs(v) * d + 0.129,
        rz = abs(u) * d + abs(v) * w + 0.129
      const left = max(0, 64 + floor((cx - rx) / pitch)),
        right = min(127, 64 + floor((cx + rx) / pitch))
      const lo = max(0, 64 + floor((cz - rz) / pitch)),
        hi = min(127, 64 + floor((cz + rz) / pitch))
      if (left > right || lo > hi) continue
      const room = (abs(u) + abs(v)) * pitch * 0.5 + 0.129
      const p = 4 * id
      atlas[p] = cx
      atlas[p + 1] = data[a + 1]
      atlas[p + 2] = cz
      atlas[p + 3] = data[a + 1] - data[a + 3]
      for (let l = 4; l < 12; l++) atlas[p + l] = data[a + l]
      for (let j = lo; j <= hi; j++)
        for (let i = left; i <= right; i++) {
          const dx = (i - 63.5) * pitch - cx,
            dz = (j - 63.5) * pitch - cz
          if (abs(dx * u - dz * v) > w + room || abs(dx * v + dz * u) > d + room) continue
          let q = 4 * (i + j * page),
            count = 0
          while (atlas[q + 2]) {
            if (!atlas[q + 3]) {
              if (next >= page * depth) return null
              atlas[q + 3] = next++
            }
            q = 4 * atlas[q + 3]
            count++
          }
          atlas[q + (!atlas[q] ? 0 : !atlas[q + 1] ? 1 : 2)] = id
          spill = max(spill, count)
          links++
        }
    }
    return { n, next, spill, links, rows: ceil(next / page) }
  }
  return { build, atlas }
}
