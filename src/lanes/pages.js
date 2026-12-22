// Index local streets in the existing surface atlas. Most cells of
// the station are untouched. Occupied tiles add a directory of 4x4
// smaller rectangles. Each stores two short runs, so a fragment at a
// crossing usually needs at most one run from each connecting street.
import { areaIndex } from './cadastre.js'
import { stepX, stepZ, wrapDelta } from '../roads/frame.js'
import { scale, bendScale } from './axis.js'
const { min, max, round, floor, abs, ceil } = Math
export const divisions = 4,
  columns = divisions * divisions
export const reach = 11.84,
  nearScale = 256,
  paintStep = 256
const width = stepX / divisions,
  height = stepZ / divisions
const half = 0.5 * Math.hypot(width, height)
const word = (a, i, v) => {
  a[i] = v
  a[i + 1] = v >> 8
}
const signed = (a, i, v) => {
  if (abs(v) > 32767) throw Error('Street chart coordinate overflow')
  word(a, i, v + 32768)
}
function emboss(a, k, q, x, z, e) {
  const dx = round(x * scale),
    dz = round(z * scale)
  signed(a, k, dx)
  signed(a, k + 2, dz)
  // Store each chord as a delta under 32 metres. The spare two
  // bits on each axis retain the turn on the inside of tight bends.
  const xAxis = 8192 + round(q.dx * scale),
    zAxis = 8192 + round(q.dz * scale)
  if ((xAxis | zAxis) >>> 14) throw Error('Street vector overflow')
  // The paint coordinates wrap every 256 metres.
  word(a, k + 8, round(q.at * paintStep))
  const u = round(q.a * bendScale),
    v = round(q.b * bendScale)
  if (abs(u) > 511 || abs(v) > 511) throw Error('Street chart cusp')
  word(a, k + 4, xAxis | (((u + 512) >> 8) << 14))
  word(a, k + 6, zAxis | (((v + 512) >> 8) << 14))
  a[k + 10] = u
  a[k + 11] = v
  const first = q.at + q.length * 0.5 < e.length * 0.5
  const end = first ? e.a : e.b
  word(a, k + 12, e.id + (first ? 0 : 16384) + (end.lane ? 32768 : 0))
  const from = first ? q.at : max(-110, q.at - e.length)
  signed(a, k + 14, round(nearScale * min(110, from)))
}
export function expandAtlas(size, lanes, plan) {
  if (!lanes) return new Uint8Array(size * 4)
  // Pre-count just the references whose enlarged bounds touch the
  // tile, and reserve one copy per tile (including through the seam).
  const first = size
  let used = first
  const hw = stepX * 0.5,
    hh = stepZ * 0.5
  const near = (q) => reach + 0.25 * q.h * max(abs(q.a), abs(q.b))
  const inside = (q, x, z, pad) =>
    abs(x + q.dx * 0.5) < hw + pad + 0.5 * abs(q.dx) && abs(z + q.dz * 0.5) < hh + pad + 0.5 * abs(q.dz)
  for (const [key, list] of lanes.grid) {
    const x = ((key & 1023) - 511.5) * stepX,
      z = ((key >> 10) - 511.5) * stepZ
    let count = 0
    for (const q of list) if (inside(q, wrapDelta(q.x - x), q.z - z, near(q))) count++
    if (count) used += 1 + columns + 4 * count
  }
  const rows = ceil(areaIndex(plan, used) / 2048)
  if (rows > 4096) throw Error('Street survey exceeds texture budget')
  const book = new Uint8Array(4 * rows * 2048)
  lanes.sheets = { first, used }
  return book
}
export function localStreets(book, lanes) {
  if (!lanes) return
  const { first, used } = lanes.sheets
  let at = first
  const dir = Array.from({ length: columns }, () => [])
  const hw = stepX * 0.5,
    hh = stepZ * 0.5
  let covered = 0,
    capacity = 0,
    peak = 0,
    merged = 0,
    entries = 0,
    cost = 0,
    references = 0
  for (const [key, list] of lanes.grid) {
    const i = key & 1023,
      j = key >> 10
    const cx = (i - 511.5) * stepX,
      cz = (j - 511.5) * stepZ
    const block = at + 1 + columns
    let count = 0
    for (const q of list) {
      const x = wrapDelta(q.x - cx),
        z = q.z - cz
      const pad = reach + 0.25 * q.h * max(abs(q.a), abs(q.b))
      if (
        abs(x + q.dx * 0.5) >= hw + pad + 0.5 * abs(q.dx) ||
        abs(z + q.dz * 0.5) >= hh + pad + 0.5 * abs(q.dz)
      )
        continue
      const lo = max(0, floor((z + hh + min(0, q.dz) - pad) / height))
      const hi = min(divisions - 1, floor((z + hh + max(0, q.dz) + pad) / height))
      const left = max(0, floor((x + hw + min(0, q.dx) - pad) / width))
      const right = min(divisions - 1, floor((x + hw + max(0, q.dx) + pad) / width))
      const d2 = (pad + half) ** 2
      for (let a = lo; a <= hi; a++)
        for (let b = left; b <= right; b++) {
          const u = (b + 0.5) * width - hw - x,
            v = (a + 0.5) * height - hh - z
          const t = max(0, min(q.h, u * q.c + v * q.s))
          if ((u - t * q.c) ** 2 + (v - t * q.s) ** 2 > d2) continue
          const row = dir[a * divisions + b]
          if (row.length && row[row.length - 1] === count) row[row.length - 1]++
          else row.push(count, count + 1)
        }
      // The street coordinates are stored on a single station-wide
      // lattice. Use the closest lattice point to this tile centre
      // as the GPU origin, preserving the exact fraction in both.
      const anchor = round(cx * scale) / scale - cx
      emboss(book, (block + count * 4) * 4, q, x - anchor, z, lanes.edges[q.lane])
      count++
    }
    if (!count) continue
    if (count > 255) throw Error('Too many streets in tile')
    const ref = (1024 + i + j * 2048) * 4
    // Save the original arterial cursor for embankments, piers,
    // culverts and main-road paint. Zero remains empty.
    if (book[ref + 3] >= 128) throw Error('Street tile already occupied')
    book.copyWithin(at * 4, ref, ref + 4)
    book[ref] = at
    book[ref + 1] = at >> 8
    book[ref + 2] = at >> 16
    book[ref + 3] |= 128
    covered++
    capacity = max(capacity, count)
    references += count
    for (let k = 0; k < columns; k++) {
      const row = dir[k]
      if (!row.length) continue
      // When the mouth of a third street is in this 24m plot, merge
      // the closest spans. This can add a candidate but never drop one.
      while (row.length > 4) {
        let best = Infinity,
          where = 1
        for (let h = 1; h < row.length - 1; h += 2) {
          const gap = row[h + 1] - row[h]
          if (gap < best) {
            where = h
            best = gap
          }
        }
        row.splice(where, 2)
        merged++
      }
      const base = (at + 1 + k) * 4
      let n = 0
      for (let h = 0; h < row.length; h += 2) {
        book[base + h] = row[h]
        const length = row[h + 1] - row[h]
        book[base + h + 1] = length
        n += length
      }
      entries++
      cost += n
      peak = max(peak, n)
      row.length = 0
    }
    at = block + 4 * count
  }
  if (at !== used) throw Error('Incomplete street surface')
  Object.assign(lanes.sheets, { covered, capacity, peak, merged, entries, cost, references })
}
