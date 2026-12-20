import { strict as assert } from 'node:assert'
import { stationMeshes } from '../../src/bell/model.js'
import { fleetMeshes } from '../../src/borough/lakeside/model.js'
import { curveGrid, curveIndex, motionSurface } from '../../src/curveIndex.js'
import { loadCargo, unloadCargo } from '../../src/cargo.js'
import { InstancedBufferGeometry } from 'three'

// A seam index on the right of a grid must use the last cell's *right*
// vertex. Sampling from an adjacent patch can look fine until its UV seam
// or its door joint moves.
let checked = 0
for (const key of ['pipe', 'lathe', 'arc', 'bevel', 'leaf', 'sphere']) {
  for (let n = 1; n < 68; n += 1) {
    for (let m = 1; m <= 16; m++) {
      const list = []
      const start = 2
      curveGrid(list, start + n * m, n, m, key)
      const full = new Uint32Array(6 * (start + n * m + 1))
      for (let i = 0; i < full.length; i++) full[i] = i
      const idx = curveIndex(full, list)
      if (!idx) continue
      const [base, width, height, cols, rows] = list
      assert.equal(base, start)
      assert.equal(width, n)
      assert.equal(height, m)
      assert.deepEqual(idx.subarray(0, 12), full.subarray(0, 12))
      assert.deepEqual(idx.subarray(-6), full.subarray(-6))
      const offset = start * 4
      assert.equal(idx[12], offset)
      assert.equal(idx[12 + 6 * (cols - 1) + 1], offset + 4 * n - 3)
      assert.equal(idx.at(-7), offset + 4 * ((m - 1) * n + Math.round((n * (cols - 1)) / cols)) + 3) // lower left corner of the last cell
      assert.equal(idx.at(-8), offset + n * m * 4 - 2)
      for (let i = 12; i < idx.length - 6; i += 6) {
        const a = idx[i],
          b = idx[i + 1],
          c = idx[i + 2],
          d = idx[i + 5]
        assert(a < b && b < c && c < offset + n * m * 4 && d >= offset)
        assert.equal(a, idx[i + 3])
        assert.equal(c, idx[i + 4])
        assert.equal((d - a - 3) % (n * 4), 0)
        assert.equal(b - a, c - d + 2)
      }
      checked++
    }
  }
}
const { transfer, shipment } = loadCargo(stationMeshes().concat(fleetMeshes()))
const rows = unloadCargo(structuredClone(shipment, { transfer }))
let materials = 0,
  bytes = 0,
  original = 0,
  after = 0,
  active = 0
const costs = []
for (let [g, , t] of rows) {
  const h = motionSurface(g)
  if (h === g) continue
  assert.equal(h.attributes.position, g.attributes.position)
  assert.notEqual(h.index, g.index)
  const repeat = t.repeat?.length || 1
  if (repeat > 1) {
    const group = new InstancedBufferGeometry()
    group.instanceCount = repeat
    group.attributes = g.attributes
    group.userData = g.userData
    const reduced = motionSurface(group)
    assert(reduced.isInstancedBufferGeometry)
    assert.equal(reduced.instanceCount, repeat)
    assert.equal(reduced.index.array, h.index.array)
  }
  assert(h.index.count < g.index.count)
  assert.equal(h.index.count % 6, 0)
  const { tint, position, wheelhouse } = g.attributes
  const a = h.index.array
  for (let i = 0; i < a.length; i++) {
    assert(a[i] < position.count)
    if (i % 6 === 0) continue
    const start = a[i - (i % 6)]
    if (!t.leaf) {
      assert.equal(tint.getW(a[i]), tint.getW(start))
      materials++
    }
    if (wheelhouse) assert.equal(wheelhouse.getX(a[i]), wheelhouse.getX(start))
  }
  original += (repeat * g.index.count) / 3
  after += (repeat * h.index.count) / 3
  bytes += a.byteLength
  active++
  const n = (repeat * (g.index.count - h.index.count)) / 3
  costs.push([t.kind || 'car' + t.tier, n, g.index.count / 3, h.index.count / 3, repeat])
}
assert(active > 10 && materials > 100000)
assert(original * 0.8 > after)
console.table(costs.sort((a, b) => b[1] - a[1]).slice(0, 23))
console.log({ checked, materials, bytes, active, original, after })
