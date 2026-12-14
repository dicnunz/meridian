import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, crop, woods, floor, developed } from '../src/land.js'
import { bell, stair, gardenLevel, underGlass, fillRidge } from '../src/bell/survey.js'
import { precinct, relocate, gardenBlocked } from '../src/bell/clearance.js'
import { stationMeshes } from '../src/bell/model.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
const map = readFileSync(process.argv[2])
setHeightMap(map)
assert.equal(fillRidge(map), false)
const { x, z, top, grade, gallery } = bell
for (let j = -120; j <= 120; j += 16) {
  for (let i = -120; i <= 120; i += 16) {
    assert.equal(ground(x + i, z + j), grade)
    assert.equal(woods(x + i, z + j), 0)
    assert(!crop(x + i, z + j))
    assert(developed(x + i, z + j))
    if (Math.abs(i) <= 47 && Math.abs(j) <= 68) assert.equal(floor(x + i, z + j), top)
  }
}
let checked = 0
for (let dir of [-1, 1])
  for (let axis of ['x', 'z']) {
    let prev = top
    for (let i = 0; i < 92; i += 0.05) {
      const h = floor(x + (axis === 'x' ? i * dir : 0), z + (axis === 'z' ? i * dir : 0))
      assert(Math.abs(h - prev) < 0.007)
      prev = h
    }
  }
const { shipment, transfer, bytes } = loadCargo(stationMeshes())
let triangles = 0,
  count = 0
for (let [g, , t] of unloadCargo(structuredClone(shipment, { transfer }))) {
  const b = g.userData.bounds
  if (b?.length) {
    const items = relocate(b, t.repeat)
    precinct.register(items)
    count += items.length
  }
  const p = g.attributes.position
  assert(g.index.array.every((q) => q >= 0 && q < p.count))
  for (let attr of Object.values(g.attributes)) {
    assert.equal(attr.count, p.count)
    assert(attr.array.every(Number.isFinite))
  }
  triangles += (g.index.count / 3) * (t.repeat?.length || 1)
}
function segment(x1, z1, x2, z2, level = 0) {
  let y = top + level + 1.72
  let n = Math.ceil(Math.hypot(x2 - x1, z2 - z1) / 0.058)
  for (let i = 0; i <= n; i++) {
    const u = x + x1 + ((x2 - x1) * i) / n,
      v = z + z1 + ((z2 - z1) * i) / n
    const f = gardenLevel(u, v, y, floor(u, v))
    assert(Math.abs(f + 1.72 - y) < 0.051, 'grade at ' + [u - x, v - z, f + 1.72 - y])
    assert(!gardenBlocked(u, y, v, 0.291), 'gate at ' + [u - x, v - z, y - top])
    checked++
    y = f + 1.72
  }
  return y - top - 1.72
}
for (const k of [-1, 1]) {
  for (const q of [0, -0.771, 0.771]) {
    assert(Math.abs(segment(stair.x + q, 34 * k, stair.x + q, 15 * k) - gallery) < 0.001)
    assert(Math.abs(segment(stair.x + q, 15 * k, stair.x + q, 34 * k, gallery)) < 0.001)
  }
  assert(Math.abs(segment(stair.x, 15 * k, 18, 15 * k, gallery) - gallery) < 0.001)
  segment(0, 54 * k, 0, 41 * k)
  segment(-6, 53 * k, -6, 42 * k)
  segment(6, 53 * k, 6, 42 * k)
  segment(27 * k, 39, 31 * k, 39)
  segment(23 * k, 9, 33 * k, 9)
  assert(underGlass({ x, y: top + 1.72, z: z + 40 * k }))
  assert(!underGlass({ x, y: top + 1.72, z: z + 52 * k }))
  assert(gardenBlocked(x + 12, top + 1.72, z + 48 * k, 0.291))
}
segment(bell.rail, -60, bell.rail, 60)
console.log({ triangles, count, bytes, checked })
