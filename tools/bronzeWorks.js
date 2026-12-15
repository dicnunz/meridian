import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { pavementCity } from './footways/setup.js'
import { measure } from './gardens/shapes.js'
import { meshBytes } from '../src/archive.js'
import { archive } from './encode.js'
import { readBronze, bronze } from '../src/borough/gardens/castings.js'
import { pedestal, fluted, staff, standard } from '../src/borough/gardens/council.js'
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { abs, sqrt, max, min, cos, sin, PI, hypot } = Math
const a = archive('castings'),
  b = meshBytes(a)
assert(Buffer.from(b).equals(readFileSync('assets/castings.dat')))
const models = readBronze(b)
assert.throws(() => readBronze(b.subarray(0, b.length - 2)))
console.log('Transport bytes', a[0].length)
let checks = 0,
  bad = 0
for (let { item, x, z, s, cap, angle, footing } of places.casts) {
  const { key, i } = item
  const [placement] = places.pieces[key]
  assert.equal(item.id, s.p.id)
  assert.equal(placement[1], s.y + cap)
  const size = placement[4]
  let tri = 1e6
  for (let g of models[i]) {
    const {
      index,
      attributes: { position: p, tint: c, facet: f, uv: t, roundNormal: n },
    } = g
    for (let a of [p, c, f, t, n]) assert(a.count === p.count && a.array.every(Number.isFinite))
    assert(index.array.every((v) => v < p.count))
    assert(index.count / 3 <= tri)
    tri = index.count / 3
    const { min: l, max: h } = g.boundingBox
    assert(abs(l.y) < 0.016 && h.y <= 1.001)
    assert(max(abs(l.x), abs(h.x), abs(l.z), abs(h.z)) < 0.501)
    let shadow = 0,
      lit = 0
    for (let j = 0; j < p.count; j++) {
      assert(t.getY(j) >= 0 && t.getY(j) <= 1)
      if (t.getY(j) < 0.61) shadow++
      if (t.getY(j) > 0.88) lit++
      if (hypot(n.getX(j), n.getY(j), n.getZ(j)) < 0.95) bad++
      checks++
    }
    assert(lit > 0 && shadow > 0)
  }
  const P = models[i][0].attributes.position
  let edge = 0
  for (let j = 0; j < P.count; j++)
    if (P.getY(j) < 0.006) {
      let dx = size * P.getX(j),
        dz = size * P.getZ(j)
      edge = max(
        edge,
        abs(dx * cos(item.yaw) + dz * sin(item.yaw)),
        abs(dz * cos(item.yaw) - dx * sin(item.yaw)),
      )
    }
  assert(edge < 1.624, `${item.key} feet overhang the cap`)
  console.log(item.key, size.toFixed(2), 'foot', edge.toFixed(3))
  for (let side of [1, -1]) {
    const u = sin(angle) * side,
      v = cos(angle) * side
    const a = x + u * (footing + 0.786),
      b = z + v * (footing + 0.786)
    assert(!solid.hit(a, get(a, b) + 1.575, b, 0.32), key + ' plaque blocked')
    assert(solid.hit(x + u * (footing - 0.061), get(x, z) + 1.51, z + v * (footing - 0.061), 0.297))
  }
}
assert.equal(places.casts.length, bronze.length)
console.log({ checks, bad })
assert(bad < checks * 0.0006)
for (let shape of [pedestal, fluted, staff, standard]) measure(shape, 3)
