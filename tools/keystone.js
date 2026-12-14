import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { BufferGeometry } from 'three'
import { setHeightMap } from '../src/land.js'
import { canopyModel } from '../src/borough/exchange.js'
import { skin } from '../src/borough/bond.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { readDeeds } from '../src/borough/titles.js'
import { receiveExposure } from '../src/borough/enclosure.js'
import { entranceDimensions } from '../src/borough/shops/approach.js'
import { orders } from '../src/borough/orders.js'
import { cityShell, setbacks } from '../src/borough/builders.js'
setHeightMap(readFileSync(process.argv[2]))
console.time('Cut stone')
const blocks = cityShell()
console.timeEnd('Cut stone')
const { bytes, shipment, transfer } = loadCargo(blocks)
const delivery = unloadCargo(structuredClone(shipment, { transfer }))
const { deeds, horizon, illumination } = delivery[0][0].userData
const collection = readDeeds(deeds)
for (let block of collection.blocks) skin(block)
const { stock } = collection
receiveExposure(stock, illumination)
assert.equal(horizon.length, 2048 * 1536)
let cells = 0,
  sky = 0,
  front = 0,
  dim = 0,
  panes = 0,
  closed = 0,
  doors = 0,
  exposed = 0,
  retail = 0,
  storeys = 0
for (let y of horizon)
  if (y !== 0) {
    cells++
    if (y > 159) sky++
  }
for (let b of stock) {
  assert(b.top > b.base && b.levels >= 1)
  assert(b.facade.entrance >= 0)
  assert(setbacks(b).at(-1)[0] === b.levels - 1)
  storeys += b.levels
  for (let q of b.shape) {
    assert(q.exposure.length === 6)
    for (let e of q.exposure) assert(e >= 0 && e <= 1)
    if (q.front) {
      front++
      dim += q.exposure[0]
      exposed += q.exposure[5]
    }
    assert(q.bays > 0 && q.n > 0 && q.shopWidth > 0 && q.bayWidth > 0)
    if (q.market) retail++
    if (q.blind > 0) closed++
    if (q.entrance >= 0) doors++
  }
}
// Test the actual transferred mesh. Each negative code identifies one
// lifting jamb vertex. No shop may open a neighbouring span by mistake.
const wall = delivery[0][0].attributes
const shape = []
for (let i = 0; i < wall.pitch.count; i++)
  if (wall.pitch.getW(i) < 0) {
    const x = wall.position.getX(i),
      z = wall.position.getZ(i)
    assert.equal(wall.uv.getY(i), 0)
    shape.push([x, z, i])
  }
const pairOf = new Set()
let gap = 0,
  doorsOpened = 0
for (let b of stock)
  if (b.facade.market) {
    const e = entranceDimensions(b)
    let n = 0
    const centre = [Math.fround(e.x), Math.fround(e.z)]
    const radius2 = Math.fround((e.width * 0.496) ** 2)
    for (let [x, z, id] of shape) {
      const residual = Math.abs((x - centre[0]) ** 2 + (z - centre[1]) ** 2 - radius2)
      if (residual >= 0.0011) continue
      gap = Math.max(gap, residual)
      assert(Math.abs((x - e.x) * e.s + (z - e.z) * e.c) < 0.0005)
      assert(!pairOf.has(id))
      pairOf.add(id)
      n++
    }
    assert.equal(n, 2)
    doorsOpened++
  }
assert.equal(doorsOpened, 939)
assert.equal(pairOf.size, shape.length)
console.log({ doorsOpened, vertices: shape.length, gap })
let triangles = 0,
  vertices = 0,
  bad = 0,
  vertical = 0,
  upper = 0,
  flats = 0
const patterns = new Set()
for (let [g, , tag] of delivery) {
  assert(g instanceof BufferGeometry)
  const { position, uv, pitch, paint } = g.attributes
  for (let attr of Object.values(g.attributes)) {
    assert.equal(position.count, attr.count)
    if (attr.array instanceof Float32Array) for (let f of attr.array) assert(isFinite(f))
  }
  const index = g.index.array
  let p = position.array
  triangles += index.length / 3
  vertices += position.count
  for (let i = 0; i < index.length;) {
    let a = index[i++],
      b = index[i++],
      c = index[i++]
    let k = paint.array[4 * a + 3]
    for (let o of [a, b, c]) {
      assert(o < position.count)
      assert(paint.array[o * 4 + 3] === k)
    }
    patterns.add(k)
    let dx = p[b * 3] - p[a * 3],
      dy = p[b * 3 + 1] - p[a * 3 + 1],
      dz = p[b * 3 + 2] - p[a * 3 + 2]
    const px = p[c * 3] - p[a * 3],
      py = p[c * 3 + 1] - p[a * 3 + 1],
      pz = p[c * 3 + 2] - p[a * 3 + 2]
    const nx = dy * pz - dz * py,
      ny = dz * px - dx * pz,
      nz = dx * py - dy * px
    const area = Math.hypot(nx, ny, nz) * 0.5
    if (area < 1e-6) bad++
    if (k < 48) {
      vertical++
      assert(Math.abs(ny) < 0.0001)
      assert(pitch.array[a * 4] > 0 && pitch.array[a * 4 + 1] > 0)
      const u = uv.array
      const x0 = u[a * 2],
        y0 = u[a * 2 + 1]
      const bays = (u[b * 2] - x0) * (u[c * 2 + 1] - y0) - (u[c * 2] - x0) * (u[b * 2 + 1] - y0)
      assert(bays > 0)
      const w = pitch.array[a * 4] / 256,
        h = pitch.array[a * 4 + 1] / 256
      if (orders[k][1] > 0) panes += bays * 0.5
      assert(Math.abs((2 * area) / (w * h * bays) - 1) < 0.012)
    } else if (k === 51 || k === 52) {
      flats++
      if (ny > 0) upper++
    }
  }
  assert(g.userData.plat.length > 0 && g.userData.plat.at(-1) === g.index.count)
}
console.log({
  triangles,
  vertices,
  bad,
  panes,
  bytes,
  vertical,
  upper,
  flats,
  cells,
  sky,
  front,
  groundExposure: dim / front,
  roofExposure: exposed / front,
  closed,
  retail,
  doors,
  storeys,
  patterns: patterns.size,
})
assert.equal(doors, stock.length)
assert(exposed > dim && panes > 90000 && cells > 340000 && sky > 60)
assert.equal(upper, flats)
assert.equal(bad, 0)

const exchange = canopyModel()
exchange.computeBoundingBox()
const { min: bl, max: tr } = exchange.boundingBox
console.log('Outer silhouette', exchange.index.count / 3, exchange.boundingBox)
assert(bl.z < -48 && bl.x < -27.1 && tr.z > 48 && tr.x > 27.1)
assert(tr.y > 71.91 && tr.y < 72.15)
assert(exchange.index.count / 3 < 3200)
