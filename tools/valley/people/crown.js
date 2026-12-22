import { readGrooms } from '../../../src/valley/people/groom.js'
import { citizen } from '../../../src/figure.js'
import { compactGarment } from '../../../src/cast.js'
import { loadCargo, unloadCargo } from '../../../src/cargo.js'
import { archive, rawPacket } from '../../encode.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
globalThis.headData = archive('heads')
headData.push(rawPacket('portraits.bin'), rawPacket('grooms.bin'))
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
const styles = readGrooms(headData[4])
let count = 0,
  anchors = 0,
  groups = 0,
  zero = 0,
  tangles = 0,
  gap = 0
for (let { n, count: m, grain, flow, chart } of styles) {
  count += m
  assert.equal(n * 3, grain.length)
  assert.equal(n * 3, flow.length)
  assert.equal(72 * m, chart.byteLength)
  for (let j = 0; j < m; j++)
    for (let k = 0; k < 7; k++) {
      const at = j * 72 + 2 + k * 10
      assert(chart.getUint8(at + 2) + chart.getUint8(at + 3) <= 255)
      anchors++
    }
}
for (let id = 0; id < 24; id++) {
  const delivered = loadCargo([[compactGarment(citizen(id, 2)), null, id]])
  const [[g]] = unloadCargo(structuredClone(delivered.shipment, { transfer: delivered.transfer }))
  const { position: p, tint, normal, partDelta, joint, uv } = g.attributes
  const n = p.count
  let stage = -1,
    r = 0,
    style = -1
  for (let k = g.userData.neck.vertices; k < n; k++) {
    let kind = Math.round(tint.getW(k))
    if (kind === 11 && style < 0) style = Math.floor(uv.getX(k) * 4) + Math.floor(uv.getY(k) * 4) * 4
    if (kind !== 14) continue
    if (stage < 0) stage = k
    ++r
    const j = k - stage
    assert.equal(uv.getX(k), j % 2)
    assert(Math.abs(uv.getY(k) - Math.floor((j % 14) / 2) / 6) < 0.00003)
    assert.equal(joint.getX(k), 2)
    if (normal.getX(k) ** 2 + normal.getY(k) ** 2 + normal.getZ(k) ** 2 < 0.4) zero++
    if (partDelta.getX(k) ** 2 + partDelta.getY(k) ** 2 + partDelta.getZ(k) ** 2 < 0.7) tangles++
    if (j % 14 >= 2) {
      const d = Math.hypot(p.getX(k) - p.getX(k - 2), p.getY(k) - p.getY(k - 2), p.getZ(k) - p.getZ(k - 2))
      gap = Math.max(gap, d)
    }
  }
  assert.equal(r, id % 5 === 3 ? 0 : styles[style].count * 14)
  if (r) groups++
}
console.log({ count, anchors, groups, zero, tangles, gap })
assert.equal(styles.length, 14)
assert(count > 3200 && count < 3720)
assert.equal(anchors, count * 7)
assert.equal(groups, 19)
assert(!zero && !tangles && gap < 0.039)
