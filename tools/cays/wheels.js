import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, floor } from '../../src/land.js'
import { startRental } from '../../src/borough/wheels.js'
import { leaveCycle } from '../../src/cycle.js'
import { carBlocks } from '../../src/carshare.js'
import { rentals } from '../../src/cays/hire.js'
import { canalName, portAction } from '../../src/cays/actions.js'
import { streets, wallAt, offset } from '../../src/cays/lots.js'
import { islands, quay, harbour } from '../../src/cays/book.js'
setHeightMap(readFileSync(process.argv[2]))
const { abs, hypot } = Math
const H = streets()
const { fittings: m } = H
const cycles = new Set()
const set = rentals(() => {})
const blocked = (x, y, z, r) => carBlocks(x, y, z, r) || wallAt(x, y, z, r)
let approaches = 0,
  tests = 0,
  joins = 0
for (let o of islands) assert(canalName({ x: harbour.x + o.x, z: harbour.z + o.z, y: 4.923 }))
for (let a of m.festoons) {
  for (let sign of [-1, 1]) {
    const p = offset(a, 5.331 * sign, 0)
    assert(
      H.lamps.some((s) => s.kind === 1 && hypot(s.x - p.x, s.z - p.z) < 0.0001),
      'unattached wire',
    )
    joins++
  }
}
for (let r of m.racks) {
  cycles.add(r.id)
  for (let side = -1; side < 1.01; side += 0.5) {
    for (let v = 0.921; v < 2.219; v += 0.216) {
      const b = offset(r, side, v)
      const p = {
        mode: 'walk',
        x: harbour.x + b.x,
        z: harbour.z + b.z,
        y: quay + 1.72,
        yaw: 0,
        heading: 0,
        pitch: 0,
        v: 0,
        now: 10,
      }
      if (blocked(p.x, p.y, p.z, 0.282)) continue
      const q = portAction(p)
      assert.equal(q?.cycle, r)
      assert(startRental(p, r, blocked), 'mount ' + r.id)
      assert.equal(p.bike.dock, r.id)
      assert.equal(p.mode, 'bike')
      assert(abs(p.y - floor(p.x, p.z) - 1.66) < 0.015)
      assert(!blocked(p.x, p.y, p.z, 0.327))
      set(p)
      assert.equal(m.rentals.filter((q) => q.hidden).length, 1)
      leaveCycle(p)
      set(p)
      assert.equal(m.rentals.filter((q) => q.hidden).length, 0)
      assert.equal(p.mode, 'walk')
      approaches++
    }
  }
}
for (let row of [m.posts, m.pots, m.bins, m.racks])
  for (let o of row) {
    const x = o.x + harbour.x,
      z = o.z + harbour.z
    assert(wallAt(x, quay + 1.27, z, 0.018))
    assert(!carBlocks(x, quay + 0.61, z, 0.41))
    tests++
  }
assert.equal(cycles.size, m.racks.length)
assert(approaches > 7300)
console.log({
  ...Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.length])),
  joins,
  approaches,
  tests,
})
