import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { settlement } from '../src/settlement.js'
import { Batch } from '../src/batch.js'
setHeightMap(readFileSync(process.argv[2]))
function sample(profile) {
  const b = new Batch(profile)
  b.origin(432.2, 101.312, -17000.313, 2.307)
  b.box(0, 0, 0, 0.2, 1.1, 0.67, 0xe6cf91, 9)
  b.tube(0, 1, 0, 0.15, 0.4, 0xffffff, 2, 23)
  b.beam([0, -1, 0], [0.63, 0.803, 0.163], 0.241, 0x282828)
  b.quad([0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], 0xaaaaaa, 5, 299, 214)
  return b.build()
}
const a = sample(false),
  b = sample(true)
assert(!a.attributes.facet)
for (const [name, value] of Object.entries(a.attributes))
  assert.deepEqual(value.array, b.attributes[name].array)
assert.deepEqual(a.index.array, b.index.array)
const { facet } = b.attributes
assert.equal(facet.getX(0), 205)
assert.equal(facet.getY(1), 1126)
assert.equal(facet.getZ(3), 3400)
assert.equal(facet.getW(0), 2)
assert.equal(facet.getW(24), 27)
assert.equal(facet.getW(28), 1)
assert.equal(facet.getW(24 + 46 * 4), 3)
assert.equal(facet.getX(facet.count - 1), 65535)
let faces = 0,
  bytes = 0
for (const [i, j] of [
  [0, -16],
  [-15, 19],
  [26, 3],
]) {
  for (const [g, , tag] of settlement(i, j, 2)) {
    if (!g) continue
    const { position, facet } = g.attributes
    if (!facet) continue
    assert.equal(position.count, facet.count)
    for (let k = 0; k < facet.count; k += 4) {
      for (let n = 1; n < 4; n++)
        for (let m = 0; m < 4; m++) assert.equal(facet.array[4 * k + m], facet.array[4 * (k + n) + m])
      faces++
    }
    bytes += facet.array.byteLength
  }
  for (const [g] of settlement(i, j, 1)) assert(!g?.attributes?.facet)
}
assert(faces > 30000)
console.log(
  faces,
  'near architectural faces with coherent profile records.',
  bytes,
  'additional bytes. No overhead at mid-range.',
)
