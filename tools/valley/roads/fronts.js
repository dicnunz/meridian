// Check the compact survey, rendered lot, house collider, planted
// garden, unblocked entrance and both sides of the hoop from one address.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { C, X, Z, setHeightMap, raw, ground, urban, shift } from '../../../src/land.js'
import { address, plotSide, entrance, garden } from '../../../src/parcels.js'
import { houseAt } from '../../../src/residence.js'
import { surveyBlocks } from '../../../src/district.js'
import { roadBook } from '../../../src/roads/book.js'
import { streets } from '../../../src/roads/state.js'
import { closest, distance } from '../../../src/roads/tiles.js'
import { through, spineX } from '../../../src/roads/verge.js'
const { abs, max, min } = Math
setHeightMap(surveyImage().rgba)
const net = streets(),
  towns = roadBook(net, surveyBlocks())
let count = 0,
  duo = 0,
  city = 0,
  alcove = 0,
  toe = 0,
  offset = 0,
  slope = 0,
  cut = 0,
  unrouted = 0,
  conflict = 0,
  far = 0,
  wide = 0,
  steep = 0
const bad = []
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    const top = 16 * (i + 32) + 32768 * (j + 32)
    const row = (k) => 4 * (top + (k & 15) + (k >> 4) * 2048)
    assert.equal(towns[row(136)], urban(i, j) ? 255 : 0)
    for (let k = -16; k <= 16; k++)
      if (k)
        for (let side of [-1, 1]) {
          const q = address(i, j, k, side)
          const slot = abs(k) - 1 + (k < 0 ? 16 : 0)
          const left = row(slot),
            right = row(slot + 32),
            at = side > 0 ? right : left
          assert.equal(towns[at + 3], q?.style || 0)
          if (!q) continue
          const { x, z } = q
          assert.equal(z, j * Z + 44 * k + (towns[at + 2] - 128) / 16)
          const u = i * X + (towns[left] + towns[right] * 256 - 32768) / 64
          assert.equal(x, u + side * (20 + towns[at + 1] / 8))
          assert(entrance(u + side * 7.44, z))
          assert(garden(x, z))
          const house = houseAt(x, z)
          assert(house && house.side === side)
          for (let n of [-C, C]) {
            assert.equal(houseAt(x + n, z)?.id, house.id)
            assert(abs(plotSide(x + n, z, i + Math.sign(n) * 64, j, k) - side * q.depth) < 0.00001)
          }
          const street = through(net, i, z)
          assert(street)
          const mouth = spineX(i, z)
          const gap = abs(mouth - u)
          toe = max(toe, gap)
          if (!entrance(mouth + side * 9.6, z)) unrouted++
          if (!closest(net, u + side * 7.44, z, 12)) conflict++
          offset = max(offset, abs(u - i * X - shift(z)))
          cut = max(cut, abs(raw(x, z) - ground(x, z)))
          if (cut > 0 && abs(raw(x, z) - ground(x, z)) > 0.004 && bad.length < 4) bad.push([i, j, k, side])
          for (let dx of [-8.4, 0, 8.4])
            for (let dz of [-5.61, 0, 5.61]) {
              let h = ground(x + dx, z + dz)
              slope = max(slope, abs(h - ground(x, z)))
              if (abs(h - ground(x, z)) > 0.1) steep++
            }
          if (distance(net, x, z, 21) < 20) throw Error('drive clearance')
          if (urban(i, j)) city++
          if (side === 1 && address(i, j, k, -1)) duo++
          if (abs(u - i * X - shift(z)) > 70) far++
          if (q.style % 3 === 1) alcove++
          wide = max(wide, abs(x - i * X - shift(z)))
          count++
        }
  }
console.log({
  count,
  duo,
  city,
  alcove,
  far,
  offset,
  wide,
  slope,
  steep,
  cut,
  toe,
  unrouted,
  conflict,
  bad,
})
if (process.argv.includes('--strict')) {
  assert(count > 30000 && far > 1000)
  assert(toe < 3.16 && !unrouted && !conflict)
  assert(cut < 0.004 && slope < 0.11)
}
