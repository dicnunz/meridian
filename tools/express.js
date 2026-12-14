import { Batch } from '../src/batch.js'
import { rings, headAt, trackSpeed, noseLength, tailLength } from '../src/transit.js'
import { rollingStock } from '../src/express.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
let tris = 0,
  points = 0,
  count = 0,
  high = 0,
  wide = 0,
  minGround = 99,
  front = -Infinity,
  tail = Infinity
for (let i = 0; i < 9; i++) {
  const B = new Batch()
  rollingStock(B, i)
  const g = B.build()
  const { position: p, tint, uv } = g.attributes
  for (const entry of Object.values(g.attributes)) assert(entry.array.every(Number.isFinite))
  const index = g.index
  assert.equal(p.count, uv.count)
  assert.equal(p.count, tint.count)
  for (let j = 0; j < index.count; j++) assert(index.array[j] < p.count)
  tris += index.count / 3
  for (let j = 0; j < p.count; j++) {
    const y = p.getY(j) - 1049,
      x = p.getX(j),
      z = Math.abs(p.getZ(j) - 23)
    minGround = Math.min(minGround, y)
    high = Math.max(high, y)
    wide = Math.max(wide, z)
    front = Math.max(front, x)
    tail = Math.min(tail, x)
    assert(Math.abs(x + 39 * i) < (i === 0 || i === 8 ? 36.458 : 20.524))
    assert(z < 8.3 && y < 13.5 && y > 0.251)
    points++
  }
  count++
}
assert(Math.abs(front - noseLength) < 0.001 && Math.abs(tail + tailLength) < 0.001)
console.log({ count, tris, points, high, wide, minGround, front, tail })
if (process.argv[2]) {
  const views = []
  for (let [dx, dz, alt, aim, k, hour = 16.31, fov = 56, scale = '1'] of [
    [61, 23, 12, 12, 1],
    [54, -24, 8, 18, 1],
    [60, 0, 5, 22, 1],
    [22, 62, 29, 0, 1],
    [-66, 91, 53, -42, 1],
    [39, 14, 9, 23, 1],
    [76, 48, 4, 1, 1, 20.91, 41],
    [-355, 23, 7, -335, 1],
    [-4, 22, 7, -5, 1],
    [-44, -54, 17, -24, -1],
    [39, 19, 7, 21, -1, 15.4, 63, '.49'],
    [80, 26, 19, 0, -1, 9.56, 52],
    [239, 36, 7, 0, 1, 19.49, 51],
  ]) {
    const now = 39.04,
      head = headAt(5000, k, now)
    const x = head + k * dx,
      z = rings[3] + k * 23 + dz
    views.push({
      name: 'unit' + views.length,
      at: [x, z, Math.atan2(k * (aim - dx), dz), Math.atan2(6 - alt, Math.hypot(dx - aim, dz)), 20],
      p: { y: 1049 + alt },
      clock: now,
      settings: { fov, hour, weather: 0, scale },
    })
  }
  fs.writeFileSync(process.argv[2], JSON.stringify({ w: 1040, h: 585, views }, null, 2))
}
