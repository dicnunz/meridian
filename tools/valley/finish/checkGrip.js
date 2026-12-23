// Exercise the exact web packet and the attribute path of each
// steering rig. The baker may be bootstrapped without a packet.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { drivingGear } from '../../../src/gloves.js'
import { rawPacket } from '../../encode.js'
import { library } from '../../../src/archive.js'
const source = readFileSync('assets/palm.bin')
globalThis.palmShade = rawPacket('palm.bin')
assert.deepEqual(Buffer.from(library(palmShade)), source)
let offset = 12
for (const marine of [false, true]) {
  const geo = drivingGear(marine)
  const { leatherLight: l, position, kind, joint } = geo.attributes
  const n = position.count
  assert.equal(n, l.count)
  assert.equal(l.itemSize, 4)
  assert(l.normalized)
  assert.deepEqual(Buffer.from(l.array), source.subarray(offset, offset + 4 * n))
  offset += 4 * n
  const stats = []
  for (const side of [0, 1]) {
    const change = [0, 0, 0]
    let count = 0,
      unoccluded = 0,
      dark = 0
    for (let i = 0; i < n; i++) {
      if (joint.getX(i) !== side * 6 || kind.getX(i) > 3) continue
      const q = l.getX(i)
      if (q < 0.5) dark++
      if (q > 0.921) unoccluded++
      for (let j = 0; j < 3; j++) change[j] += Math.abs(l.getComponent(i, j + 1) - q)
      count++
    }
    const moved = change.map((v) => v / count)
    assert(count > 1500 && unoccluded > 50 && dark > 50 && moved.every((v) => v > 0.001 && v < 0.37))
    stats.push({ count, unoccluded, dark, moved: moved.map((v) => Math.round(v * 1000) / 1000) })
  }
  console.log(marine ? 'Launch' : 'Car', stats)
}
assert.equal(offset, source.length)
// Reject mismatched rigs even when their combined byte count is right.
const bytes = library(palmShade)
const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
const left = size.getUint32(4, true),
  right = size.getUint32(8, true)
size.setUint32(4, right, true)
size.setUint32(8, left, true)
globalThis.palmShade = [
  (await import('node:zlib')).deflateRawSync(bytes).toString('base64'),
  bytes.length,
  null,
]
const fresh = await import('../../../src/gloves.js?malformed')
for (const sea of [true, false]) assert.throws(() => fresh.drivingGear(sea), /posture/)
console.log('Verified both grips and rejected stale rigs')
