import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, ground } from '../src/land.js'
import { bell, inBorough } from '../src/bell/survey.js'
import { cityNetwork } from '../src/borough/network.js'
import { corner, area, dist, contains } from '../src/borough/axis.js'
setHeightMap(readFileSync(process.argv[2]))
const city = cityNetwork()
const { nodes, edges, arms, faces, lots } = city
assert.equal(nodes.length - edges.length + faces.length, 2)
assert.equal(faces.filter((f) => f.outer).length, 1)
assert.equal(faces.filter((f) => f.rotary).length, 2)
assert.equal(arms.length, edges.length * 2)
assert.equal(
  faces.reduce((n, f) => n + f.sides.length, 0),
  arms.length,
)
assert(lots.length >= 150)
const cuts = (a, b, c, d) =>
  corner(a, b, c) * corner(a, b, d) < -1e-8 && corner(c, d, a) * corner(c, d, b) < -1e-8
function simple(q, label) {
  for (let i = 0; i < q.length; i++)
    for (let j = i + 2; j < q.length; j++)
      if (cuts(q[i], q[(i + 1) % q.length], q[j], q[(j + 1) % q.length]))
        throw Error(label + ' crossing ' + [i, j])
}
let low = 1e6,
  peak = 0,
  all = 0,
  total = 0,
  trunk = 0,
  maxSlope = 0,
  base = 1e5,
  high = 0
const at = ([x, z]) => ground(x + bell.x, z + bell.z)
for (let f of faces) {
  simple(f.outline, 'block ' + f.index)
  assert(f.outer === f.space < 0)
  if (!f.outer) assert(f.space > 512)
  for (let l of f.sides) assert.equal(l.face.index, f.index)
}
assert.equal(lots.filter((f) => contains(f.outline, [0, 0])).length, 1)
for (let n of nodes) {
  let p = n.polygon
  simple(p, 'node ' + n.id)
  assert(area(p) > 1 && n.links.length > 1)
  for (let i = 0; i < p.length; i++)
    assert(corner(n.p, p[i], p[(i + 1) % p.length]) > -0.001, 'junction fan ' + n.id)
  for (let j of n.corners) {
    let a = j.path
    assert(dist(a[0].q, j.a.point(j.a.cut, j.a.edge.w)) < 0.001)
    assert(dist(a.at(-1).q, j.b.point(j.b.cut, -j.b.edge.w)) < 0.001)
    for (let i = 1; i < a.length; i++) {
      const q = a[i - 1],
        t = a[i]
      let x = corner(q.q, q.bank, t.bank),
        y = corner(q.q, t.bank, t.q)
      let width = dist(q.q, q.bank)
      low = Math.min(low, width)
      peak = Math.max(peak, width)
      all++
      assert(x > -0.0001 && y > -0.0001, 'reversed paving ' + n.id)
    }
  }
}
for (let e of edges) {
  assert(e.span > 6)
  assert.equal(e.out.back, e.back)
  if (e.trunk) trunk += e.line.length
  total += e.line.length
  for (let i = 0; i < e.line.length; i++) {
    let p = e.line.at(i),
      h = at(p)
    assert(inBorough(p[0] + bell.x, p[1] + bell.z), 'unreserved ' + e.a.id + ' ' + p)
    for (let k of e.lanes) assert(dist(e.out.point(i, k), e.back.point(e.line.length - i, -k)) < 1e-7)
    base = Math.min(base, h)
    high = Math.max(high, h)
    maxSlope = Math.max(maxSlope, Math.abs(at(e.line.at(i + 1)) - h))
  }
}
assert(maxSlope < 0.08 && base > 3)
assert(low > 2.25)
console.log({
  nodes: nodes.length,
  segments: edges.length,
  blocks: lots.length,
  signals: nodes.filter((n) => n.signal).length,
  total,
  trunk,
  sidewalks: all,
  low,
  peak,
  base,
  high,
  maxSlope,
})
