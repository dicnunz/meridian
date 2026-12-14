import { strict as assert } from 'node:assert'
import { stationMeshes } from '../src/bell/model.js'
import { loadCargo } from '../src/cargo.js'
import { createHash } from 'node:crypto'
const start = performance.now()
const result = stationMeshes()
let time = performance.now() - start
let names = result.map((row) => row[2].kind)
assert.equal(new Set(names).size, names.length)
const { bytes } = loadCargo(result)
let sums = {}
const code = createHash('sha256'),
  paint = createHash('sha256')
let total = 0
for (let [g, , tag] of result) {
  const { tint, facet } = g.attributes
  if (!tag.leaf) {
    let compact = tint.array instanceof Uint8Array
    const canon = new Uint8Array(tint.count * 4)
    for (let i = 0; i < tint.count; i++) {
      let q = compact ? 1 : 255 / (facet.getW(i) >= 2 ? Math.max(0.4, facet.getZ(i) / 4096) : 1)
      for (let j = 0; j < 3; j++) {
        const v = tint.array[4 * i + j] * q
        assert(Number.isFinite(v) && v >= 0 && v <= 255.5, [tag.kind, i, j, v])
        canon[4 * i + j] = Math.round(v)
      }
      const m = tint.getW(i)
      assert(m >= 0 && m <= 255 && Number.isInteger(m))
      canon[4 * i + 3] = m
    }
    paint.update(canon)
  }
  for (let [attr, values] of Object.entries(g.attributes)) {
    const n = values.array.byteLength
    sums[attr] = (sums[attr] || 0) + n
    if (attr !== 'tint' && !(attr === 'facet' && tag.leaf)) code.update(values.array)
  }
  code.update(g.index.array)
  code.update(JSON.stringify(g.userData.bounds))
  total += g.index.count / 3
}
console.log({
  objects: names.length,
  total,
  bytes,
  sums,
  ms: Math.round(time),
  maxRSS: process.resourceUsage().maxRSS,
  geometry: code.digest('hex'),
  paint: paint.digest('hex'),
})
