import { widths, streets } from './grid.js'
import { area, angle, survey, step, mul, tau, bounds } from './axis.js'
import { intersections } from './corner.js'
const { sin, cos, PI, max } = Math
function arm(junction, edge, along) {
  const s = along ? 1 : -1,
    line = edge.line
  const dir = along ? line.tangent[0] : mul(line.tangent.at(-1), -1)
  const partner = along ? edge.b : edge.a
  const link = {
    junction,
    edge,
    s,
    dir,
    angle: angle(dir),
    partner,
    cut: 0,
    point: (k, x = 0) => line.at(along ? k : line.length - k, s * x),
  }
  junction.links.push(link)
  return link
}
// Work out a common radius and tangent point for the two gutter lines.
// Each side has its own clear length on a skew or a tee intersection.
function wedge(node, a, b) {
  const u = a.edge,
    v = b.edge
  const k = b.angle - a.angle
  const gap = k <= 0.000001 ? k + tau : k
  if (gap < 0.333) throw Error('Acute junction ' + [node.id, gap, a.partner.id, b.partner.id])
  const pad = max(u.walk, v.walk)
  let r = pad + (node.rotary ? 1.31 : gap < 1.1 ? 0.691 : 2.411)
  let da = 0,
    db = 0,
    centre = node.p
  const convex = gap < PI - 0.163
  if (convex) {
    // Offset lines at the centre of a fillet of radius r.
    const ca = cos(gap),
      sa = sin(gap)
    const left = u.w + r,
      right = v.w + r
    da = (right + ca * left) / sa
    db = (left + ca * right) / sa
    centre = step(node.p, a.dir, da, left)
  }
  const joint = { a, b, gap, r, da, db, centre, convex }
  a.right = joint
  b.left = joint
  return joint
}
function crossroad(n) {
  n.links.sort((a, b) => a.angle - b.angle)
  n.corners = n.links.map((link, i) => wedge(n, link, n.links[(i + 1) % n.links.length]))
  const full = n.links.length >= 3 && !n.rotary
  n.signal = full && n.links.some((l) => l.edge.w >= 7.1 || l.edge.trunk)
  n.major = n.links.some((l) => l.edge.w >= 7.1)
  n.degree = n.links.length
  for (let a of n.links) {
    const start = Math.max(a.right.da, a.left.db, 0)
    a.cut = start + (full ? 2.03 : n.rotary ? 0.871 : 0.64)
    // The waterfront and workshop footways meet the centre across
    // West Highway. These three junctions have long overlapping
    // gaps in both directions of the regional traffic timetable.
    const quay = n.i === -7 && (n.j === 0 || Math.abs(n.j) === 5) && a.edge.name === 'West Highway'
    a.zebra = full && (!a.edge.trunk || quay) && a.edge.line.length >= 58
  }
}
function edgeOf(a) {
  const arrive = a.back,
    n = arrive.junction
  return n.links[(n.links.indexOf(arrive) + n.links.length - 1) % n.links.length]
}
function circuits(arms) {
  const result = []
  for (const exit of arms) {
    if (exit.face) continue
    const loop = { sides: [], p: [], index: result.length }
    let current = exit
    do {
      if (current.face) throw Error('Non-planar road cycle')
      current.face = loop
      loop.sides.push(current)
      const pts = current.edge.line.points
      if (current.s === 1) for (let i = 0; i < pts.length - 1; i++) loop.p.push(pts[i])
      else for (let i = pts.length - 1; i >= 1; i--) loop.p.push(pts[i])
      current = edgeOf(current)
    } while (current !== exit)
    loop.area = area(loop.p)
    loop.box = bounds(loop.p)
    loop.cx = (loop.box[0] + loop.box[2]) * 0.5
    loop.cz = (loop.box[1] + loop.box[3]) * 0.5
    loop.rotary = loop.sides.every((q) => q.edge.rotary)
    loop.outer = loop.area < 0
    result.push(loop)
  }
  return result
}
// One half edge in each direction. The ordered ring of exits at a
// junction supplies the turns, adjacent lots and signal groupings.
export function cityGraph() {
  const { points, rows, get } = streets(),
    edges = [],
    arms = []
  for (const n of points.values()) n.links = []
  for (let data of rows) {
    const line = survey(data.line, data.entry, data.exit)
    const e = { ...data, ...widths[data.type], index: edges.length, line }
    const out = arm(e.a, e, true),
      back = arm(e.b, e, false)
    out.back = back
    back.back = out
    e.out = out
    e.back = back
    e.pair = [out, back]
    arms.push(out, back)
    edges.push(e)
  }
  for (let [id, n] of points) if (!n.links.length) points.delete(id)
  const nodes = Array.from(points.values())
  for (let n of nodes) crossroad(n)
  for (let e of edges) {
    e.begin = e.out.cut
    e.end = e.line.length - e.back.cut
    e.span = e.end - e.begin
    for (let l of e.pair) if (e.span < 19.21) l.zebra = false
  }
  const faces = circuits(arms)
  const lots = faces.filter((f) => !f.outer && !f.rotary)
  return { nodes, points, edges, arms, faces, lots, get }
}
let atlas
export function cityNetwork() {
  return atlas || (atlas = intersections(cityGraph()))
}
