// Share a sampler with the cadastral survey. The left quadrant is
// still the district atlas. The next holds a sparse 1024 × 1024 grid
// of road lists. Each reference uses three texels in the bottom half;
// each longitudinal knot, shared by all overlapping cells, takes two.
// All calculations in a shader are relative to the local cell centre.
import { stepX, stepZ, wrapDelta, uAt, vAt } from './frame.js'
import { rule } from './priority.js'
import { hScale, gScale, bScale } from './grade.js'
const { round, floor, min, max, abs } = Math
// Two one-byte approach records per reference. The remaining strip
// fits both rural right-of-way and the clearance at the tightest merge.
import { landscape } from '../lanes/cadastre.js'
import { signStart, engrave } from '../ribbon/pages.js'
import { expandAtlas, localStreets } from '../lanes/pages.js'
import { survey } from '../ribbon/survey.js'
export { signStart }
export const refStart = 2048 * 1024,
  // Give a sharp bend a ±512 m range. A remote knot in its local
  // frame can be over 430 m from a cell that also sees the road.
  locScale = 128,
  dirScale = 6144,
  unitScale = 256
const bias = 32768
const bound = (value) => min(65535, max(0, round(value * unitScale) + bias))

export function roadBook(net, towns = null) {
  const { tiles, edges } = net
  const origin = refStart + 3 * tiles.spans.length
  const used = origin + 2 * net.values.length
  const plans = survey()?.net === net ? survey() : null
  const lanes = plans?.lanes
  const book = expandAtlas(2048 * 2048, lanes, plans)
  if (used > signStart || signStart * 4 + 2 * tiles.spans.length > 2048 * 2048 * 4)
    throw Error('Surface atlas overflow')
  if (towns)
    for (let row = 0; row < 1024; row++) {
      const base = row * 4096
      book.set(towns.subarray(base, base + 4096), base * 2)
    }
  const walk = plans?.walk
  if (walk) walk.layout = engrave(book, origin, walk, used)
  const cursor = (at, ptr, flags) => {
    book[at] = ptr
    book[at + 1] = ptr >> 8
    book[at + 2] = ptr >> 16
    book[at + 3] = flags
  }
  const pair = (at, a, b) => {
    book[at] = a
    book[at + 1] = a >> 8
    book[at + 2] = b
    book[at + 3] = b >> 8
  }
  for (const cell of tiles.cells) {
    const head = tiles.heads[cell],
      base = head & 0xffffff,
      n = head >>> 24
    const i = cell & 1023,
      j = cell >> 10
    const cx = (i - 511.5) * stepX,
      z = (j - 511.5) * stepZ
    cursor(4 * (i + 1024 + j * 2048), refStart + 3 * base, n)
    for (let k = base; k < base + n; k++) {
      const e = edges[tiles.spans[k]],
        { f, lo, hi, left } = e
      const x = e.ox + wrapDelta(cx - e.ox)
      const u = uAt(f, x, z),
        v = vAt(f, x, z)
      const a = floor(u / f.h)
      const p = (refStart + 3 * k) * 4
      const flags =
        e.basis +
        (f.fine ? 4 : 0) +
        (e.a.arms.length > 2 ? 8 : 0) +
        (e.b.arms.length > 2 ? 16 : 0) +
        (e.a.arms.length === 1 ? 32 : 0) +
        (e.b.arms.length === 1 ? 64 : 0) +
        (walk?.lines[e.id] ? 128 : 0)
      if (flags & 8) book[signStart * 4 + 2 * k] = rule(e.a, e)?.code ?? 0
      if (flags & 16) book[signStart * 4 + 2 * k + 1] = rule(e.b, e)?.code ?? 0
      cursor(p, origin + 2 * (e.first + a - left), flags)
      pair(p + 4, bound(lo - u), bound(hi - u))
      pair(p + 8, round((u / f.h - a) * 65535), round(v * locScale * (f.fine ? 0.5 : 1)))
    }
  }
  for (let e of edges) {
    const { n, values: v, slopes: s, f, height: y, bank: b, climb: g } = e
    let at = 4 * (origin + 2 * e.first)
    for (let i = 0; i < n; i++, at += 8) {
      const h = round((y[i] - 3) * hScale)
      const bearing = round((s[i] * dirScale) / f.h)
      if (h < 0 || h > 65535 || abs(bearing) >= bias) throw Error('Surface profile outside range ' + e.id)
      pair(at, round(v[i] * locScale * (f.fine ? 0.5 : 1)), bearing + bias)
      pair(at + 4, h, round(g[i] * gScale) + 128 + 256 * (round(b[i] * bScale) + 128))
    }
  }
  localStreets(book, lanes)
  landscape(book, plans)
  return book
}
