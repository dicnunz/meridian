import assert from 'node:assert/strict'
import { archive, rawPacket } from '../../encode.js'
import { citizen } from '../../../src/figure.js'
import { readFaces } from '../../../src/valley/people/field.js'
globalThis.headData = archive('heads')
globalThis.wardrobeData = archive('wardrobe')
const packet = rawPacket(process.argv[2] || 'portraits.bin')
headData.push(packet)
const book = readFaces(packet)
let checked = 0,
  open = 0,
  deep = 0,
  maxDot = 0,
  maxTurn = 0
let t = performance.now()
for (const level of [2, 1])
  for (let id = 0; id < 24; id++) {
    const g = citizen(id, level)
    const { joint, normal, tint, alternate, position } = g.attributes
    const totals = new Uint32Array(14)
    assert(alternate?.isBufferAttribute)
    const table = book[(2 - level) * 24 + id]
    for (let i = g.userData.neck.vertices; i < normal.count; i++) {
      if (joint.getX(i) !== 2) continue
      const m = Math.round(tint.getW(i))
      if (!table[m]) continue
      const k = totals[m]++
      const occ = alternate.getW(i)
      assert(occ >= 0 && occ <= 0.81)
      if (m === 9 && position.getY(i) < -0.036) assert(occ < 0.01)
      const x = alternate.getX(i),
        y = alternate.getY(i),
        z = alternate.getZ(i)
      maxTurn = Math.max(maxTurn, Math.hypot(x, y, z))
      maxDot = Math.max(maxDot, Math.abs(x * normal.getX(i) + y * normal.getY(i) + z * normal.getZ(i)))
      for (let j = 0; j < 3; j++) assert(Number.isFinite(tint.array[i * 4 + j]))
      if (occ > 0.421) deep++
      if (occ < 0.041) open++
      checked++
    }
    for (let m in table) assert.equal(totals[m], table[m].length, level + ':' + id + ':' + m)
  }
assert(maxDot < 1e-6 && maxTurn >= 0.195 && maxTurn < 0.281)
assert(checked > 240000 && open > checked * 0.2 && deep > checked * 0.1)
console.log('Tangent visibility', {
  checked,
  open,
  deep,
  maxDot,
  maxTurn,
  ms: Math.round(performance.now() - t),
  packet: packet[0].length,
})
