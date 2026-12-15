// Verify that each landmark has all three representations, that no
// resident loses a garden, and that a trip around the hoop comes back
// to the same skyline. Includes real vertex buffers for the tower tops.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { C, ground, setHeightMap, blocksOf, urban } from '../src/land.js'
import { premise } from '../src/cityPlans.js'
import { Batch } from '../src/batch.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { crests, capital, capitals, profile, shadowHeight } from '../src/downtown/capitals.js'
const { min, max, abs } = Math
setHeightMap(readFileSync(process.argv[2]))
let count = 0,
  towns = 0,
  occupied = 0,
  dials = 0,
  reach = 0,
  detail = 0,
  low = 0,
  largest = 0
const pieces = capitals.map(() => 0)
const style = capitals.map(() => 0)
for (let i = -32; i <= 31; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    const fields = blocksOf(i, j)
    const tops = crests(fields, i, j)
    towns++
    const mirror = i < 0 ? i + 64 : i - 64
    const others = [...crests(blocksOf(mirror, j), mirror, j).values()]
    assert.equal(tops.size, others.length)
    assert(tops.size <= 3)
    if (tops.size) occupied++
    let index = 0
    for (let [plot, c] of tops) {
      const other = others[index++]
      assert.equal(other.key, c.key)
      assert.equal(other.family, c.family)
      assert(abs(abs(c.x - other.x) - C) < 1e-6)
      assert(abs(c.y - other.y) < 0.001)
      assert(abs(c.y + 4 - ground(plot.a, plot.b) - plot.h) < 1e-5)
      assert(!premise(i, j, c.u, c.v)?.lift)
      assert(c.gain >= shadowHeight(plot, c))
      assert(shadowHeight(plot, c) > plot.h + 9)
      assert(shadowHeight(plot, c) <= 248)
      assert(profile(c) + c.y < 992)
      count++
      style[c.family]++
      const peak = []
      for (let l of [0, 1, 2]) {
        const shape = new Batch(l === 2)
        capital(shape, c, l)
        let roofs = -100,
          down = 1e4,
          clock = 0
        for (let k = 0; k < shape.p.length; k += 3) {
          let x = shape.p[k] - c.x,
            y = shape.p[k + 1] - c.y,
            z = shape.p[k + 2] - c.z
          assert(abs(x) < 21 && abs(z) < 21 && abs(y) < 140)
          roofs = max(roofs, y)
          down = min(down, y)
        }
        for (let k = 3; k < shape.c.length; k += 4) {
          if (shape.c[k] === 565) clock++
        }
        assert.equal(clock, c.family === 3 ? 16 : 0)
        if (l === 2) dials += clock / 4
        assert(roofs > c.height && abs(roofs - profile(c)) < 0.47)
        assert(down < 0 && down > -10)
        const packageData = loadCargo([[shape.build(), null, 'tower']])
        const [[geometry]] = unloadCargo(packageData.shipment)
        assert(geometry.boundingSphere.radius > 10)
        assert.equal(geometry.getAttribute('position').count, shape.p.length / 3)
        for (let attribute of Object.values(geometry.attributes))
          assert(attribute.array.every(Number.isFinite))
        assert(geometry.index.array.every((v) => v < shape.p.length / 3))
        if (l === 0) low += shape.p.length / 12
        if (l === 2) {
          const q = shape.p.length / 12
          pieces[c.family] += q
          detail += q
          largest = max(largest, q)
        }
        peak.push(roofs)
      }
      assert(max(...peak) - min(...peak) < 0.25)
      reach = max(reach, peak[0] + plot.h - 4)
    }
  }
console.log({ towns, occupied, count, style, dials, reach, detail, pieces, largest, low })
assert(count > 625 && occupied > 327 && detail > low && style.every((n) => n > 60))
