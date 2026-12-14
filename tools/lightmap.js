import { launchHall } from '../src/launchHall.js'
import { atlasSize, border, lightTiles, lightCoordinates } from '../src/hallUV.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const b = launchHall()
const { rects, end, pixels, used, wasted } = lightTiles(b)
console.log({ faces: rects.length, end, pixels, used, wasted })
assert(end <= atlasSize)
const st = lightCoordinates(b)
assert(st.every((x) => x >= 0 && x <= 1))
const atlas = new Uint8Array(atlasSize ** 2)
const data = new Float32Array(rects.length * 20)
for (let r of rects) {
  const { n, x, y, w, h } = r
  data.set(b.p.slice(n * 12, n * 12 + 12), n * 20)
  data.set(b.c.slice(n * 16, n * 16 + 4), n * 20 + 12)
  data.set([x, y, w, h], n * 20 + 16)
  if (!r.w) continue
  for (let j = 0; j < r.H; j++) {
    const start = (r.y - border + j) * atlasSize + r.x - border
    for (let i = 0; i < r.W; i++) if (atlas[start + i]++) throw Error('overlap ' + n)
  }
}
assert(data.every(Number.isFinite))
assert.equal(
  atlas.reduce((a, b) => a + b, 0),
  used,
)
const bytes = Buffer.alloc(12)
bytes.writeUInt32LE(atlasSize)
bytes.writeUInt32LE(border, 4)
bytes.writeUInt32LE(rects.length, 8)
fs.writeFileSync(
  process.argv[2] || '/tmp/meridian-terminal.bin',
  Buffer.concat([bytes, Buffer.from(data.buffer)]),
)
