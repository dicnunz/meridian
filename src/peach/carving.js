import { tau } from './bearings.js'
const { sin, cos, max, min, PI, hypot } = Math
// Swept elliptical sections for the carved horses, fruit, leather
// rolls and mouldings. A key is centre, depth, breadth, section tilt
// about Z, and optional lateral position. Tangents are shared across
// rings, including at the neck and above the bent fetlock.
function keys(stations, n) {
  if (n < 2) return stations
  const out = []
  for (let i = 1; i < stations.length; i++) {
    const p = stations[i - 1],
      q = stations[i],
      a = stations[i - 2] || p,
      b = stations[i + 1] || q
    for (let j = 0; j < n; j++) {
      const s = j / n,
        t = s * s,
        r = t * s
      const y = Array.from({ length: 6 }, (_, k) => {
        const u = p[k] || 0,
          v = q[k] || 0
        const h = 0.5 * ((q[k] || 0) - (a[k] || 0)),
          g = 0.5 * ((b[k] || 0) - (p[k] || 0))
        const w = (2 * r - 3 * t + 1) * u + (-2 * r + 3 * t) * v + (r - 2 * t + s) * h + (r - t) * g
        return k === 2 || k === 3 ? max(0.0001, w) : w
      })
      out.push(y)
    }
  }
  out.push(stations[stations.length - 1])
  return out
}
function slit([x, y, r, w, a = 0, z = 0], j, n) {
  const u = (tau * j) / n,
    c = cos(u)
  return [x - r * sin(a) * c, y + r * cos(a) * c, z + w * sin(u)]
}
function normal(a, b, c, d) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2]
  const h = d[0] - c[0],
    v = d[1] - c[1],
    w = d[2] - c[2]
  return [y * w - z * v, z * h - x * w, x * v - y * h]
}
export function chisel(F, stations, col, m, n = 10, sub = 2) {
  const plan = keys(stations, sub)
  const rings = plan.map((p) => Array.from({ length: n }, (_, j) => slit(p, j, n)))
  const l = rings.length
  const normals = rings.map((row, i) =>
    row.map((q, j) =>
      normal(row[(j + n - 1) % n], row[(j + 1) % n], rings[max(0, i - 1)][j], rings[min(l - 1, i + 1)][j]),
    ),
  )
  for (let j = 0; j < n; j++)
    for (let i = 1; i < l; i++) {
      const k = (j + 1) % n,
        a = rings[i - 1],
        b = rings[i],
        c = normals[i - 1],
        d = normals[i]
      const s = plan[i - 1],
        t = plan[i]
      const travel = hypot(s[0] - t[0], s[1] - t[1], (s[5] || 0) - (t[5] || 0))
      F.quad(a[j], a[k], b[k], b[j], col, m, (0.5 * tau * (t[2] + t[3])) / n, travel)
      F.soften(c[j], c[k], d[k], d[j])
    }
}
// Inlay follows a spatial curve. Using beads for a mane at arm's
// length gives away its construction, so sweep real tapered strands.
export function curl(F, points, r, col, m = 0, n = 5, sub = 1, end = 0.114) {
  const keys = points.map(([x, y, z = 0, w = 1], i) => {
    const a = points[max(0, i - 1)],
      b = points[min(points.length - 1, i + 1)]
    const turn = Math.atan2(b[1] - a[1], b[0] - a[0])
    const size = i === points.length - 1 ? r * end : r * w
    return [x, y, size, size, turn, z]
  })
  for (let j = 1; j < keys.length; j++) {
    const p = keys[j - 1],
      q = keys[j]
    while (q[4] > p[4] + PI) q[4] -= tau
    while (q[4] < p[4] - PI) q[4] += tau
  }
  chisel(F, keys, col, m, n, sub)
}
export function cords(F, points, r, c, m, n = 6) {
  for (let i = 1; i < points.length; i++) F.rod(points[i - 1], points[i], r, c, m, n, false)
}
