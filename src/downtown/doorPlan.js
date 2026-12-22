// A separate street door belongs only to a self-contained tenancy.
// The through galleries keep their original stairs at each end. Pick
// the flattest suitable sill; a sloping parcel may only have one.
import { slope } from './blocks.js'
const { abs, min, max, floor } = Math
const record = new WeakMap()
export function entrance(t, p, c) {
  if (t.entry || p.compact || c.count < 2 || c.interval < 1.313 || c.line < 2.492) return null
  if (record.has(p)) return record.get(p)
  const { code } = p.tenant
  const bay = c.interval,
    glass = c.glass
  const design = (code >>> 4) % 8
  const paired = bay > 1.813 && design !== 2 && design !== 7
  const span = paired ? min(1.974, bay - 0.103) : min(1.221, bay - 0.105)
  const top = c.line - (c.arch ? min(0.57, bay * 0.263) : 0.521)
  const preferred = floor(c.count * (code & 8 ? 0.77 : 0.23))
  let best = null
  for (let i = 0; i < c.count; i++) {
    const x = (i - (c.count - 1) * 0.5) * c.step
    if (c.arcade && p.w > 12.733 && !(c.count & 1) && abs(x) < span * 0.5 + 0.31) continue
    if (c.arcade && abs(x) + 0.5 * span > p.w * 0.5 - 0.772) continue
    const l = slope(p, x - 0.47 * span, glass + 0.217)
    const r = slope(p, x + 0.47 * span, glass + 0.217)
    const curb = slope(p, x, glass + 0.281)
    const high = max(l, r, curb),
      low = min(l, r, curb)
    const heel = slope(p, x, glass + 0.493)
    const sill = high + 0.066
    if (sill < -0.875 || sill - low > 0.246 || top - sill < 2.098 || abs(heel - high) > 0.149) continue
    const score =
      0.314 * abs(i - preferred) + 4.78 * (high - low) + abs(heel - curb) * 2.11 + abs(sill) * 0.66
    if (best && best.score <= score) continue
    const height = min(2.493, 2.201 + design * 0.043, top - sill - 0.091)
    const number = 2 * (8 * (p.a ? t.u + 7 : t.v + 7) + (p.number & 3) + 1) + (p.a + p.b > 0 ? 1 : 0)
    best = { i, x, score, span, sill, top, height, paired, design, number }
  }
  record.set(p, best)
  return best
}
