import {
  add,
  sub,
  mul,
  unit,
  dist,
  side,
  dot,
  cross,
  lerp,
  angle,
  delta,
  cut,
  step,
  clamp,
  area,
  contains,
  corner,
} from './axis.js'
import { grade } from './grade.js'
const { sin, cos, ceil, max, min, abs, hypot, atan2, PI } = Math
// Polygons run clockwise on the plan. Inside is always to the right.
// The front of a local 3D model points out of the wall, at the street.
export function profile(ring) {
  let result = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i],
      b = ring[(i + 1) % ring.length]
    const v = unit(sub(b, a))
    result.push({
      a,
      b,
      v,
      i,
      w: dist(a, b),
      along: mul(v, -1),
      out: [v[1], -v[0]],
      yaw: atan2(v[1], -v[0]),
      mid: lerp(a, b, 0.5),
    })
  }
  return result
}
export function local(q, u, d = 0) {
  return step(q.mid, q.along, u, d)
}
export function centre(ring) {
  let x = 0,
    z = 0
  for (let p of ring) {
    x += p[0]
    z += p[1]
  }
  return [x / ring.length, z / ring.length]
}
export function scaledRing(ring, c, sx, sz = sx) {
  return ring.map(([x, z]) => [c[0] + (x - c[0]) * sx, c[1] + (z - c[1]) * sz])
}
export function rectangle(c, w, d, v = [1, 0]) {
  return [
    step(c, v, -w * 0.5, -d * 0.5),
    step(c, v, w * 0.5, -d * 0.5),
    step(c, v, w * 0.5, d * 0.5),
    step(c, v, -w * 0.5, d * 0.5),
  ]
}
// Retain a horizontal strip of masonry next to the two street walls.
// Facets for curved corners follow the circular arc about their common
// centre. Flats use a single bevel, which also takes a corner entrance.
export function chamfer(ring, bevel, pieces = 1, which = null) {
  if (!bevel) return ring
  const result = []
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i],
      a = ring.at(i - 1),
      b = ring[(i + 1) % ring.length]
    const da = unit(sub(p, a)),
      db = unit(sub(b, p))
    const gap = atan2(cross(da, db), dot(da, db))
    if (gap < 0.075 || (which && !which(i))) {
      result.push(p)
      continue
    }
    const w = min(bevel, min(dist(p, a), dist(p, b)) * 0.399)
    const left = add(p, da, -w),
      right = add(p, db, w)
    result.push(left)
    if (pieces > 1) {
      const r = w / Math.tan(0.5 * gap)
      const c = add(left, side(da), r)
      const start = angle(da) - 0.5 * PI
      for (let j = 1; j < pieces; j++) {
        const u = start + (gap * j) / pieces
        result.push([c[0] + cos(u) * r, c[1] + sin(u) * r])
      }
    }
    result.push(right)
  }
  return result
}
// An inward offset for the cornice, parapet and inset upper floors.
export function parallel(ring, width) {
  const out = []
  for (let i = 0; i < ring.length; i++) {
    const a = ring.at(i - 1),
      p = ring[i],
      b = ring[(i + 1) % ring.length]
    const da = unit(sub(p, a)),
      db = unit(sub(b, p))
    const v = side(add(da, db))
    out.push(add(p, v, width / max(0.12, 1 + dot(da, db))))
  }
  return out
}
export function apart(a, b, gap = 0.0) {
  for (let ring of [a, b]) {
    let q = ring.at(-1)
    for (let p of ring) {
      const dx = p[0] - q[0],
        dz = p[1] - q[1]
      const off = -gap * hypot(dx, dz) + 0.000001
      let clear = true
      for (let r of ring === a ? b : a)
        if (dx * (r[1] - q[1]) - dz * (r[0] - q[0]) > off) {
          clear = false
          break
        }
      if (clear) return true
      q = p
    }
  }
  return false
}
export function rangeOf(ring) {
  let low = 1e9,
    high = -1e9
  const check = ([x, z]) => {
    const y = grade(x, z) + 0.235
    low = min(low, y)
    high = max(high, y)
  }
  let a = ring.at(-1)
  for (let b of ring) {
    check(b)
    check(lerp(a, b, 0.5))
    a = b
  }
  check(centre(ring))
  return [low, high]
}
export function setback(p, q, r) {
  const x = q[0] - p[0],
    z = q[1] - p[1]
  const v = r[0] - p[0],
    u = r[1] - p[1]
  const h = clamp((x * v + z * u) / max(0.00001, x * x + z * z))
  const a = v - h * x,
    b = u - h * z
  return a * a + b * b
}
export function interior(ring, q, margin = 0.0) {
  if (!contains(ring, q)) return false
  if (!margin) return true
  let a = ring.at(-1)
  for (let b of ring) {
    if (setback(a, b, q) < margin * margin) return false
    a = b
  }
  return true
}
export function inPlot(f, ring, margin = 0.17) {
  let a = ring.at(-1)
  for (let b of ring) {
    const n = ceil(dist(a, b) / 5.31)
    for (let i = 1; i <= n; i++)
      if (!interior(f.outline, i === n ? b : lerp(a, b, i / n), margin)) return false
    a = b
  }
  return true
}
export function stable(ring, minArea = 45) {
  if (area(ring) < minArea) return false
  let a = ring.at(-2),
    b = ring.at(-1)
  for (let c of ring) {
    if (corner(a, b, c) <= 0.001 || dist(a, b) < 0.232) return false
    a = b
    b = c
  }
  return true
}
function partition(link, w, begin, end, output, margin) {
  const a = link.point(begin, w),
    b = link.point(end, w)
  const dir = unit(sub(b, a))
  let left = 0,
    right = 0
  const n = ceil((end - begin) / 3.22)
  for (let k = 1; k < n; k++) {
    const p = link.point(begin + ((end - begin) * k) / n, w)
    const d = cross(dir, sub(p, a))
    left = min(left, d)
    right = max(right, d)
  }
  if (end - begin > 36.5 && right - left > 1.067) {
    const mid = (begin + end) * 0.5
    partition(link, w, begin, mid, output, margin)
    partition(link, w, mid, end, output, margin)
  } else {
    const dn = mul(side(dir), right + margin)
    output.push({ a: add(a, dn), b: add(b, dn), v: dir, link })
  }
}
// Lay a taut string inside each frontage. A skew junction changes the
// actual usable length on both streets. Keep each successive run parallel
// to its surveyed street, with intermediate joints on long curved roads.
export function frontages(f, margin) {
  const edges = []
  for (let link of f.sides) {
    const w = link.edge.w + link.edge.walk
    partition(
      link,
      w,
      0,
      link.edge.line.length,
      edges,
      typeof margin === 'function' ? margin(link) : margin,
    )
  }
  const points = []
  for (let i = 0; i < edges.length; i++) {
    const q = edges[i],
      p = edges.at(i - 1)
    const theta = atan2(cross(p.v, q.v), dot(p.v, q.v))
    let k
    if (abs(theta) > 0.251) k = cut(p.b, p.v, q.a, q.v)
    if (!k || dist(k, q.a) > 41 || dist(k, p.b) > 41) k = lerp(q.a, p.b, 0.5)
    points.push(k)
  }
  const rows = profile(points)
  for (let i = 0; i < rows.length; i++) {
    const link = edges[i].link
    const prev = rows.at(i - 1),
      q = rows[i],
      next = rows[(i + 1) % rows.length]
    q.before = prev
    q.after = next
    q.link = link
    q.turn = delta(angle(q.v) - angle(prev.v))
    q.street = link.edge.name
  }
  return rows
}
