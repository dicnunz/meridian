// Collect all render resolutions using exactly the same vertices as
// the browser. Measure short-range accessibility around the individual
// receivers, then filter along connected triangles, never across gaps.
import { readFileSync, openSync, writeFileSync, writeSync, closeSync } from 'node:fs'
import assert from 'node:assert/strict'
import { archive, rawPacket } from '../../encode.js'
import { bovine } from '../../../src/cattle.js'
import { deerModel } from '../../../src/doe.js'
import { houndModel } from '../../../src/hounds/coat.js'
globalThis.dairyData = [...archive('dairy'), rawPacket('pastern.bin')]
globalThis.houndData = [...archive('hounds'), rawPacket('stifle.bin')]
globalThis.hideData = [...archive('deer'), rawPacket('fallow.bin')]
const [task, file, dest] = process.argv.slice(2)
const out = task === 'collect' ? openSync(file, 'w') : null
const field = out === null ? readFileSync(file) : null
const put = (v) => writeSync(out, Buffer.from(v.buffer, v.byteOffset, v.byteLength))
const blocks = []
let at = 0
for (let type = 0; type < 7; type++)
  for (let level = 0; level < 3; level++) {
    const g = !type ? bovine(level) : type < 4 ? deerModel(type - 1, level) : houndModel(type - 4, level)
    const { position, normal, tint } = g.attributes
    const n = position.count
    const idx = g.index.array
    const id = type * 3 + level
    if (out !== null) {
      assert(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
      const kind = new Uint32Array(n)
      for (let i = 0; i < n; i++) {
        const v = tint.getW(i)
        const fibre = !type ? [13, 15, 16, 17].includes(v) : type >= 4 && v >= 31 && v <= 33
        kind[i] = fibre ? 22 : type === 0 ? 20 : 21
      }
      put(Uint32Array.of(n, id, n, idx.length / 3))
      put(position.array)
      put(normal.array)
      put(new Float32Array(n * 2))
      put(kind)
      put(Uint32Array.from(idx))
    } else {
      const bytes = field.subarray(at, at + n)
      assert.equal(bytes.length, n)
      at += n
      const sum = new Uint32Array(n),
        count = new Uint16Array(n)
      for (let j = 0; j < idx.length; j++) {
        const i = idx[j]
        sum[i] += bytes[idx[j % 3 === 2 ? j - 2 : j + 1]]
        count[i]++
      }
      const block = Buffer.alloc(n + 4)
      block.writeUInt32LE(n)
      for (let i = 0; i < n; i++) {
        block[i + 4] = count[i] ? Math.round(bytes[i] * 0.692 + (0.308 * sum[i]) / count[i]) : bytes[i]
      }
      blocks.push(block)
    }
  }
if (out !== null) closeSync(out)
else {
  assert.equal(at, field.length)
  console.log(at, 'coat receivers')
  writeFileSync(dest, Buffer.concat(blocks))
}
