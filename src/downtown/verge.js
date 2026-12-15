import { hash, ground, shift } from '../land.js'
import { pillar } from '../viaduct.js'

const pair = [-1, 1]
const { abs, min, max, floor } = Math
// The inner half of the sidewalk is reserved for prams and walkers.
// Put a reading garden or lunch table on the wider grass courts only.
// Keep the front and both exits clear, including any lift or stair bay.
export function verge(town, block, plot) {
  const { x, z, axis, id } = block
  if (!plot || pillar(x, z, 35)) return
  const retail = !!block.entry
  const r = plot.w * 0.5
  const m = hash(id, 236) * 1.426 + 5.826
  const style = floor(hash(id, 875) * 18)
  for (let s of pair) {
    const party = hash(id, s, 212) < (retail ? 0.462 : 0.184)
    const t = hash(id, s, 87) > 0.5 ? -1 : 1
    let parasol = false
    for (let g of [t, -t]) {
      const seed = floor(hash(id, s, g + 219) * 613787)
      if (seed % 100 < 16) continue
      let table = party && (t === g || !parasol)
      let q
      for (let pass = 0; pass < 2; pass++) {
        const f = table ? 1.752 : 0.621
        const radius = table ? 1.782 : 2.131
        const px = x + s * max(18.987, r + f + 4.931)
        const pz = z + g * (m + (table ? 0.512 : 2.221) + (seed % 31) * 0.0326)
        const y = ground(px, pz)
        let trouble = !(y > 3.47)
        let low = y,
          high = y
        for (let j of pair) {
          const rz = pz + j * radius
          if (abs(px - axis - shift(rz)) + f > 22.477) trouble = true
          for (let k of pair) {
            const v = ground(px + f * k, rz)
            low = min(low, v)
            high = max(high, v)
          }
        }
        if (!trouble && high - low < (table ? 0.163 : 0.4815)) {
          const loaded = table && hash(seed, 619) < 0.748
          q = {
            x: px,
            y: table ? y : (low + high) * 0.5,
            z: pz,
            a: 0,
            b: s,
            seed,
            style,
            kind: table ? 'tearoom' : 'border',
            loaded,
            one: loaded && seed % 6 === 0,
          }
          break
        }
        if (!table) break
        table = false
      }
      if (!q) continue
      if (q.kind === 'tearoom') parasol = true
      town.items.push(q)
      block.stock.push(q)
    }
  }
}
export function takeaway(q, s) {
  return !!(q.seed & (s > 0 ? 16 : 4))
}
export function guests(q) {
  if (!q.loaded) return []
  const group = []
  for (let s of pair) {
    if (q.one && s === -1) continue
    const x = q.x + q.a * 0.964 * s,
      z = q.z - q.b * 0.964 * s
    group.push({ x, y: q.y, z, angle: Math.atan2(-s * q.a, s * q.b), bench: q, takeaway: takeaway(q, s) })
  }
  return group
}
