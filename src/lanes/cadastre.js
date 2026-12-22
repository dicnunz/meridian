// Private plots have oblique foundations and distinct garden depths.
// Give each developed tile a four-by-four directory. One bit names
// one of the at-most 32 local plots. All positions are relative to
// the same centre used to resolve the neighbouring road surface.
import { stepX, stepZ, wrapDelta } from '../roads/frame.js'
import { stride } from '../ribbon/parcel.js'
const { abs, round, min, max, floor } = Math
const split = 4
export const plotHeader = 1 + split * split,
  plotStride = 3
export function areaIndex(plan, start) {
  if (!plan?.drives) return start
  let at = start
  for (const list of plan.map.values()) {
    if (list.length > 32) throw Error('Residential cell index overflow')
    at += plotHeader + plotStride * list.length
  }
  plan.groundMap = { start, end: at }
  return at
}
function position(book, k, v) {
  const x = round(v * 256)
  if (abs(x) > 32767) throw Error('Foundation out of range')
  book[k] = x
  book[k + 1] = (x + 32768) >> 8
}
function direction(book, k, v, s) {
  const rot = round(v * 4095) + 4096 + ((s & 7) << 13)
  book[k] = rot
  book[k + 1] = rot >> 8
}
export function landscape(book, plan) {
  if (!plan?.groundMap) return
  const { start, end } = plan.groundMap
  const { cells, map, data, drives } = plan
  let at = start
  const hw = stepX * 0.5,
    hh = stepZ * 0.5
  const w = stepX / split,
    h = stepZ / split
  const row = new Uint32Array(split * split)
  let records = 0,
    total = 0
  for (const [id, list] of map) {
    const ix = id & 1023,
      iz = id >> 10,
      x = (ix - 511.5) * stepX,
      z = (iz - 511.5) * stepZ
    const ref = 4 * (1024 + ix + iz * 2048)
    // More than one system can own a tile. Forward to the previous
    // street cursor, whether it points to through roads or side streets.
    if (book[ref + 3] & 64) throw Error('Multiple cadastral sheets')
    const root = at * 4
    book.copyWithin(root, ref, ref + 4)
    book[ref] = at
    book[ref + 1] = at >> 8
    book[ref + 2] = at >> 16
    book[ref + 3] |= 64
    at += plotHeader
    row.fill(0)
    for (let j = 0; j < list.length; j++) {
      const n = list[j],
        k = n * 7,
        index = n * stride
      const a = cells[k + 2],
        b = cells[k + 3]
      const x0 = wrapDelta(cells[k] - x),
        z0 = cells[k + 1] - z
      const drive = drives[n],
        flags = drive + (n >= plan.count ? 64 : 0) + (data[index + 1] >= 96 ? 128 : 0)
      const tag = data[index + 8] ^ data[index + 2] ^ ((data[index] << 3) | (data[index] >> 5))
      const i = 4 * at
      position(book, i, x0)
      position(book, i + 2, z0)
      direction(book, i + 4, a, tag)
      direction(book, i + 6, b, tag >> 3)
      book[i + 8] = data[index + 4]
      book[i + 9] = data[index + 5]
      book[i + 10] = data[index + 6]
      book[i + 11] = flags
      at += plotStride
      records++
      const side = (drive & 7) >= 3 ? (drive & 1 ? -1 : 1) : 0
      // Add a small blending margin to the wider side of the house.
      const u = cells[k + 4] + (side ? 5.18 : 4.02),
        v = cells[k + 5] + 8.746
      const diff = cells[k + 6] - 2.18 - 8.746
      const dx = abs(a) * u + abs(b) * v,
        dz = abs(a) * v + abs(b) * u
      const lo = max(0, floor((x0 + hw - dx + min(0, b * diff)) / w))
      const hi = min(split - 1, floor((x0 + hw + dx + max(0, b * diff)) / w))
      const north = max(0, floor((z0 + hh - dz + min(0, a * diff)) / h))
      const south = min(split - 1, floor((z0 + hh + dz + max(0, a * diff)) / h))
      for (let k = north; k <= south; k++)
        for (let i = lo; i <= hi; i++) {
          row[k * split + i] |= 1 << j
          total++
        }
    }
    for (let i = 0; i < row.length; i++) {
      const k = root + 4 + 4 * i
      book[k] = row[i]
      book[k + 1] = row[i] >> 8
      book[k + 2] = row[i] >> 16
      book[k + 3] = row[i] >>> 24
    }
  }
  if (at !== end) throw Error('Building register changed while printing')
  Object.assign(plan.groundMap, { records, total })
}
