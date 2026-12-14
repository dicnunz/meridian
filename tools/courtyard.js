import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { cityNetwork } from '../src/borough/network.js'
import { groundworks, plotRing, groundFill } from '../src/borough/courts.js'
import { pavingGrid, tiles } from '../src/borough/feet.js'
import { area, contains, cross, sub } from '../src/borough/axis.js'
import { circuit, atRail } from '../src/borough/line.js'
import { crown } from '../src/borough/embedded.js'
setHeightMap(readFileSync(process.argv[2]))
const city = cityNetwork()
const g = groundworks(city),
  height = tiles(g, pavingGrid(g))
const p = g.attributes.position,
  t = g.attributes.civil,
  idx = g.index.array
let bad = 0,
  maxDrift = 0,
  queried = 0,
  low = 0,
  high = 0,
  water = 0,
  plots = 0,
  holes = 0,
  rail = 0
const plan = new Float64Array(city.faces.length)
const point = (i) => [p.getX(i), p.getZ(i)]
for (let i = 0; i < idx.length; i += 3) {
  let a = point(idx[i]),
    b = point(idx[i + 1]),
    c = point(idx[i + 2])
  let n = t.getW(idx[i])
  const d = cross(sub(c, a), sub(b, a)) * 0.5
  if (d < -0.00001 && bad++ < 3) console.log('inverted', n, d, a, b, c)
  plan[n] += d
}
for (let f of city.faces) {
  if (f.outer) continue
  plots++
  const ring = plotRing(f)
  if (Math.abs(plan[f.index] - area(ring)) > 0.09) console.log('off', f.index, plan[f.index] - area(ring))
  maxDrift = Math.max(maxDrift, Math.abs(plan[f.index] - area(ring)))
  const [u, v, U, V] = f.box
  for (let x = u + 0.272; x < U; x += 2.551)
    for (let z = v + 0.371; z < V; z += 2.221) {
      if (!contains(ring, [x, z])) continue
      let h = height(x, z)
      queried++
      if (h < 0) {
        holes++
        console.log('hole', f.index, x, z)
        continue
      }
      const y = groundFill(f, x, z)
      low = Math.min(low, h - y)
      high = Math.max(high, h - y)
      water += h < 1
    }
}
for (let i = 68.21; i < circuit - 68.21; i += 0.371) {
  for (let w of [-0.731, 0.731, 0]) {
    let a = atRail(i, w)
    let off = height(...a.p) - crown(a.p)
    if (off > 0) rail++
  }
}
console.log({ plots, triangles: idx.length / 3, bad, maxDrift, queried, holes, low, high, water, rail })
assert.equal(bad + holes + water + rail, 0)
assert(maxDrift < 0.11 && low > -0.046 && high < 0.046 && queried > 300000)
