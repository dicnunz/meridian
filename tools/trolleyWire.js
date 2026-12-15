import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { Batch } from '../src/batch.js'
import { clearance } from '../src/borough/space.js'
import {
  hangLine,
  registration,
  copperTape,
  suspension,
  dropper,
} from '../src/borough/lakeside/ironmongery.js'
import { crossings } from '../src/borough/routes.js'
import { atRail, circuit } from '../src/borough/line.js'
import { along, cross, dist, sub } from '../src/borough/axis.js'
import { railDatum } from '../src/borough/embedded.js'
import { shoeHeight, cable } from '../src/borough/lakeside/contact.js'
const { min, max, hypot, abs } = Math
setHeightMap(readFileSync(process.argv[2]))
const { list, spans, register } = cable()
const { runs, city } = crossings()
let vertical = 0,
  lateral = 0,
  high = 0,
  low = 100,
  off = 0
for (let s = 0; s < circuit; s += 0.02847) {
  const { p, v } = atRail(s)
  const hit = register(s, p, v)
  vertical = max(vertical, abs(hit.h - railDatum(p) - shoeHeight))
  lateral = max(lateral, abs(hit.offset))
  off = max(off, abs(along(hit.x, p, v)))
}
for (let sp of spans) {
  high = max(high, sp.length)
  low = min(low, sp.length)
}
let corner = 1e4,
  seats = 0,
  total = 0
for (let [i, m] of list.entries()) {
  let nearest = 1e4,
    link,
    at
  function sample(line, id) {
    const a = line.points[0]
    if (dist(a, m.stand) > line.length + 6) return
    if (line.locate(m.stand).d > 5) return
    for (let d = 0; d <= line.length + 0.15; d += 0.113) {
      const { p, v } = line.frame(min(d, line.length))
      const l = abs(along(m.stand, p, v))
      const w = abs(cross(v, sub(m.stand, p)))
      const gap = hypot(max(l - 2.46, 0), max(w - 0.977, 0))
      if (gap < nearest) {
        link = id
        nearest = gap
        at = p
      }
    }
  }
  for (let r of runs) {
    sample(r.lane.line, r.link.edge.index + ' lane ' + r.index)
    if (dist(m.stand, r.link.partner.p) > 54) continue
    for (let c of r.choices) sample(c.bend.line, r.link.edge.index + ' to ' + c.dest.link.edge.index)
  }
  const crossings = []
  for (let l of city.arms) {
    if (!l.zebra || dist(l.junction.p, m.stand) > l.cut + 24) continue
    const p = l.point(l.cut + 2.82, 0)
    const a = l.point(l.cut + 2.82, 1)
    const side = sub(a, p),
      front = [side[1], -side[0]]
    const w = abs(along(m.stand, p, side)),
      d = abs(along(m.stand, p, front))
    if (d < 1.791 && w < l.edge.w + 0.483) crossings.push(l.edge.index)
  }
  if (crossings.length || nearest < 0.55)
    console.log(
      i,
      'at',
      m.s.toFixed(3),
      m.stand.map((x) => +x.toFixed(3)),
      'pedestrians',
      crossings,
      'auto clearance',
      nearest.toFixed(4),
      link,
      at?.map((x) => +x.toFixed(3)),
    )
  corner = min(corner, nearest)
  if (nearest < 0.55 || crossings.length) total++
  seats += crossings.length
}
console.log({ poles: list.length, high, low, vertical, lateral, off, corner, seats, total })
assert.equal(total, 0)
assert.ok(high < 39 && low > 4 && lateral < 0.42 && vertical < 0.265 && off < 0.002)

const solid = clearance()
const { rows } = hangLine(solid, { shade() {} })
assert.equal(rows.pole.length, list.length)
assert.equal(rows.wire.length, spans.length)
for (let [k, sp] of spans.entries()) {
  const [x, y, z, a, u, v, w, f, h, pitch] = rows.wire[k]
  const slope = Math.sin(pitch),
    level = Math.cos(pitch)
  let len = (w - 0.006) * 0.5
  assert.ok(abs(slope) < 0.074)
  for (let [p, j] of [
    [sp.a, -1],
    [sp.b, 1],
  ]) {
    const end = [x + j * len * level * Math.sin(a), z + j * len * level * Math.cos(a)]
    assert.ok(dist(end, p.p) < 0.0001)
    assert.ok(abs(y + j * len * slope - p.height - 4.771) < 0.00001)
    const root = p.stand
    assert.ok(solid.hit(root[0], p.height + 1.5, root[1]))
    assert.ok(!solid.hit(p.p[0], p.height + 1.5, p.p[1], 1.78))
  }
}
for (let build of [registration, copperTape, suspension, dropper]) {
  const detail = []
  for (let k = 0; k < (build === registration ? 3 : build === dropper ? 2 : 1); k++) {
    const b = new Batch(true)
    build(b, k)
    let g = b.build()
    const { position, facet } = g.attributes
    assert.equal(position.count, facet.count)
    for (let n of position.array) assert.ok(Number.isFinite(n))
    detail.push(g.index.count / 3)
  }
  console.log(build.name, detail)
}
