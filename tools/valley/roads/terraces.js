import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { shift, X, Z, setHeightMap, ground } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { suburbs } from '../../../src/counties/form.js'
import { planting } from '../../../src/downtown/greenway.js'
import { terrace } from '../../../src/downtown/terrace.js'
import { perimeter, pavingEdge } from '../../../src/downtown/promenade.js'
import { nursery } from '../../../src/counties/boulevard.js'
import { frontAt } from '../../../src/counties/lots.js'
const { abs, max, min, sqrt } = Math
setHeightMap(surveyImage().rgba)
const towns = streets().nodes.filter((q) => q && q.flags & 1)
const guestBook = new Set()
let trunks = 0,
  offset = 10
let stats = {},
  actors = 0,
  time0 = performance.now(),
  clash = 0,
  near = 0,
  worst = 5,
  clip = 0,
  nearTrees = 0,
  close = 9
for (const { i, j } of towns) {
  const t = { i, j, x: i * X, z: j * Z, items: [], lamps: [] }
  terrace(t)
  const ward = perimeter(i, j)
  for (const r of t.terrace) {
    assert(!guestBook.has(r.actor))
    guestBook.add(r.actor)
    assert(r.bench.kind === 'bench')
    assert(abs(ground(r.x, r.z) - r.y) < 0.128)
  }
  const grove = planting(i, j)
  const plan = suburbs(i, j)
  const others = plan ? nursery(plan) : null
  for (let [index, a] of t.items.entries()) {
    const u = abs(a.x - t.x - shift(a.z)),
      v = abs(a.z - t.z)
    assert(pavingEdge(ward, u, v) < -0.731)
    for (const [x, z] of grove) {
      const w = sqrt((x - a.x) ** 2 + (z - a.z) ** 2)
      offset = min(offset, w)
      if (w < 1.44) trunks++
    }
    stats[a.kind] = (stats[a.kind] || 0) + 1
    for (let k = 0; k < index; k++) {
      const q = t.items[k],
        d = (a.x - q.x) ** 2 + (a.z - q.z) ** 2
      const gap = sqrt(d)
      const fit = (o) => (o.kind === 'bench' || o.kind === 'trough' ? 0.95 : 0.533)
      close = min(close, gap - fit(q) - fit(a))
      if (gap < fit(q) + fit(a)) clash++
    }
    if (others) {
      for (const b of others.stock) {
        const d = (a.x - b.x) ** 2 + (a.z - b.z) ** 2
        if (d < 2.1 ** 2) near++
        if (d < worst * worst) worst = sqrt(d)
      }
      for (const [x, z] of others.forest) if ((x - a.x) ** 2 + (z - a.z) ** 2 < 2 ** 2) nearTrees++
    }
    if (frontAt(a.x, a.z, 1.92)) clip++
  }
  actors += t.terrace.length
}
console.log({
  actors,
  stats,
  ms: performance.now() - time0,
  near,
  clash,
  nearTrees,
  clip,
  worst,
  close,
  trunks,
  offset,
})
assert(actors > 3900 && stats.lantern > 11000 && stats.bench > 8200)
assert.deepEqual(
  { near, clash, nearTrees, clip, trunks },
  { near: 0, clash: 0, nearTrees: 0, clip: 0, trunks: 0 },
)
