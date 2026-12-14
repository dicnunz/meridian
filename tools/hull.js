import { airframe } from '../src/hull.js'
import { separation } from '../src/orbit.js'
import assert from 'node:assert/strict'
for (const sparse of [true, false]) {
  const { rotating, fixed } = airframe(sparse)
  let triangles = 0,
    points = 0,
    excess = 0,
    out = 0,
    fail = []
  for (let g of rotating.concat(fixed)) {
    const { position: p, bearing, uv, coating } = g.attributes
    assert.equal(p.count, uv.count)
    assert.equal(p.count, coating.count)
    triangles += (g.index.count * g.instanceCount) / 3
    for (let i = 0; i < g.instanceCount; i++) {
      const c = bearing.getX(i),
        s = bearing.getY(i)
      for (let j = 0; j < p.count; j++) {
        const x = p.getX(j),
          y = p.getY(j),
          z = p.getZ(j)
        const u = x * c - y * s,
          v = y * c + x * s
        let d = separation(u, v, z)
        if (rotating.includes(g)) {
          const r = Math.hypot(u, v)
          d = Math.max(d, separation(0, r, z))
        }
        if (d > 0) {
          if (d > excess) {
            excess = d
            fail = [x, y, z]
          }
          out++
        }
        points++
        assert(Number.isFinite(d))
      }
    }
  }
  console.log({ sparse, points, triangles, out, excess, fail })
  assert.equal(out, 0)
}
