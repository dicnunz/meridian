// Walk limits use the tangent chart of a road. An address and both
// neighbours can stream independently while their kerbs stay continuous.
// Coordinate cuts lie within a single road knot, to 1/128 of its length.
import { station, along } from '../roads/chain.js'
import { projection, tileAt } from '../roads/tiles.js'
const { abs, min, max, floor, round } = Math
const Q = 128
// End opposite footways on a common transverse joint where the two
// outer slabs would otherwise miss one another by less than their
// length. Never bridge an opening reserved for a neighbouring driveway.
function closeReturns(line) {
  let pairs = 0
  const [a, b] = line.routes
  for (const key of ['from', 'to']) {
    const first = key === 'from',
      step = first ? -1 : 1
    const clear = (row, k) =>
      !row[k + step] || abs(row[k + step][first ? 'to' : 'from'] - row[k][key]) > 9.6
    let j = 0
    for (let i = 0; i < a.length; i++) {
      const r = a[i],
        p = r[key]
      while (j < b.length && b[j][key] < p - 1.6) j++
      if (j === b.length) break
      const s = b[j]
      if (abs(s[key] - p) >= 1.6 || !clear(a, i) || !clear(b, j)) continue
      r[key] = s[key] = first ? min(s[key], p) : max(s[key], p)
      pairs++
    }
  }
  return pairs
}
export function walkPlan(net) {
  const lines = [],
    segments = [],
    stats = { cuts: 0, joins: 0, returns: 0, metres: 0, cells: 0 }
  let start = null
  function submit(b) {
    if (!start) start = { from: b.t - b.w * 0.5 - 3.3, first: b.id, edge: b.edge, side: b.side }
    if (b.link) return
    if (b.edge !== start.edge || b.side !== start.side) throw Error('Invalid frontage connection')
    const e = net.edges[b.edge]
    const line = (lines[e.id] ??= { routes: [[], []], cover: new Uint16Array(e.n) })
    const r = { ...start, to: b.t + b.w * 0.5 + 3.3, lo: 0, hi: 0, last: b.id, id: segments.length }
    segments.push(r)
    line.routes[b.side > 0 ? 1 : 0].push(r)
    start = null
  }
  function finish() {
    if (start) throw Error('Unterminated frontage')
    for (const line of lines) if (line) stats.returns += closeReturns(line)
    let prev
    for (const r of segments) {
      const e = net.edges[r.edge]
      const cut = (s) => round((station(e, s) / e.f.h - e.left) * Q) / Q
      const a = (r.lo = cut(r.from)),
        h = (r.hi = cut(r.to))
      r.from = along(e, (e.left + a) * e.f.h)
      r.to = along(e, (e.left + h) * e.f.h)
      const line = lines[r.edge]
      const off = r.side > 0 ? 8 : 0
      for (let k = floor(a); k < h; k++) {
        let word = 255
        if (a > k && h < k + 1) throw Error('Unresolvable footway landing')
        if (a > k) word = round((a - k) * Q)
        else if (h < k + 1) word = 127 + round((h - k) * Q)
        const last = (line.cover[k] >> off) & 255
        if (last) {
          // A driveway can interrupt walking traffic without interrupting
          // the concrete. Join two returns in one knot across the apron.
          if (!prev || prev.edge !== r.edge || prev.side !== r.side || r.from - prev.to > 2)
            throw Error('Unresolved footway break')
          stats.metres += r.from - prev.to
          prev.to = r.from
          prev.hi = a
          stats.joins++
          word = 255
        }
        if (word !== 255) stats.cuts++
        if (!line.cover[k]) stats.cells++
        line.cover[k] |= word << off
      }
      stats.metres += r.to - r.from
      prev = r
    }
  }
  return { net, lines, segments, stats, submit, finish }
}
const mark = {}
export function walkway(plan, x, z, pad = 0) {
  if (!plan) return false
  const { net, lines } = plan
  const head = tileAt(net, x, z),
    base = head & 0xffffff,
    end = base + (head >>> 24)
  for (let i = base; i < end; i++) {
    const id = net.tiles.spans[i]
    const route = lines[id]
    if (!route) continue
    const e = net.edges[id]
    projection(e, x, z, mark)
    if (mark.distance > 7.89 + pad || mark.distance < 4.73 - pad) continue
    const j = mark.u / e.f.h - e.left,
      step = pad / e.f.h
    for (const r of route.routes[mark.side > 0 ? 1 : 0]) {
      if (j + step < r.lo) break
      if (j - step < r.hi) return true
    }
  }
  return false
}
