import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { address } from '../src/parcels.js'
import { lanes, residence } from '../src/residence.js'
import { buildRow, signX, signY } from '../src/doorplate.js'
import { cottage } from '../src/cottage.js'
import { Batch } from '../src/batch.js'

setHeightMap(readFileSync(process.argv[2]))
const codes = new Set(),
  samples = new Map()
let homes = 0,
  vertices = 0,
  plates = 0,
  maxError = 0
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    for (let row = -16; row <= 16; row++)
      for (let side of [-1, 1]) {
        const a = address(i, j, row, side)
        if (!a) continue
        const h = residence(a)
        const key = side * (h.number + 32 * h.lane)
        const slot = Math.abs(key) - 1
        assert.equal(h.name, 1 + (slot % 32) + ' ' + lanes[slot >> 5] + ' Lane')
        assert.equal(slot % 32, 2 * Math.abs(row) - (side > 0 ? 2 : 1))
        assert.equal(Math.sign(key), h.side)
        codes.add(slot)
        homes++
        const label = h.style + '-' + h.side
        if (!samples.has(label)) samples.set(label, h)
      }
  }
assert.equal(codes.size, 32 * lanes.length)
const types = [...samples.values()]
for (let n = 0; n < types.length; n += 5) {
  const b = new Batch()
  for (const h of types.slice(n, n + 5)) cottage(b, h, true, () => {})
  const g = buildRow(b),
    attr = g.getAttribute('threshold')
  assert.equal(attr.count, g.getAttribute('position').count)
  for (const { h, start, end } of b.doorways) {
    let tag = 0
    for (let i = start / 3; i < end / 3; i++) {
      const key = attr.getW(i)
      assert.equal(h.side * (h.number + 32 * h.lane), key)
      const u = attr.getX(i) * 0.002,
        y = attr.getY(i) * 0.002,
        v = attr.getZ(i) * 0.002
      const error = Math.max(
        Math.abs(b.p[3 * i] - (h.x - v * h.side)),
        Math.abs(b.p[3 * i + 1] - (h.floor - 0.06 + y)),
        Math.abs(b.p[3 * i + 2] - (h.z + u * h.side)),
      )
      maxError = Math.max(maxError, error)
      if (b.c[i * 4 + 3] === 220) {
        assert(Math.abs(v - 4.577) < 0.0011)
        assert(
          Math.abs(Math.abs(u - signX) - 0.308) < 0.0011 && Math.abs(Math.abs(y - signY) - 0.189) < 0.0011,
        )
        tag++
      }
      vertices++
    }
    assert.equal(tag, 4)
    plates++
  }
  g.dispose()
}
assert(maxError < 0.001001)
console.log({ homes, signCombinations: codes.size, plates, vertices, maxError })
