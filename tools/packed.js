import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { unpack, propNames } from '../src/packed.js'
const models = unpack(readFileSync(process.argv[2] || 'assets/props.dat'))
let total = 0,
  small = 0,
  large = 0,
  bounds = 0
assert.equal(models.length, propNames.length)
for (const [index, m] of models.entries()) {
  const n = m.positions.length / 3
  assert(m.uv.length === 2 * n && m.normal.length === n * 3)
  assert.equal(m.near + m.low, m.indices.length)
  assert(m.indices.every((i) => i < n))
  assert(m.near >= 3 && m.low >= 3 && m.near >= m.low)
  for (let j = 0; j < 3; j++) {
    const D = m.dims[j]
    assert(Number.isFinite(D) && D > 0 && D < 12)
    let min = 1e9,
      max = -1e9
    for (let i = j; i < m.positions.length; i += 3) {
      min = Math.min(min, m.positions[i])
      max = Math.max(max, m.positions[i])
    }
    assert(max - min <= D + 0.0001, JSON.stringify({ index, m: D, min, max }))
    bounds++
  }
  total += n
  large += m.near / 3
  small += m.low / 3
  if (index >= 24 && index <= 27) console.log(propNames[index], m.dims)
}
console.log({ objects: models.length, total, small, large, bounds })
