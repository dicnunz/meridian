import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, urban } from '../src/land.js'
import { settlement } from '../src/settlement.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
setHeightMap(readFileSync(process.argv[2]))
let bytes = 0,
  count = 0,
  base = 0
for (let i = -32; i < 32; i++)
  if (urban(i, 5)) {
    base = i
    break
  }
for (const [i, j] of [
  [0, -16],
  [4, -13],
  [40, 6],
  [base, 5],
  [0, 0],
  [-32, 13],
  [32, 13],
])
  for (const level of [0, 1, 2]) {
    const buildings = settlement(i, j, level)
    const cargo = loadCargo(buildings)
    const original = structuredClone(cargo.shipment)
    const detached = structuredClone(cargo.shipment, { transfer: cargo.transfer })
    for (const array of cargo.transfer) assert.equal(array.byteLength, 0)
    const restored = unloadCargo(detached)
    const packed = loadCargo(restored)
    assert.deepEqual(packed.shipment, original)
    assert.equal(packed.bytes, cargo.bytes)
    bytes += cargo.bytes
    count += buildings.length
  }
assert(count && bytes)
console.log(
  count,
  'groups retained bounds, materials, attributes, LOD geometry and tag after transfer,',
  bytes,
  'bytes',
)
