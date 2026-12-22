import { openSync, writeSync, closeSync } from 'node:fs'
import { rawCabin } from '../../../src/motors/cabin/assembly.js'
import assert from 'node:assert/strict'
const file = openSync(process.argv[2], 'w')
const put = (a) => writeSync(file, Buffer.from(a.buffer, a.byteOffset, a.byteLength))
for (let id = 0; id < 8; id++) {
  const parts = rawCabin(id)
  for (const g of parts.slice(0, 2)) {
    const { position: p, normal: n, tint: k } = g.attributes
    assert(p.array.every(Number.isFinite) && n.array.every(Number.isFinite))
    assert(
      k.array.every(
        (x, i) => Number.isFinite(x) && x >= 0 && (i % 4 !== 3 ? x <= 1 : x < 128 && Number.isInteger(x)),
      ),
    )
    const idx = g.index.array
    put(new Uint32Array([p.count, idx.length / 3]))
    put(p.array)
    put(n.array)
    put(Uint32Array.from({ length: p.count }, (_, i) => Math.round(k.getW(i))))
    put(Uint32Array.from(idx))
  }
}
closeSync(file)
