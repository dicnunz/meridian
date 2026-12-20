import { strict as assert } from 'node:assert'
import { surveyWorld } from './outingSetup.js'
import { bell } from '../src/bell/survey.js'
import { nearestGame } from '../src/borough/gardens/pastimes.js'
import { commission, paintedWall, commissions } from '../src/borough/signshop/register.js'
import {
  ledgers,
  conservation,
  coverage,
  pad,
  paintedEnough,
} from '../src/borough/signshop/conservation.js'
import { stories } from '../src/borough/signshop/stories.js'
import { inks, sets } from '../src/borough/signshop/palette.js'
const memory = new Map()
const disk = () => ({ getItem: (key) => memory.get(key), setItem: (k, v) => memory.set(k, v) })
const book = ledgers(disk)
const { stock, get, solid, days, restorations: spots } = surveyWorld(process.argv[2], process.argv[3], book)
const walls = []
for (let b of stock) {
  for (let q of b.shape) {
    const i = commission(b, q)
    if (i < 0) continue
    assert(!walls[i])
    const w = paintedWall(b, q)
    assert.equal(q.blind, b.levels - 1)
    assert.equal(q.topBand, b.paint.side)
    assert(w.w > 8 && w.y - w.w * 0.5 > w.bottom && w.y + w.w * 0.5 < b.top)
    assert(w.w < q.w - 1)
    assert(Math.abs(Math.hypot(w.dx, w.dz) - 1) < 0.0001)
    walls[i] = w
  }
}
assert.equal(walls.filter(Boolean).length, 16)
assert.equal(stories.length, 16)
assert.equal(commissions.length, 16)
assert.deepEqual(
  spots.map((s) => s.wall),
  walls,
)
let rays = 0
for (let i = 0; i < walls.length; i++) {
  const w = walls[i]
  const { x, z, y, at, kind } = spots[i]
  const u = x - bell.x,
    v = z - bell.z
  assert([x, y, z, at.yaw, at.pitch].every(Number.isFinite))
  assert(Math.abs(y - get(u, v) - 1.72) < 0.17)
  assert(!solid.hit(u, y, v, 0.36))
  const invite = nearestGame({ x, y, z, mode: 'walk' })
  assert.equal(invite?.pastime, spots[i], w.name)
  assert.equal(invite?.pastime.kind, kind)
  assert(!nearestGame({ x, y, z, mode: 'drive' }))
  for (let j = 1; j < 100; j++) {
    const point = (t) => (t * j) / 100
    if (Math.hypot(u - w.x, v - w.z) * (100 - j) * 0.01 > 0.53)
      assert(!solid.hit(u + point(w.x - u), y + point(w.y - y), v + point(w.z - v), 0.084), w.name)
    rays++
  }
  for (let k = 0; k < sets.length; k++) assert.equal(new Set(inks(i, k)).size, 6)
  assert.equal(coverage(book.boards[i]), 0)
  let ledger = conservation(book.boards[i])
  let forward = true
  for (let n = 0; n <= 5; n++) {
    const a = (n + 0.5) / 6
    ledger.paint(a, forward ? 0 : 1, a, forward ? 1 : 0)
    forward = !forward
    if (n === 2) {
      assert(ledger.amount() > 0.49 && ledger.amount() < 0.61)
      assert.equal(ledger.amount(), coverage(book.boards[i]))
      book.save(i)
      const saved = ledgers(disk).boards[i]
      assert.equal(coverage(saved), ledger.amount())
      ledger = conservation(saved)
    }
  }
  assert(ledger.amount() >= paintedEnough)
  assert.equal(
    ledger.totals.reduce((a, b) => a + b, 0),
    pad * pad,
  )
  assert(ledger.totals.every((n) => n === (pad * pad) / 64))
  book.finish(i)
  assert.equal(ledgers(disk).stamps[i], book.stamps[i])
  assert.equal(ledgers(disk).count(), i + 1)
  assert.equal(coverage(ledgers(disk).boards[i]), 1)
}
for (let d of days) {
  const { x, z } = d.pin
  const visit = nearestGame({ x, z, y: get(x - bell.x, z - bell.z) + 1.72, mode: 'walk' })
  if (d.pin.mural != null) assert.equal(visit?.pastime.wall.i, d.pin.mural)
  else assert(!visit?.pastime.wall)
}
const fail = ledgers(() => {
  throw Error('Closed')
})
assert(!fail.durable())
fail.finish(5)
assert.equal(fail.count(), 1)
assert(!fail.durable())
const garbled = ledgers(() => ({ getItem: () => '-12x89_!' }))
assert.equal(garbled.count(), 0)
assert(garbled.boards.every((board) => coverage(board) === 0))
console.log(walls.length, 'walls', rays, 'samples', memory.size, 'complete', book.count(), 'first visits')
