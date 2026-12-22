// Stream a linked road once per patch. Relative X translation is
// constant along each edge, even when the map seam crosses the patch.
import { cell, cellX, cellZ, uAt, wrapDelta } from './frame.js'
import { along, atStation, metre } from './chain.js'
import { distance } from './tiles.js'
const { floor, ceil, min, max } = Math
export function roadsInBox(net, x0, z0, x1, z1, fn) {
  if (!net) return
  const {
    tiles: { heads, spans },
    edges,
  } = net
  const west = cellX(x0),
    east = cellX(x1),
    north = max(-512, cellZ(z0)),
    south = min(511, cellZ(z1))
  const seen = []
  const x = (x0 + x1) * 0.5
  for (let j = north; j <= south; j++)
    for (let i = west; i <= east; i++) {
      const item = heads[cell(i, j)]
      if (!item) continue
      const first = item & 0xffffff,
        n = item >>> 24
      for (let m = 0; m < n; m++) {
        const id = spans[first + m]
        if (seen.includes(id)) continue
        seen.push(id)
        const e = edges[id],
          f = e.f
        const offset = x - e.ox - wrapDelta(x - e.ox)
        // The chart abscissa is monotone. Thus no work outside this
        // interval can contribute to an object in this tile.
        const lower = uAt(f, x0 - offset, f.uz >= 0 ? z0 : z1)
        const upper = uAt(f, x1 - offset, f.uz >= 0 ? z1 : z0)
        if (upper < e.lo || lower > e.hi) continue
        fn(e, offset, max(e.lo, lower), min(e.hi, upper))
      }
    }
}
export function stations(net, x, z, w, h, pitch, fn) {
  const point = {}
  roadsInBox(net, x, z, x + w, z + h, (edge, offset, a, b) => {
    const start = max(0, ceil((along(edge, a) - 0.003) / pitch)),
      end = floor((along(edge, b) + 0.003) / pitch)
    for (let index = start; index <= end; index++) {
      const d = index * pitch
      if (d >= edge.length) break
      const pos = metreAt(edge, d, offset, point)
      if (pos.x >= x && pos.x < x + w && pos.z >= z && pos.z < z + h) fn(edge, index, pos, offset)
    }
  })
}
export function metreAt(edge, d, offset, out = {}) {
  const q = metre(edge, d, 0, out)
  q.x += offset
  return q
}
// A broad clearance for animal habitats and overhead light. A very
// curved street may come close several times in the same query.
export function withinRadius(net, x, z, r) {
  if (!net) return false
  if (r <= 36) return distance(net, x, z, r) < r
  let near = false
  const query = {}
  roadsInBox(net, x - r, z - r, x + r, z + r, (e, offset, a, b) => {
    if (near) return
    const step = e.f.fine ? 2.2 : 7.4
    const count = ceil((b - a) / step)
    for (let i = 0; i <= count; i++) {
      const q = atStation(e, min(b, a + i * step), 0, query)
      const dx = q.x + offset - x,
        dz = q.z - z
      if (dx * dx + dz * dz < r * r) {
        near = true
        break
      }
    }
  })
  return near
}
