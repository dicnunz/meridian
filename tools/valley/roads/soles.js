// Check what the player, a pedestrian and a wheel feel against the exact
// vertices the streamer receives, both before and after visibility edits.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, pavementHeight, floor } from '../../../src/land.js'
import { C } from '../../../src/roads/frame.js'
import { streets } from '../../../src/roads/state.js'
import { dressTile, tileWidth } from '../../../src/counties/dress.js'
import { lay, pull, underShoe } from '../../../src/counties/soles.js'
import { center } from '../../../src/downtown/blocks.js'
import { corners } from '../../../src/downtown/corners.js'
import { promenades } from '../../../src/downtown/walkway.js'
const { min, max, abs } = Math
setHeightMap(surveyImage().rgba)
streets()
const cases = [
  [14, -29],
  [26, -7],
  [-32, -30],
  [32, 20],
  [31, -24],
]
const errors = []
const tag = new Set()
let tiles = 0,
  maxTiles = 0,
  spans = 0,
  seams = 0,
  samples = 0,
  wheels = 0,
  seamLoss = 0
let obscured = 0,
  down = 0,
  deepest = 0,
  foot = 0,
  tested = 0,
  delta = 0
let longest = 0,
  total = 0
const flag = (...e) => {
  if (errors.length < 6) errors.push(e)
}
for (const [i, j] of cases) {
  const core = center(i, j)
  assert(core)
  const set = new Set([...corners(core, tileWidth).keys(), ...promenades(core, tileWidth).keys()])
  const live = []
  for (const key of set) {
    const b = Math.round(key / 64)
    const parts = dressTile(i, j, key - b * 64, b, 0)
    for (const [g, , kind] of parts)
      if (kind === 'flagstones') {
        live.push(g)
        const t = performance.now()
        lay(g)
        const dt = performance.now() - t
        total += dt
        longest = max(longest, dt)
        lay(g)
        tiles++
      }
  }
  maxTiles = max(maxTiles, live.length)
  for (const g of live) {
    const verts = g.attributes.position.array,
      style = g.attributes.stone.array
    const idx = g.index.array
    g.setDrawRange(0, 0)
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 3,
        b = idx[k + 1] * 3,
        c = idx[k + 2] * 3
      const m = style[4 * idx[k] + 3]
      tag.add(m)
      if (
        abs(
          (verts[b] - verts[a]) * (verts[c + 2] - verts[a + 2]) -
            (verts[c] - verts[a]) * (verts[b + 2] - verts[a + 2]),
        ) < 1e-7
      )
        continue
      spans++
      const u = k % 12 < 6 ? 0.15 : 0.56,
        v = 0.271
      const axis = (l) => (1 - u - v) * verts[a + l] + u * verts[b + l] + v * verts[c + l]
      const x = axis(0),
        y = axis(1),
        z = axis(2)
      const hit = underShoe(x, z, -Infinity)
      if (hit - y > 0.002) {
        obscured++
        deepest = max(deepest, hit - y)
      }
      if (!(hit >= y - 0.0001)) {
        down++
        flag('lower', i, j, k, m, x, y, z, hit)
      }
      samples++
      if (abs(i) === 32) {
        const wrapped = underShoe(x - Math.sign(x) * C, z, -Infinity)
        seams++
        if (!(abs(hit - wrapped) < 0.0001)) {
          seamLoss++
          flag('seam', i, j, k, m, x, y, z, hit, wrapped)
        }
      }
      if (k % 21 === 0) {
        const shoe = pavementHeight(x, z)
        tested++
        assert.equal(shoe, max(ground(x, z), hit))
        const tyre = floor(x, z)
        wheels++
        if (!(tyre >= y - 0.0005)) {
          foot++
          delta = max(y - tyre, delta)
          flag('floor', i, j, k, m, x, y, z, tyre)
        }
      }
    }
  }
  for (const g of live) {
    pull(g)
    pull(g)
  }
  for (const g of live) {
    const p = g.attributes.position.array
    for (let k = 0; k < p.length; k += 444) {
      assert.equal(underShoe(p[k], p[k + 2], -232), -232)
    }
  }
}
console.log({
  tiles,
  maxTiles,
  spans,
  seams,
  samples,
  wheels,
  tag: [...tag],
  ms: { total, longest, mean: total / tiles },
  obscured,
  deepest,
  down,
  seamLoss,
  tested,
  foot,
  delta,
  errors,
})
assert(samples > 20000 && seams > 1500 && wheels > 1000)
assert.equal(down + seamLoss + foot, 0)
