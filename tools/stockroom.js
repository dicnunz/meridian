import { kitchen, recipes } from '../src/bell/market/recipes.js'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { approaches } from '../src/borough/shops/approach.js'
import { shops } from '../src/borough/shops/decorate.js'
import { carveDoors } from '../src/borough/shops/joinery.js'
import { assembleSteps } from '../src/borough/shops/treads.js'
import { setHeightMap } from '../src/land.js'
import { clearance } from '../src/borough/space.js'
import { bindings, selectStock, arrangeSelection, inspectStock } from '../src/borough/stores/select.js'
import { titleOf, shelfKey, byline, annotation } from '../src/borough/stores/ticket.js'
import { drawPlan, pose } from '../src/borough/stores/plan.js'
const { abs } = Math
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
import { Slab } from '../src/bell/slab.js'
import { fabricate } from '../src/borough/stores/fabricate.js'
import { unloadCargo } from '../src/cargo.js'
let item,
  check = 0
const originalBox = Slab.prototype.box,
  originalTube = Slab.prototype.tube
Slab.prototype.box = function (...args) {
  const [x, y, z, w, h, d, c, m] = args
  if (!(w > 0 && d > 0 && h > 0 && Number.isFinite(x + y + z + w + h + d + c + (m || 0))))
    throw Error('box ' + item + ' ' + args.join(' '))
  check++
  return originalBox.apply(this, args)
}
Slab.prototype.tube = function (...args) {
  const [x, y, z, R, h, c, m] = args
  if (!(R > 0 && h > 0 && Number.isFinite(x + y + z + R + h + c + (m || 0))))
    throw Error('tube ' + item + ' ' + args.join(' '))
  check++
  return originalTube.apply(this, args)
}
let faces = 0,
  bays = 0,
  peak = 0,
  samples = 0,
  errors = 0,
  visits = 0,
  bytes = 0,
  objects = 0
const codes = new Set(),
  kinds = new Set()
let previous,
  intervals = [],
  samplesChecked = 0,
  intersections = 0,
  overshoot = 0,
  maxSpill = 0
function measure(job, g) {
  const { X: x, Y: y, Z: z, W, H: h, D, angleDelta: a } = g
  const c = abs(Math.cos(a)),
    s = abs(Math.sin(a))
  const w = 0.5 * (W * c + D * s),
    d = 0.5 * (W * s + D * c)
  if (job !== previous) {
    previous = job
    intervals = []
  }
  const spill = Math.max(abs(x) + w - job.w * 0.5, abs(z) + d - job.d * 0.5, y + h - job.h, -y)
  if (spill > 0.0013) {
    if (overshoot < 2) console.error('Spill at', item, g.kind, job.item.name, job.w, job.d, job.h, spill)
    overshoot++
    maxSpill = Math.max(maxSpill, spill)
  }
  kinds.add(g.kind)
  samplesChecked++
  for (let p of intervals) {
    const dx = p.w + w - abs(p.x - x),
      dz = p.d + d - abs(p.z - z),
      dy = Math.min(y + h, p.y + p.h) - Math.max(y, p.y)
    if (dx > 0.00051 && dz > 0.00051 && dy > 0.00051) {
      if (intersections < 3) console.error('Overlap at', item, g.kind, job.item.name, dx, dy, dz)
      intersections++
    }
  }
  intervals.push({ x, y, z, w, h, d })
}
let aimed = 0,
  exact = 0,
  tableCount = 0,
  itemsChecked = 0
