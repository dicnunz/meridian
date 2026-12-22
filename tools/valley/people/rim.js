// Every distant portrait must have a single open lower edge under
// the shirt. Verify winding even at the nose and where the number of
// angular samples changes. UVs must survive compression and sharing.
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { garment } from '../../../src/cast.js'
import { steps } from '../../../src/valley/people/azimuth.js'
import './crossCut.js'
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3()
let actors = 0,
  faces = 0,
  flips = 0,
  small = 1,
  skin = 0
for (let i = 0; i < 24; i++) {
  const g = garment(i, 0)
  const { position: p, uv, tint: t, joint: k } = g.attributes
  let { vertices: base, indices: start } = g.userData.neck
  const edge = new Map()
  const end = base + steps + 24
  const tri = g.index.array
  for (let j = base; j < end; j++) {
    assert.equal(k.getX(j), 2)
    assert.equal(Math.round(t.getW(j)), 9)
    assert.equal(uv.getX(j), 0)
    assert.equal(Math.round(uv.getY(j) * 64), i + 1)
    skin++
  }
  for (let j = start; j < tri.length; j += 3) {
    if (tri[j] >= end) continue
    let x = tri[j],
      y = tri[j + 1],
      z = tri[j + 2]
    for (let [u, v] of [
      [x, y],
      [y, z],
      [z, x],
    ]) {
      assert(u >= base && u < end && u !== v)
      const fw = u * 65536 + v,
        rv = v * 65536 + u
      assert(!edge.has(fw))
      if (edge.has(rv)) edge.delete(rv)
      else edge.set(fw, true)
    }
    a.fromBufferAttribute(p, x)
    b.fromBufferAttribute(p, y)
    c.fromBufferAttribute(p, z)
    const n = b.sub(a).cross(c.sub(a))
    const area = n.length() * 0.5
    assert(area > 4e-8)
    small = Math.min(small, area)
    if (x >= base + 36 && y >= base + 36 && z >= base + 36) {
      a.y -= 0.124
      a.z += 0.01
      if (a.dot(n) <= 0) flips++
    }
    faces++
  }
  assert.equal(edge.size, 8)
  for (let v of edge.keys()) {
    assert(v >> 16 < base + 8)
    assert((v & 65535) < base + 8)
  }
  actors++
}
console.log({ actors, faces, skin, small, flips })
assert.equal(flips, 0)
