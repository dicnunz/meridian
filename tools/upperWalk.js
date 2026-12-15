// Inspect the second storey and the gaps between buildings. A new
// iron projection must not pierce the opposite wall, cover an occupied
// picture window, cut a washing line or be low enough to hit a pedestrian.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Batch } from '../src/batch.js'
import { setHeightMap } from '../src/land.js'
import { grade } from '../src/borough/grade.js'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { apart } from '../src/borough/surveyor.js'
import { arrangeHouse } from '../src/borough/suites/census.js'
import { upperFloors } from '../src/borough/upstairs/landings.js'
import * as fixtures from '../src/borough/upstairs/castIron.js'
import * as tenants from '../src/borough/upstairs/tenants.js'
import { bounds, streetElevations } from '../src/borough/upstairs/scope.js'
import { stride } from '../src/borough/placements.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { BoxGeometry } from 'three'
const { abs, min, max, pow, hypot } = Math
const build = { ...fixtures, ...tenants }
setHeightMap(readFileSync(process.argv[2]))
const { blocks, stock } = titles()
for (let b of blocks) skin(b)
let ledges = 0,
  pairs = 0,
  issues = 0,
  hooks = 0
const fail = (...info) => {
  if (issues++ < 8) console.log('Issue', ...info)
}
const before = performance.now()
const rows = upperFloors(blocks, (block, taken) => {
  for (let i = 0; i < taken.length; i++) {
    const { b, q, x, ring, kind, c, r, a, end, level } = taken[i]
    const home = arrangeHouse(b)
    for (let o of block.buildings) {
      if (o === b || o === c) continue
      if (!apart(ring, o.ring, 0.109)) fail('Building', o.id, b.id, kind)
    }
    if (home && (q === b.facade || q.i === home.rear)) fail('Suite', b.id, q.i)
    if (q.annex || q.blind) fail('Party wall', b.id, q.i)
    if (kind === 'wash') {
      hooks++
      for (let [h, s, p] of [
        [b, q, a],
        [c, r, end],
      ]) {
        const dx = p[0] - s.mid[0],
          dz = p[1] - s.mid[1]
        const depth = s.out[0] * dx + s.out[1] * dz
        const slot = s.bays * 0.5 + (s.along[0] * dx + s.along[1] * dz) / s.bayWidth
        if (
          abs(slot - Math.round(slot)) > 0.001 ||
          slot < 0.5 ||
          slot > s.bays - 0.5 ||
          abs(depth - 0.031) > 0.001
        )
          fail('Hook', slot, depth, h.id, s.i)
        if (level > h.top - 0.2 || level - h.base < 4.3) fail('Height', h.id, s.i, level - h.base)
      }
    } else if (abs(x) > q.w * 0.5 - 0.319) fail('Edge', kind, b.id, q.i, x)
    for (let j = 0; j < i; j++) {
      pairs++
      const prev = taken[j]
      if (!apart(ring, prev.ring, 0.085)) fail('Projections', b.id, kind, prev.b.id, prev.kind)
    }
    ledges++
  }
})
const survey = performance.now() - before
const shapes = {}
let vertices = 0,
  opening = Infinity,
  clear = '',
  entities = 0
for (let [name, job] of Object.entries(build)) {
  const [x, y, z, w, h, d] = bounds[name]
  let lo = Infinity,
    hi = -Infinity
  const counts = []
  const levels = ['cane', 'hoist', 'header', 'elbows'].includes(name) ? [1, 2] : [0, 1, 2]
  for (let k of levels) {
    const b = new Batch(true)
    job(b, k)
    const g = b.build()
    const pos = g.attributes.position
    counts.push(g.index.count / 3)
    vertices += pos.count
    assert.ok(pos.count > 0)
    for (let j = 0; j < pos.count; j++) {
      const X = pos.getX(j),
        Y = pos.getY(j),
        Z = pos.getZ(j)
      if (!(abs(X - x) <= w && abs(Y - y) <= h && abs(Z - z) <= d)) fail('Extent', name, k, X, Y, Z)
      lo = min(Y, lo)
      hi = max(Y, hi)
    }
  }
  shapes[name] = counts
  for (let row of rows[name]) {
    const [x, y, z, , sx, sy, sz] = row
    if (!row.every(Number.isFinite) || sy < 0.1 || abs(sx) < 0.1 || sz === 0) fail('Placement', name, row)
    const rise = y + lo * sy - 0.24 - grade(x, z)
    if (rise < opening) {
      opening = rise
      clear = name
    }
    if (rise < 2.31) fail('On walkway', name, rise, x, y, z)
    entities++
  }
  console.log(name, rows[name].length, counts)
}
assert.ok(entities > 23000 && hooks > 45 && rows.stair.length > 520 && rows.pots.length > 1200)
assert.equal(rows.stair.length + rows.hoist.length, rows.gallery.length)
assert.equal(rows.drain.length, rows.header.length)
assert.equal(rows.drain.length, rows.elbows.length)
const elevations = streetElevations(blocks)
const mesh = new BoxGeometry()
mesh.userData.elevations = elevations
const { shipment, transfer, bytes } = loadCargo([[mesh, null, {}]])
const sent = structuredClone(shipment, { transfer })
assert.equal(elevations.pots.places.byteLength, 0)
const [[output]] = unloadCargo(sent)
const packed = output.userData.elevations
for (let [name, entry] of Object.entries(packed)) {
  const { places, spans, discs, n } = entry
  assert.equal(n, rows[name].length)
  assert.equal(places.length, n * stride)
  assert.equal(spans.at(-1), n)
  assert.equal(discs.length, n * 4)
  assert.ok(places.every(Number.isFinite) && discs.every(Number.isFinite))
  let first = 0
  for (let i = 0; i < spans.length; i += 5) {
    for (; first < spans[i + 4]; first++) {
      const j = first * 4
      let delta = hypot(discs[j] - spans[i], discs[j + 1] - spans[i + 1], discs[j + 2] - spans[i + 2])
      if (delta + discs[j + 3] > spans[i + 3] + 0.001) fail('Cull', name, i, first)
    }
  }
}
console.log({
  lots: stock.length,
  survey,
  ledges,
  pairs,
  entities,
  hooks,
  bytes,
  vertices,
  opening,
  clear,
  issues,
})
assert.equal(issues, 0)