const selectedTypes = new Set()
const kitchenList = {}
function inspection(r, parts) {
  const nodes = bindings(
    r,
    parts.map((a) => a[2]),
  )
  const [x, z] = r.front
  const player = pose(r, x, z, 1.72, 0, -0.171)
  const action = inspectStock(r, nodes, player)
  assert.ok(action?.wares, 'clerk desk ' + r.e.id)
  const { collection, bay } = action.wares()
  assert.ok(bay > 0 && bay <= collection.length)
  assert.equal(new Set(collection.map(shelfKey)).size, collection.length)
  assert.ok(collection.length >= 2)
  for (let a of collection) {
    assert.ok(a.shop === r.e.id && a.address && a.name && a.size.every((n) => n > 0))
    assert.ok(a.place.every(Number.isFinite) && titleOf(a) && byline(a) && annotation(a))
    selectedTypes.add(a.kind)
    const flavor = kitchen.get(a.kind)
    if (flavor) kitchenList[a.shop] = (kitchenList[a.shop] || 0) | (1 << flavor.index)
  }
  tableCount++
  for (let v of nodes) {
    const f = v.item
    itemsChecked += v.stock.length
    if (!v.stock.length) continue
    const [c, s] = f.dir
    const back = f.name === 'display' ? -1 : 1
    // A test camera is placed in front of each fixture and looks
    // straight at a particular physical item on one of its shelves.
    for (let i = 0; i < v.stock.length; i += Math.max(1, Math.ceil(v.stock.length / 5))) {
      const target = v.stock[i]
      const view = pose(
        r,
        target.x + s * back * 1.317,
        target.z + c * back * 1.317,
        target.y,
        Math.atan2(-s * back, c * back),
        0,
      )
      const h = selectStock(r, nodes, view)
      assert.ok(h, 'missed target ' + [r.e.id, f.id, i, target.kind])
      if (h.selected === target) exact++
      if (!selectedTypes.has(h.selected.kind)) {
        const { collection } = arrangeSelection(r, nodes, h.selected)
        assert.equal(collection[0].kind, h.selected.kind)
        assert.equal(collection[0].variant, h.selected.variant)
        selectedTypes.add(h.selected.kind)
      }
      aimed++
    }
  }
}
const begin = performance.now()
for (let v of g.list) {
  item = v.block.id
  const e = m.lookup.get(item)
  const r = drawPlan(v, e)
  const req = manifest(r)
  assert.ok(req.windows.length <= 7)
  assert.ok(req.mood !== undefined && Number.isFinite(req.mood))
  assert.ok(!e.private)
  const probe = !codes.has(req.code) || visits % 113 === 0
  codes.add(req.code)
  try {
    let kit
    if (probe) {
      const { packet, transfer } = fabricate(req, measure)
      const msg = structuredClone(packet, { transfer })
      assert.ok(transfer.every((x) => x.byteLength === 0))
      const { field, shipment, perf } = msg
      assert.ok(field.surfaces > 600)
      assert.equal(field.data.byteLength, 4 * field.w * field.h * field.d)
      assert.ok(field.data.byteLength < 3600000)
      assert.ok(field.data.some((v, i) => i % 4 === 2 && v === 255))
      const parts = unloadCargo(shipment)
      kit = { ...perf, parts }
      bytes += perf.bytes
      samples++
    } else kit = workroom(req, true, measure)
    let rendered = 0
    for (const [mesh, , tag] of kit.parts) {
      const pos = mesh.getAttribute('position')
      assert.ok(mesh.getAttribute('roundNormal').count === pos.count)
      assert.ok(pos.array.every(Number.isFinite))
      assert.ok(mesh.getAttribute('uv').array.every(Number.isFinite))
      const n = tag.props ? tag.props.length / 8 : 1
      if (tag.props) {
        assert.ok(n >= 1 && Number.isInteger(n) && tag.props.every(Number.isFinite))
        assert.equal(tag.fixtures.length, n)
        assert.ok(tag.fixtures.every((k) => k < r.things.length))
        for (let i = 0; i < tag.props.length; i += 8) {
          const [x, y, z, , w, h, d] = tag.props.subarray(i, i + 8)
          assert.ok(
            abs(x) < r.w * 0.5 && y > 0.02 && y < r.h && z < 0 && z > -r.d && w > 0 && h > 0 && d > 0,
            'outside ' + [x, y, z, w, h, d],
          )
        }
        objects += n
      }
      rendered += (mesh.index.count / 3) * n
    }
    inspection(r, kit.parts)
    assert.ok(kit.bays >= 3)
    assert.equal(rendered, kit.faces + kit.placed)
    assert.ok(kit.pieces >= 7)
    faces += rendered
    bays += kit.bays
    if (rendered > peak) peak = rendered
    visits++
  } catch (error) {
    if (errors < 3) console.error(error)
    if (errors++ > 19) break
  }
}
console.log({
  visits,
  fixtures: check,
  bays,
  objects,
  average: Math.round(faces / visits),
  peak,
  samples,
  typicalBytes: Math.round(bytes / samples),
  ms: Math.round(performance.now() - begin),
  errors,
})
console.log({ kinds: kinds.size, intersections, samplesChecked, overshoot, maxSpill })
console.log({
  tableCount,
  aimed,
  exact,
  itemsChecked,
  accessibleTypes: selectedTypes.size,
  unlisted: [...kinds].filter((n) => !selectedTypes.has(n)),
})
assert.equal(errors, 0)
assert.equal(tableCount, visits)
assert.equal(itemsChecked, objects)
assert.ok(exact / aimed > 0.64)
assert.equal(selectedTypes.size, kinds.size)
assert.equal(samplesChecked, objects)
assert.equal(intersections, 0)
assert.equal(overshoot, 0)
assert.ok(kinds.size >= 54)
assert.equal(codes.size, 12)
assert.equal(visits, 939)

const table = 'src/borough/stores/tasting.json'
const choices = recipes.map((r) => Object.values(kitchenList).filter((k) => k & (1 << r.index)).length)
console.log('Culinary guide', Object.keys(kitchenList).length, 'shops', choices)
assert.ok(choices.every((n) => n > 1))
if (process.argv.includes('--menu')) writeFileSync(table, JSON.stringify(kitchenList) + '\n')
else assert.deepEqual(kitchenList, JSON.parse(readFileSync(table)))
