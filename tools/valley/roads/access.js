// Survey existing fixed addresses in the new network, not the input.
// A centreline can be continuous and still strand an entrance when a
// legacy road has been replaced by a fillet, an oblique or a spur.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { X, Z, shift, nodeKey } from '../../../src/roads/frame.js'
import { readNetwork } from '../../../src/roads/chain.js'
import { buildTiles, distance } from '../../../src/roads/tiles.js'
import { links, harbour } from '../../../src/cays/book.js'
import { terraces } from '../../../src/viaduct.js'
import { calls } from '../../../src/parkway/plans.js'
import { suburbs } from '../../../src/counties/form.js'
import { hamlet } from '../../../src/mill/plan.js'
import { urban } from '../../../src/land.js'
import { initialise } from './basins.js'
initialise()
const net = buildTiles(readNetwork(JSON.parse(readFileSync(process.argv[2] || 'qa/works/tmp/net.json'))))
const records = {},
  failures = []
let checked = 0,
  cities = 0,
  villages = 0,
  quarters = 0
function check(type, x, z) {
  const d = distance(net, x, z)
  const r = (records[type] ||= { tests: 0, peak: 0, failed: 0 })
  checked++
  r.tests++
  if (d > r.peak) r.peak = d
  if (d > 0.012) {
    if (!r.failed) failures.push({ type, x, z, d })
    r.failed++
  }
}
for (const q of links)
  if (q.outer) check('ferries', q.x + harbour.x, harbour.z + (q.outer < 0 ? -797 : 765.5))
for (const t of terraces) check('lifts', t.x, t.z - 320)
for (const r of calls)
  for (let p = -180; p <= 180; p += 1.2) {
    const x = r.axis ? r.i * X + shift(r.z + p) : r.x + p
    const z = r.axis ? r.z + p : r.z
    check('lanes', x, z)
  }
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    const node = net.nodes[nodeKey(i, j)],
      z = j * Z,
      x = i * X + shift(z)
    const city = urban(i, j)
    const mill = hamlet(i, j)
    assert.equal(!!city, !!(node?.flags & 1))
    assert.equal(!!mill, !!(node?.flags & 2))
    if (mill) {
      villages++
      for (let s = -mill.half; s <= mill.half; s += 1) check('mill', mill.mx + s, z)
    }
    if (!city) continue
    cities++
    assert.equal(node.arms.length, 4)
    const q = suburbs(i, j)?.q
    if (q) quarters += q.length
    const width = [352, 352],
      depth = [308, 308]
    for (const d of q || []) {
      width[+(d.a > 0)] = Math.max(width[+(d.a > 0)], d.w)
      depth[+(d.b > 0)] = Math.max(depth[+(d.b > 0)], d.h)
    }
    for (let u = -width[0]; u <= width[1]; u += 2) check('cityEW', x + u, z)
    for (let u = -depth[0]; u <= depth[1]; u += 2) check('cityNS', i * X + shift(z + u), z + u)
  }
console.log({ checked, cities, villages, quarters, records, failures })
assert.equal(cities, 368)
assert.equal(villages, 602)
assert.equal(Object.keys(records).length, 6)
assert.deepEqual(failures, [])
