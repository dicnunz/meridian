import { wrapDelta, cell, cellX, cellZ } from '../roads/frame.js'
// Dimensions are local to a house. Positive v points from the front
// steps to the street. There are garden cuts, paths down the side
// wall and long drives beside deeper lots. Keep both wheel tracks
// inside this same strip in the road shader and the parking survey.
export const cutWidth = 1.681,
  sideWidth = 1.746
export const hardOffset = 2.326
export function gardenCut(b, code = b.drive, out = {}) {
  if (!code) return null
  const left = code & 1 ? -1 : 1
  const beside = (code & 7) >= 3
  const long = (code & 7) >= 5
  const threshold = b.kind === 'villa' && b.seed & 8 ? 2.239 : 0.573
  out.sign = left
  out.beside = beside
  out.long = long
  out.u = left * (b.w * 0.5 + (beside ? hardOffset : -2.212))
  out.half = beside ? sideWidth : cutWidth
  out.lo = beside ? (long ? -b.d * 0.5 - 0.671 : b.d * 0.5 - 2.923) : b.d * 0.5 + threshold
  out.hi = b.d * 0.5 + b.yard - (b.source === 'lane' ? 6.239 : 7.814)
  out.space = out.hi - out.lo
  return out
}
export function cutFinish(b) {
  return (b.drive >> 3) & 3
}
export function stripAt(d, x, z, pad = 0, gate = false, except = -1) {
  if (!d?.drives) return -1
  const { cells } = d
  const row = d.map.get(cell(cellX(x), cellZ(z)))
  if (row)
    for (let j = 0; j < row.length; j++) {
      const id = row[j],
        code = d.drives[id]
      if (!code || except === id) continue
      const k = id * 7
      const s = code & 1 ? -1 : 1,
        flank = (code & 7) >= 3
      const dx = wrapDelta(x - cells[k]),
        dz = z - cells[k + 1]
      const a = cells[k + 2],
        b = cells[k + 3]
      const u = (dx * a - dz * b) * s - cells[k + 4] - (flank ? hardOffset : -2.212)
      if (Math.abs(u) > pad + (flank ? sideWidth : cutWidth)) continue
      const h = cells[k + 5]
      const v = dx * b + dz * a
      if (v < (flank ? ((code & 7) >= 5 ? -h - 0.671 : h - 2.923) : h + (code & 32 ? 2.239 : 0.573)) - pad)
        continue
      const edge = id < d.count ? (gate ? 3.729 : 7.814) : gate ? 2.617 : 6.239
      if (v < h + cells[k + 6] - edge + pad) return id
    }
  return -1
}
