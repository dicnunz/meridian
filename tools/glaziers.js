import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { makeRoom } from './flats/rooms.js'
import { D, W, H } from './flats/set.js'
import { setHeightMap, hash } from '../src/land.js'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { trade, shutters, guilds } from '../src/borough/trades.js'
import { Panels } from '../src/borough/panel.js'
setHeightMap(readFileSync(process.argv[2]))
const atlas = readFileSync('assets/flats.webp')
assert.equal(atlas.toString('ascii', 8, 12), 'WEBP')
assert.equal(atlas.toString('ascii', 12, 16), 'VP8X')
assert.equal(atlas.readUIntLE(24, 3) + 1, 2560)
assert.equal(atlas.readUIntLE(27, 3) + 1, 3200)
assert(atlas.length < 2450000)
let faces = 0,
  lamps = 0,
  poses = 0,
  passes = 0
for (let i = 0; i < 40; i++) {
  let B = makeRoom(i)
  assert(B.lights.length >= 1)
  for (let e of B.lights) {
    assert(e.length === 7 && e.every(Number.isFinite))
    const [x, y, z] = e
    assert(Math.abs(x) < W * 0.5 && y < H && y > 0 && z < 0 && z > -D)
  }
  const count = Array(8).fill(0)
  for (let k of B.layers) count[k]++
  assert(count.length === 8 && count.every((x) => x > 0), 'Set ' + i + ' ' + count.join(','))
  assert(B.p.every(Number.isFinite) && B.c.every(Number.isFinite))
  assert.equal(B.p.length, 12 * B.layers.length)
  faces += B.layers.length
  lamps += B.lights.length
}
const { stock, blocks } = titles()
for (let r of blocks) skin(r)
const census = Array(12).fill(0)
const tally = Array(16).fill(0)
let markets = 0
const sample = new Panels(64)
for (let b of stock) {
  let group = 0
  for (let q of b.shape) {
    const code = shutters(b, q)
    assert(code >= 0 && code < 16)
    tally[code]++
    if (q.market) {
      assert(code > 0 && code <= 12)
      assert.equal(guilds[trade(b)], guilds[code - 1])
      if (group) assert.equal(group, code)
      group = code
      markets++
    }
    sample.shop = code
    sample.stamp(q.counter, 0xff0000, 0xff00ff, q.shopWidth, b.lobby)
    sample.n = 0
    let sky = hash(b.id, q.i)
    sample.vertex(q.a, b.base, 0, 0, sky)
    let word = sample.rate[3]
    assert.equal(word % 16, code)
    assert(Math.abs(sky - (word - code) / 16384) < 0.00049)
  }
  if (group) census[group - 1]++
}
assert(markets >= 1400 && census.every((n) => n >= 18))
// Every finite grazing view must stop on a wall before leaving the atlas.
for (let i = 0; i < 30000; i++) {
  let x = hash(i, 441),
    y = hash(i, 1319)
  let dx = Math.tan((hash(i, 234) - 0.5) * Math.PI),
    dy = Math.tan((hash(i, 215) - 0.5) * Math.PI)
  let a = (Number(dx >= 0) - x) / dx,
    b = (Number(dy >= 0) - y) / dy
  const f = Math.min(1, a, b)
  for (let t of [f, 0.8501102, 0.530002, 0.200098]) {
    if (t > f) continue
    let u = x + t * dx,
      v = y + t * dy
    assert(u >= -1e-6 && u <= 1.000001 && v >= -1e-6 && v <= 1.000001)
    if (t === f && f < 1)
      assert(Math.min(Math.abs(u), Math.abs(v), Math.abs(1 - u), Math.abs(1 - v)) < 0.00001)
    passes++
  }
  poses++
}
console.log({ faces, lamps, bytes: atlas.length, markets, tally, census, poses, passes })
