import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setHeightMap, ground } from '../src/land.js'
import { Batch, contact } from '../src/batch.js'
import { avenue } from '../src/avenue.js'
import { promenade } from '../src/civic.js'
import { square, stands, includesMarket, marketPin } from '../src/market.js'
import { circuit, marketGuests, marketSeat } from '../src/marketLife.js'
import { display } from '../src/produce.js'
import { pavilion } from '../src/pavilion.js'
import { takeSeat, sitting, standUp } from '../src/roastery.js'

setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const B = new Batch(),
  detail = new Batch()
promenade(B, -15, 19)
avenue(B, -15, 19)
pavilion(B, detail, display)
const { x, z } = square,
  boxes = B.bounds.filter((b) => Math.abs(b[0] - x) < 32 && Math.abs(b[2] - z) < 14)
const roofs = B.roofs.filter((b) => Math.abs(b[0] - x) < 30)
const blocked = (a, b, pad = 0.29) => boxes.some((q) => contact(q, a, b, pad))
const at = (a, b) => ({ x: a, z: b, y: ground(a, b) + 1.712, mode: 'walk', pitch: 0, yaw: 0 })
assert.equal(stands.length, 13)
assert(!blocked(marketPin.x, marketPin.z))
let aisle = 0,
  walks = 0,
  min = 10
for (let h = -27; h <= 27; h += 0.03125)
  for (let v = -1.125; v <= 1.125; v += 0.125) {
    assert(!blocked(x + h, z + v), 'Blocked aisle ' + h + ',' + v)
    aisle++
  }
for (const d of stands) {
  const [a, b] = d.point(0, 2.18)
  assert(!blocked(a, b), 'Inaccessible ' + d.title)
  assert(includesMarket(at(a, b)))
  assert(blocked(...d.point(0, 1.091)))
  assert(roofs.some((roof) => contact(roof, d.a, d.b)))
}
for (let i = 0; i < 5000; i++) {
  const time = i / 60,
    locations = []
  for (let j = 0; j < 8; j++) {
    const a = circuit(j, time),
      b = circuit(j, time + 0.0005)
    const dx = b.x - a.x,
      dz = b.z - a.z
    assert(Math.abs(Math.hypot(dx, dz) * 2000 - a.speed) < 0.0001)
    assert((dx * Math.sin(a.angle) + dz * Math.cos(a.angle)) * 2000 > a.speed - 0.001)
    assert(!blocked(a.x, a.z, 0.516))
    for (const q of locations) min = Math.min(min, Math.hypot(a.x - q.x, a.z - q.z))
    locations.push(a)
    walks++
  }
}
assert(min > 0.85)
let seated = 0,
  found = new Set(),
  people = 0,
  paired = 10,
  overlap = new Set()
for (let i = 0; i < 260; i++) {
  const coords = []
  marketGuests(
    at(x, z),
    i * 0.406,
    {
      place(_, a, b, t, id, dir, speed, pose) {
        if (pose.aboard) seated++
        else if (blocked(a, b, 0.219)) overlap.add(pose.shop)
        for (const [qx, qz] of coords) paired = Math.min(paired, Math.hypot(a - qx, b - qz))
        coords.push([a, b])
        people++
      },
    },
    false,
  )
  assert.equal(coords.length, 36)
}
for (let i = -700; i < 700; i += 9)
  for (let k = -660; k < 660; k += 9) {
    const p = at(x + i / 100, z + k / 100)
    if (blocked(p.x, p.z)) continue
    const q = marketSeat(p)
    if (q && !found.has(q.c.x)) {
      const origin = [p.x, p.y, p.z]
      found.add(q.c.x)
      assert(takeSeat(p))
      for (let i = 0; i < 60; i++) sitting(p, 1 / 60)
      assert.equal(p.x, q.c.x)
      assert.equal(p.z, q.c.z)
      assert(p.cafeSeat.spot.market)
      standUp(p)
      assert.deepEqual([p.x, p.y, p.z], origin)
    }
  }
console.log({
  aisle,
  stands: stands.length,
  walks,
  people,
  seated,
  chairs: found.size,
  overlap: [...overlap],
  min,
  paired,
})
assert.equal(found.size, 4)
assert.equal(overlap.size, 0)
assert(paired >= 0.581)
