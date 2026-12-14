import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { approaches } from '../src/borough/shops/approach.js'
import { shops } from '../src/borough/shops/decorate.js'
import { surveyRoom } from '../src/borough/shops/fitting.js'
import * as J from '../src/borough/shops/joinery.js'
import * as lamps from '../src/borough/shops/brackets.js'
import { Batch } from '../src/batch.js'
import { setHeightMap } from '../src/land.js'
const { sin, cos, abs, min, max } = Math
setHeightMap(readFileSync(process.argv[2]))
const { stock, blocks } = titles()
for (let b of blocks) skin(b)
const ground = shops(stock)
const doors = (ground.doors = approaches(stock))
let rows = { ...J.carveDoors(ground), ...lamps.addLights(ground) }
let budget = {},
  parts = 0
for (let key of Object.keys(rows)) {
  const group = rows[key]
  let faces = []
  for (let k = 2; k >= 0; k--) {
    let B = new Batch(true)
    const builder = J[key] || lamps[key]
    builder(B, k)
    const geometry = B.build()
    geometry.computeBoundingBox()
    assert(B.p.every(Number.isFinite) && B.c.every(Number.isFinite) && B.st.every(Number.isFinite))
    if (key === 'pairs' || key === 'leafGlass') {
      // No face may straddle the parting line. Each vertex uses
      // the sign of its x coordinate to select one pivot.
      for (let j = 0; j < B.p.length; j += 12) {
        let u = 0
        for (let i = 0; i < 4; i++) u += Math.sign(B.p[j + i * 3])
        assert(abs(u) === 4)
      }
    }
    faces.push(B.i.length / 3)
  }
  assert(faces[0] >= faces[1] && faces[1] >= faces[2] && faces[2] >= 2)
  parts += group.length
  for (let a of group) assert(a.length === 12 && a.every(Number.isFinite))
  budget[key] = [group.length, faces.join('/')]
}
console.table(budget)
assert.equal(rows.pairs.length, 939)
assert.deepEqual(rows.pairs, rows.leafGlass)
assert.deepEqual(rows.lobbyGlass, rows.flats)
assert.equal(rows.reveal.length + rows.shutter.length, stock.length)
let clearWidth = 100,
  lowest = 100,
  poses = 0
for (let row of rows.pairs) {
  const [x, y, z, yaw, w, h, , k, tile] = row
  const b = ground.list[tile].block
  const room = surveyRoom(b)
  assert.equal(k, -71)
  const e = doors.lookup.get(b.id)
  if (ground.list[tile].soffit) assert(h * 1.046 + 0.018 < ground.list[tile].soffit)
  assert.equal(w, e.width)
  assert.equal(h, e.height)
  assert.equal(yaw, e.yaw)
  assert(abs(x - room.point[0]) < 0.001 && abs(z - room.point[1]) < 0.001)
  // At 90 degrees the pull bars should still leave sufficient room
  // for walking and the reverse side should stay within the room.
  const throat = w * 0.982 - 2 * (0.209 - 0.02)
  clearWidth = min(clearWidth, throat)
  lowest = min(lowest, h * 0.973)
  assert(throat > 0.764 && h > 2.198)
  for (let n = 0; n <= 30; n++) {
    const theta = (n / 30) * 1.586
    for (let x of [-0.491 * w, 0.001 * w, 0.009 * w])
      for (let z of [-0.053, 0.189]) {
        const point = 0.491 * w + x * cos(theta) - z * sin(theta)
        assert(point <= room.w * 0.5 - abs(room.near) + 0.001)
        poses++
      }
  }
}
console.log({ parts, clearWidth, lowest, poses })
assert(rows.porchLamp.length + rows.pillarLamp.length > 1000)
