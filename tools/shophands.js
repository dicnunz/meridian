// A change to the street plan or naming grammar requires a new sign
// sheet. Check the design as well as all three reductions of each kit.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { setHeightMap } from '../src/land.js'
import { Batch } from '../src/batch.js'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { grade } from '../src/borough/grade.js'
import { trade } from '../src/borough/trades.js'
import { shops } from '../src/borough/shops/decorate.js'
import { favoured } from '../src/borough/shops/merchants.js'
import * as boards from '../src/borough/shops/boards.js'
import * as canvas from '../src/borough/shops/canvas.js'
setHeightMap(readFileSync(process.argv[2]))
let { stock, blocks } = titles()
for (let r of blocks) skin(r)
const { rows, list, street, boxes } = shops(stock)
const file = readFileSync('assets/shophands.webp')
assert.equal(file.toString('ascii', 8, 12), 'WEBP')
assert.equal(file.toString('ascii', 12, 16), 'VP8X')
for (let k of [24, 27]) assert.equal(1 + file.readUIntLE(k, 3), 4096)
assert(file.length < 3200000)
const design = createHash('sha256')
for (let v of list) {
  const b = v.block
  assert.equal(boxes.get(b.id), v)
  assert(b.facade.market && v.fascia && v.address)
  assert.equal(v.code, trade(b))
  assert.equal(v.number, v.address.n)
  assert.equal(v.tile, list.indexOf(v))
  if (favoured.has(b.id)) assert.equal(v.name, favoured.get(b.id))
  design.update(JSON.stringify([b.id, v.code, v.name, v.line, v.style, v.tile]))
}
const digest = design.digest('hex')
assert.equal(
  digest,
  'c2e268dbdcb25c014a4c7f6ee3e9c26c9f7d8d0ade52d11c56a02accffe7dcc4',
  'Run tools/shops/paint.js after changing the sign design',
)
assert.equal(street.size, stock.length)
assert.equal(new Set(Array.from(street.values(), (v) => v.full)).size, stock.length)
for (let v of street.values()) assert(v.n >= 1 && v.n < 1000)
assert.equal(list.length, 939)
assert.equal(new Set(list.map((v) => v.name.toLowerCase())).size, list.length)
assert.equal(rows.numeral.length, 2284)
let geometry = {},
  instances = 0,
  overhead = 100
const close = []
for (let [key, group] of Object.entries(rows)) {
  const builder = key === 'numeral' ? boards.numberPlate : boards[key] || canvas[key]
  const cloth = !!canvas[key]
  const kind = ['blade', 'flag', 'roundel'].includes(key)
  const range = []
  let lower = 100,
    upper = -100,
    left = 100,
    right = -100,
    zNear = 100,
    zFar = -100
  for (let i = 2; i >= 0; i--) {
    let B = new Batch(true)
    builder(B, i)
    for (let channel of [B.p, B.c, B.st, B.i]) {
      assert(channel.every(Number.isFinite), key + '/' + i)
    }
    assert.equal(B.p.length / 3, B.c.length / 4)
    assert.equal(B.p.length / 3, B.st.length / 2)
    let g = B.build()
    g.computeBoundingBox()
    const { min, max } = g.boundingBox
    lower = Math.min(lower, min.y)
    upper = Math.max(upper, max.y)
    left = Math.min(left, min.x)
    right = Math.max(right, max.x)
    zFar = Math.max(zFar, max.z)
    zNear = Math.min(zNear, min.z)
    range.push(B.i.length / 3)
  }
  assert(range[0] >= range[1] && range[1] >= range[2] && range[2] >= 2, key)
  let clearance = 100
  for (let row of group) {
    instances++
    assert(row.length === 12 && row.every(Number.isFinite))
    const [x, y, z, yaw, w, h, d, k, tile, code, colour, mood] = row
    assert(colour > 0 && colour <= 0xffffff)
    assert(w > 0 && h > 0 && d > 0 && mood >= 0 && mood <= 1)
    if (key === 'numeral') {
      assert(k >= 1 && k < 1000)
      continue
    }
    const tenant = list[tile]
    assert(tenant && tenant.colour === colour && tenant.code === code)
    const floor = tenant.block.base
    const bottom = y + lower * h
    for (let u of [left * w, 0, right * w])
      for (let v of [zNear * d, zFar * d]) {
        let s = Math.sin(yaw),
          c = Math.cos(yaw)
        let road = grade(x + u * c + v * s, z - u * s + v * c) + 0.235
        let height = bottom - Math.max(floor, road)
        clearance = Math.min(clearance, height)
      }
    const swing = (0.116 + 0.049) * 0.674 * 1.93 * (k ? 0.55 : 1) + 0.046 * w
    if (cloth || kind)
      close.push({
        key,
        tile,
        x,
        z,
        yaw,
        lo: key === 'flag' ? -swing : left * w,
        hi: key === 'flag' ? swing : right * w,
        lower: bottom,
        upper: y + upper * h,
        cloth,
        kind,
      })
  }
  overhead = Math.min(overhead, clearance)
  geometry[key] = { n: group.length, triangles: range.join('/'), clearance: clearance.toFixed(3) }
}
let collisions = []
close.sort((a, b) => a.tile - b.tile)
for (let i = 0; i < close.length; i++) {
  let a = close[i]
  for (let j = i + 1; j < close.length; j++) {
    let b = close[j]
    if (b.tile !== a.tile) break
    if (Math.abs(a.yaw - b.yaw) > 0.0001 || a.lower > b.upper || a.upper < b.lower) continue
    const u = (b.x - a.x) * Math.cos(a.yaw) - (b.z - a.z) * Math.sin(a.yaw)
    const span = Math.min(a.hi, u + b.hi) - Math.max(a.lo, b.lo + u)
    if (span > 0) collisions.push([a.tile, a.key, b.key, span])
  }
}
console.table(geometry)
console.log({ instances, overhead, collisions: collisions.length, examples: collisions.slice(0, 8) })
assert(overhead > 2.2)
assert.equal(collisions.length, 0)
