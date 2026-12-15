import fs from 'node:fs'
import assert from 'node:assert/strict'
import { cabCostume, drivers, motorman } from '../src/borough/lakeside/uniform.js'
import { citizen } from '../src/figure.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { wardrobeList, dayPack } from '../src/cast.js'
globalThis.wardrobeData = fs.readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = fs.readFileSync('assets/heads.dat').toString('base64')
let t = performance.now()
let list = wardrobeList()
let ms = performance.now() - t
const { shipment, transfer, bytes } = loadCargo(list)
const models = new Map()
let start = performance.now()
for (let [g, , key] of unloadCargo(structuredClone(shipment, { transfer }))) models.set(key, g)
const time = performance.now() - start
let total = 0,
  verts = 0,
  tris = 0,
  error = 0,
  norm = 0
for (let [key, g] of models) {
  const orig =
    key === 'traveller'
      ? citizen(12, 2, false, dayPack)
      : key >= cabCostume
        ? citizen(key % 100, Math.floor((key - cabCostume) / 100), false, motorman())
        : citizen(key % 100, Math.floor((key % 400) / 100), key >= 400)
  total += orig.index.array.byteLength
  verts += orig.attributes.position.count
  tris += orig.index.count / 3
  assert.deepEqual(orig.index.array, g.index.array)
  assert(Number.isFinite(g.boundingSphere.radius))
  for (let [k, a] of Object.entries(orig.attributes)) {
    total += a.array.byteLength
    const b = g.attributes[k]
    assert.equal(a.count, b.count)
    if (k === 'position' || k === 'normal' || k === 'joint') {
      for (let j = 0; j < a.count; j++) {
        const e = Math.abs(a.getX(j) - b.getX(j))
        if (k === 'joint') assert.equal(e, 0)
        else {
          const d = Math.max(e, Math.abs(a.getY(j) - b.getY(j)), Math.abs(a.getZ(j) - b.getZ(j)))
          if (k === 'position') error = Math.max(d, error)
          else norm = Math.max(d, norm)
        }
      }
    } else assert.deepEqual(a.array, b.array)
  }
}
assert(models.has('traveller'))
for (let id of drivers) for (let k = 0; k < 3; k++) assert(models.has(cabCostume + 100 * k + id))
assert(error < 0.000016)
assert(norm < 0.004)
assert(bytes < total * 0.938)
console.log({
  elapsed: ms,
  load: time,
  variants: models.size,
  verts,
  tris,
  bytes,
  original: total,
  error,
  norm,
})
