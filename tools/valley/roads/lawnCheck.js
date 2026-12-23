// Test actual street pages at the addresses used by the verge cache.
// Advance the local map by 38 m halfway through a garden and check
// that a clump cannot change side or grow through a visible threshold.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { ground, setHeightMap, roadGap, rng, X, Z } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { contact } from '../../../src/batch.js'
import { gardenAt, onLawn, meadowAt, villageSole } from '../../../src/mill/sward.js'
import { hamlet } from '../../../src/mill/plan.js'
import { dressTile, tileWidth } from '../../../src/counties/dress.js'
import { flatten } from '../../../src/counties/underfoot.js'
import { lay, pull, underShoe } from '../../../src/counties/soles.js'
const { abs, floor, round } = Math
setHeightMap(surveyImage().rgba)
streets()
const villages = []
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    const v = hamlet(i, j)
    if (v) villages.push(v)
  }
const stats = { towns: 0, tiles: 0, plots: 0, tried: 0, roots: 0, paved: 0 }
const faults = {},
  examples = []
const skip = process.argv.includes('--all') ? 1 : process.argv.includes('--short') ? 59 : 11
for (const [k, plan] of villages.entries()) {
  if (k % skip && !(plan.i === -7 && plan.j === -8)) continue
  const { i, j } = plan
  const r = rng(48763637 + k * 17)
  const x = 38 * round((plan.mx + (r() - 0.5) * plan.half) / 38)
  const z = 38 * round((plan.z + (r() - 0.5) * 88) / 38)
  const a = floor((x - i * X) / tileWidth),
    b = floor((z - j * Z) / tileWidth)
  const plots = [],
    paving = [],
    bounds = []
  for (let da = -1; da <= 1; da++)
    for (let db = -1; db <= 1; db++) {
      const parts = dressTile(i, j, a + da, b + db, 0)
      if (parts.length) stats.tiles++
      for (const [g, , name] of parts) {
        if (g.userData.lawn) plots.push(g.userData.lawn)
        if (name === 'flagstones') {
          lay(g)
          paving.push(g)
        }
        for (const box of g.userData.bounds || []) bounds.push(box)
      }
    }
  const shifted = (u, v) => {
    const pixels = new Uint8Array(385 * 385)
    flatten(plots, u, v, pixels)
    return { x: u, z: v, pixels }
  }
  const page = shifted(x, z)
  const other = shifted(x + 38, z - 38)
  stats.towns++
  for (let tx = floor(x / 4) - 9; tx <= floor(x / 4) + 9; tx++)
    for (let tz = floor(z / 4) - 9; tz <= floor(z / 4) + 9; tz++) {
      const cx = tx * 4 + 2,
        cz = tz * 4 + 2
      const test = gardenAt(cx, cz)
      if (!test) continue
      const publicWay = meadowAt(cx, cz)
      stats.plots++
      const near = bounds.filter(
        (q) => abs(q[0] - cx) < 4 + q[3] + q[5] && abs(q[2] - cz) < 4 + q[3] + q[5],
      )
      for (let h = 0; h < 167; h++) {
        const u = 4 * (tx + r()),
          v = 4 * (tz + r())
        const rate = test(u, v)
        if (!rate || publicWay?.(u, v) != null || roadGap(u, v) < 5.63) continue
        stats.tried++
        function problem(key, detail) {
          const hits = (faults[key] = (faults[key] || 0) + 1)
          if (hits <= 2) examples.push([key, i, j, u, v, detail])
        }
        const blocked = !onLawn(page, u, v)
        const stone = underShoe(u, v, -1e5) > -1e4
        if (stone) stats.paved++
        if (blocked === onLawn(other, u, v)) problem('relocated', rate)
        if (blocked) continue
        stats.roots++
        if (stone) problem('on paving', rate)
        if (villageSole(u, v) === 'gravel') problem('on path', rate)
        const y = ground(u, v)
        for (const q of near) if (contact(q, u, v, 0.051) && q[1] - q[4] < y + 0.189) problem('block', q)
        for (let [x, z] of [
          [-0.14, 0],
          [0.14, 0],
          [0, -0.14],
          [0, 0.14],
        ]) {
          if (underShoe(u + x, v + z, -1e5) > -1e4) problem('edge', rate)
        }
      }
    }
  for (const g of paving) pull(g)
  if (stats.towns % 50 === 0) console.log(stats.towns, stats.roots)
}
console.log(stats, faults, examples)
assert(stats.tried > stats.roots && stats.roots > 1000 && stats.paved > 0)
assert.equal(Object.keys(faults).length, 0)
