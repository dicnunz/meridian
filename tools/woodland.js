import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { ground, woods, setHeightMap, lane, Z, X, shift } from '../src/land.js'
import { species, region, colonies } from '../src/floorPlant.js'
import { paths, nearestPath, alongTrail, alder } from '../src/alder.js'
import { unpack } from '../src/packed.js'
const assets = unpack(readFileSync('assets/woodland.dat'), species)
let detailed = 0,
  simple = 0
for (const q of assets) {
  assert.equal(q.near + q.low, q.indices.length)
  assert(q.indices.every((n) => n < q.positions.length / 3))
  assert.equal(q.indices.length % 3, 0)
  assert(q.dims.every((d) => d > 0 && d < 2))
  assert(q.positions.every(Number.isFinite))
  detailed += q.near / 3
  simple += q.low / 3
}
setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const counts = species.map(() => 0)
let replay = 0,
  nearest = 1e5,
  side = 1e5
const examined = new Set()
function tile(x, z) {
  const i = Math.floor(x / region),
    j = Math.floor(z / region)
  const id = i * 32768 + j
  if (examined.has(id)) return
  examined.add(id)
  const list = colonies(i, j)
  if (list.length && replay < 237) {
    assert.deepEqual(list, colonies(i, j))
    replay++
  }
  for (const q of list) {
    assert(q.size > 0 && q.near > 1 && q.near < q.far)
    assert(Math.abs(q.co * q.co + q.si * q.si - 1) < 0.0001)
    assert(q.vibrance > 0.35 && q.vibrance < 2.42)
    const h = ground(q.x, q.z)
    assert(h >= 1.72 && q.y < h)
    assert(h - q.y < 0.101)
    const road = Math.min(Math.abs(lane(q.x, q.z)), Math.abs(q.z - Z * Math.round(q.z / Z)))
    assert(road > 6.51)
    const edge = nearestPath(q.x, q.z)
    if (edge) {
      nearest = Math.min(nearest, edge.distance)
      if ([0, 1, 9].includes(q.id)) side = Math.min(side, edge.edge)
      assert(edge.distance > 0.61)
    }
    counts[q.id]++
  }
}
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    const z = j * Z + 345.72
    tile(i * X + shift(z) + 127.41, z)
  }
for (const path of paths)
  for (let d = 0; d < path.length; d += 3.4) {
    const q = alongTrail(path.index, d)
    for (const u of [-5, 0, 5]) tile(q.x + q.v * u, q.z - q.u * u)
  }
assert(counts.every((c) => c > 19))
assert.equal(replay, 237)
console.log({
  count: examined.size,
  plants: counts.reduce((a, b) => a + b),
  counts,
  detailed,
  simple,
  nearest,
  side,
  replay,
})
