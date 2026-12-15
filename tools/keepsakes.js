// Draw every close-up, read every jacket, and test the physical shelf
// inventory with a fresh, full, corrupt and unavailable storage volume.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { approaches } from '../src/borough/shops/approach.js'
import { shops } from '../src/borough/shops/decorate.js'
import { carveDoors } from '../src/borough/shops/joinery.js'
import { assembleSteps } from '../src/borough/shops/treads.js'
import { setHeightMap } from '../src/land.js'
import { clearance } from '../src/borough/space.js'
import { drawPlan } from '../src/borough/stores/plan.js'
setHeightMap(readFileSync(process.argv[2]))
const { stock, blocks } = titles()
for (let b of blocks) skin(b)
const g = shops(stock)
const m = (g.doors = approaches(stock))
const city = clearance()
for (let b of stock) b.solid = city.prism(b.ring, b.low - 0.483, b.top)
carveDoors(g)
assembleSteps(m.records, city)

import { workroom } from '../src/borough/stores/assembly.js'
import { manifest } from '../src/borough/stores/palette.js'

import { cabinet, capacity, serial } from '../src/borough/stores/cabinet.js'
import { shopList, waypoint } from '../src/borough/stores/directory.js'
import { bindings, token } from '../src/borough/stores/select.js'
import { catalogue } from '../src/borough/stores/wares.js'
import { detailObject } from '../src/borough/stores/macro.js'
import { sampleText } from '../src/borough/stores/excerpts.js'
import { titleOf, byline, annotation } from '../src/borough/stores/ticket.js'
import { bell } from '../src/bell/survey.js'

const directory = shopList(g)
assert.equal(directory.index().length, 939)
const centre = { x: bell.x, z: bell.z }
const found = directory.search(centre, -1, 'gOLden Loom')
assert.equal(found[0].r.name, 'The Golden Loom')
assert.equal(directory.search(centre, 1, 'Golden Loom').length, 0)
const cols = directory.search(centre)
for (let i = 1; i < cols.length; i++) assert.ok(cols[i].d >= cols[i - 1].d)
for (let v of cols) {
  const e = m.lookup.get(v.r.shop),
    p = waypoint(v.r)
  const [x, z] = e.stair.at(0, e.stair.length + 0.439)
  assert.ok(Math.hypot(x + bell.x - p.x, z + bell.z - p.z) < 1e-7)
  assert.ok(p.name && p.kind && Number.isFinite(p.yaw + p.pitch))
}
let maxSize = 0,
  plates = 0,
  triangles = 0,
  entries = 0
for (let kind of Object.keys(catalogue)) {
  const item = detailObject({ kind })
  const geom = item.geometry
  assert.ok(item.width > 0 && item.height > 0 && item.depth > 0 && item.radius > 0)
  assert.equal(geom.index.count % 6, 0)
  for (let a of Object.values(geom.attributes)) {
    assert.ok(a.array.every(Number.isFinite))
    assert.equal(a.count, geom.getAttribute('position').count)
  }
  const tint = geom.getAttribute('tint').array
  for (let variant = 0; variant < 48; variant++) {
    const set = new Set()
    for (let i = 0; i < tint.length; i += 16) {
      if (tint[i + 3] !== 122) continue
      const id = tint[i] + (variant % Math.max(1, tint[i + 1]))
      set.add(tint[i + 2] === 14 ? 64 + Math.floor(id * 0.5) : id)
    }
    plates = Math.max(plates, set.size)
    assert.ok(set.size <= 8)
    const row = { kind, variant }
    assert.ok(titleOf(row) && byline(row) && annotation(row))
    if (['book', 'upright', 'flatBook', 'folio', 'newspaper'].includes(kind))
      assert.ok(sampleText(row).join(' ').length > 75)
  }
  triangles += geom.index.count / 3
  maxSize = Math.max(maxSize, geom.index.count / 3)
  geom.dispose()
  entries++
}
const data = {}
const storage = () => ({ getItem: (k) => data[k], setItem: (k, s) => (data[k] = s) })
const offered = []
const owner = cabinet(directory, storage)
for (let i = 0; i < 12; i++) {
  const { r } = directory.search(centre, i)[0]
  const e = m.lookup.get(r.shop),
    v = g.boxes.get(r.shop)
  const kit = drawPlan(v, e)
  const art = workroom(manifest(kit))
  const n = bindings(
    kit,
    art.parts.map((p) => p[2]),
  )
  const goods = n[kit.counter.id].stock.map((item) => token(kit, item))
  assert.ok(goods.length === 2)
  const a = goods[0]
  offered.push(...goods)
  assert.equal(i, a.trade)
  assert.ok(owner.keep(a))
  assert.equal(owner.total, i + 1)
  assert.equal(owner.count, i + 1)
  assert.ok(owner.keep(a))
  assert.ok(owner.keep({ ...a, on: false, tint: [0.2, 0.33, 0.721] }))
  assert.equal(owner.shelf[owner.find(a)].on, false)
  const v2 = cabinet(directory, storage)
  assert.equal(v2.total, owner.total)
  assert.equal(v2.count, owner.count)
  assert.deepEqual(v2.shelf, owner.shelf)
}
for (let a of offered) assert.ok(owner.keep(a))
assert.equal(owner.count, capacity)
assert.equal(owner.complete, true)
assert.equal(owner.stamps, 4095)
assert.equal(owner.keep({ ...offered[0], kind: 'urn' }), false)
assert.equal(owner.swap(-1, 1), false)
assert.equal(owner.swap(1, 4), true)
assert.deepEqual(cabinet(directory, storage).shelf, owner.shelf)
const v = owner.shelf[3],
  next = owner.shelf[4]
assert.ok(owner.release(v))
assert.equal(owner.find(next), 4)
assert.equal(owner.find(v), -1)
assert.equal(owner.release(v), false)
assert.equal(owner.keep({ ...v, kind: 'constructor' }), false)
assert.equal(owner.keep({ ...v, kind: '__proto__' }), false)
assert.equal(owner.keep({ ...v, shop: 12345 }), false)
assert.equal(owner.keep({ ...v, size: [0, 442, 2] }), false)
assert.equal(owner.keep({ ...v, variant: Infinity }), false)
assert.equal(owner.keep({ ...v, size: [0.289, 443, 2] }), false)
assert.equal(owner.keep({ ...v, name: 'bad', place: [2e5, 2e5, 2] }), true)
assert.notEqual(owner.shelf[3].name, 'bad')
assert.deepEqual(owner.shelf[3].place, v.place)
const hash = serial(owner.shelf[3])
assert.equal(hash, serial(v))
const memory = cabinet(directory, () => {
  throw Error('private mode')
})
assert.ok(memory.keep(v))
assert.equal(memory.permanent, false)
const corrupt = cabinet(directory, () => ({ getItem: () => '{' }))
assert.equal(corrupt.count, 0)
assert.equal(corrupt.permanent, false)
console.log({
  trades: owner.total,
  capacity: owner.count,
  shops: cols.length,
  plates,
  entries,
  triangles,
  maxSize,
})
