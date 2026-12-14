import { angle, add, mul, delta, dist, bezier, count, area } from './axis.js'
const { abs, max, cos, PI, ceil } = Math
export function vector(link, s) {
  const edge = link.edge
  return link.s > 0 ? edge.line.frame(s).v : mul(edge.line.frame(edge.line.length - s).v, -1)
}
function section(link, d, sign) {
  const q = link.point(d, link.edge.w * sign)
  const bank = link.point(d, (link.edge.w + link.edge.walk) * sign)
  return { q, bank, v: vector(link, d) }
}
function bow(a, b, u, v, n, t) {
  const r = dist(a, b)
  // Cubic tangent lengths for a circular turn. Reduce the handle
  // when this junction is already part way around a sweeping road.
  const f = r / (3 * cos(0.25 * t) ** 2)
  return count(n, (j) => bezier(a, add(a, u, -f), add(b, v, -f), b, j))
}
// Travel around the asphalt boundary clockwise from one right-hand
// gutter to the next left one. The second edge lies under the shops.
export function fillet(joint) {
  const { a, b, gap } = joint
  const nearly = abs(PI - gap) < 0.254
  let da = nearly ? a.cut : joint.da,
    db = nearly ? b.cut : joint.db
  const start = section(a, da, 1),
    end = section(b, db, -1)
  const q = section(a, a.cut, 1),
    r = section(b, b.cut, -1)
  const phi = abs(delta(angle(mul(start.v, -1)) - angle(end.v)))
  const smooth = nearly ? max(2, ceil(dist(start.q, end.q) / 2.694)) : max(4, ceil(phi * 4.318))
  const kerb = bow(start.q, end.q, start.v, end.v, smooth, phi)
  const verge = bow(start.bank, end.bank, start.v, end.v, smooth, phi)
  const out = []
  function pair(a, b) {
    const prev = out.at(-1)
    if (prev && dist(prev.q, a) < 0.003 && dist(prev.bank, b) < 0.003) return
    out.push({ q: a, bank: b })
  }
  if (da < a.cut - 0.004) {
    let m = ceil((a.cut - da) / 3.461)
    for (let i = 0; i < m; i++) {
      const p = section(a, a.cut + ((da - a.cut) * i) / m, 1)
      pair(p.q, p.bank)
    }
  }
  for (let i = 0; i <= smooth; i++) pair(kerb[i], verge[i])
  if (db < b.cut - 0.004) {
    let m = ceil((b.cut - db) / 3.461)
    for (let i = 1; i <= m; i++) {
      const p = section(b, db + ((b.cut - db) * i) / m, -1)
      pair(p.q, p.bank)
    }
  }
  return out
}
export function armBoundary(link, step = 6) {
  const e = link.edge,
    start = link.cut
  let m = ceil(e.span / step)
  return count(m, (k) => section(link, start + k * e.span, 1))
}
export function intersections(map) {
  for (let n of map.nodes) {
    n.polygon = []
    for (let j of n.corners) {
      j.path = fillet(j)
      for (let item of j.path) n.polygon.push(item.q)
    }
  }
  for (let f of map.faces) {
    f.outline = []
    for (let link of f.sides) {
      let current = armBoundary(link)
      f.outline.push(...current.slice(0, -1).map((k) => k.bank))
      // Follow the inside of the same corner curve. The next link
      // leaves on the right, so this part is traversed in reverse.
      const pieces = link.back.left.path
      for (let i = pieces.length - 1; i > 0; i--) f.outline.push(pieces[i].bank)
    }
    f.space = area(f.outline)
  }
  return map
}
