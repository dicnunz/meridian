// Export only the head joint. Garments and hands bind to different
// joints and are absent even if an actor is holding something up.
import { citizen } from '../../../src/figure.js'
import { openSync, readFileSync, writeSync, closeSync } from 'node:fs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
const f = openSync(process.argv[2], 'w')
const put = (data) => writeSync(f, Buffer.from(data.buffer, data.byteOffset, data.byteLength))
const alpha = execFileSync('convert', ['assets/locks.webp', '-alpha', 'extract', '-depth', '8', 'gray:-'], {
  maxBuffer: 8192 ** 2,
})
assert.equal(alpha.length, 2048 ** 2)
put(alpha)
for (let level of [2, 1])
  for (let id = 0; id < 24; id++) {
    const g = citizen(id, level)
    const { position, normal, uv, tint, joint } = g.attributes
    const n = position.count
    const kept = new Int32Array(n).fill(-1)
    const heads = []
    for (let i = 0; i < n; ++i)
      if (joint.getX(i) === 2) {
        kept[i] = heads.length
        heads.push(i)
      }
    const triangles = []
    const idx = g.index.array
    for (let k = 0; k < idx.length; k += 3) {
      if (kept[idx[k]] === -1) continue
      for (let i = 0; i < 3; ++i) {
        const index = kept[idx[k + i]]
        assert(index >= 0)
        triangles.push(index)
      }
    }
    const kind = Uint32Array.from(heads, (i) => Math.round(tint.getW(i)))
    put(Uint32Array.of(level, id, heads.length, triangles.length / 3))
    for (let a of [position, normal, uv]) {
      const values = Float32Array.from(
        heads.flatMap((i) => [a.getX(i), a.getY(i), ...(a.itemSize === 3 ? [a.getZ(i)] : [])]),
      )
      assert(values.every(Number.isFinite))
      put(values)
    }
    put(kind)
    put(Uint32Array.from(triangles))
  }
closeSync(f)
