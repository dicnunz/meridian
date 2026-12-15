import { strict as assert } from 'node:assert'
import { Batch } from '../../src/batch.js'
const { min, max, hypot } = Math
export function measure(build, tiers, maxima = [], label = build.name) {
  const measurements = []
  for (let k = 0; k < tiers; k++) {
    const b = new Batch(true)
    build(b, k)
    const g = b.build()
    assert(g, label + ' missing tier ' + k)
    const n = g.attributes.position.count,
      faces = g.index.count / 3
    assert(n && faces && Number.isInteger(faces))
    for (let a of Object.values(g.attributes)) {
      assert.equal(a.count, n)
      assert(a.array.every(Number.isFinite), label + ': ' + a.name)
    }
    if (g.attributes.tint) {
      const slots = g.attributes.tint.array
      for (let v = 3; v < slots.length; v += 4)
        assert(slots[v] >= 0 && slots[v] <= 255, label + ' material index ' + slots[v])
    }
    assert(g.index.array.every((i) => i >= 0 && i < n))
    if (maxima[k]) assert(faces <= maxima[k], label + ' ' + k + ' has ' + faces + ' triangles')
    g.computeBoundingBox()
    const lo = g.boundingBox.min.toArray(),
      hi = g.boundingBox.max.toArray()
    const r = hypot(...lo.map((v, i) => (hi[i] - v) * 0.5))
    assert(r > 0 && isFinite(r))
    measurements.push({ k, faces, n, r, lo, hi })
  }
  const line = measurements.map((q) => q.faces).join(' / ')
  const low = [0, 1, 2].map((i) => min(...measurements.map((m) => m.lo[i])).toFixed(3))
  const high = [0, 1, 2].map((i) => max(...measurements.map((m) => m.hi[i])).toFixed(3))
  console.log(label, line, low.join(' '), 'to', high.join(' '))
  return measurements
}
