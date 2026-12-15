// The chart of real roads is shared with paving and buildings.
// Walk the complete outside and inside lengths, including the return arcs.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, X, Z, C, shift, ground } from '../src/land.js'
import { suburbs, roadEdges } from '../src/counties/form.js'
import { lots, frontAt } from '../src/counties/lots.js'
import { invitation, tip } from '../src/counties/wander.js'
import { paths, readers, residentsHere, stride, aroundAvenues } from '../src/counties/errands.js'
import { pillar } from '../src/viaduct.js'

setHeightMap(readFileSync(process.argv[2]))
const { min, max, hypot, abs, floor, ceil, round, sin, cos } = Math
const full = process.argv.includes('--full')
let towns = 0,
  guests = 0,
  read = 0,
  shops = 0,
  walks = 0,
  battery = 0,
  taps = 0,
  water = 1e9,
  edge = Infinity,
  found = 0,
  high = 0,
  verge = 0
const actors = new Set()
const places = new Map()
const items = new Set()
const count = {}
const messages = []
function issue(...args) {
  if (messages.length < 9) messages.push(args)
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    const plan = suburbs(i, j)
    if (!plan) continue
    towns++
    const rows = paths(plan)
    guests += rows.count
    const benches = readers(plan)
    read += benches.length
    assert(rows.count < 3648)
    for (let o of benches) {
      assert(!actors.has(o.actor))
      assert(o.bench.kind === 'bench')
      assert(hypot(o.x - o.bench.x, o.z - o.bench.z) < 0.36)
      assert(!frontAt(o.x, o.z, 0.5))
      assert(o.y > 2.45)
      actors.add(o.actor)
    }
    const list = lots(plan).plots
    for (let site of list)
      if (site.kind === 'shops') {
        const spot = invitation(site)
        shops++
        const dx = spot.x - site.x,
          dz = spot.z - site.z
        if (frontAt(spot.x, spot.z, 0.41) || ground(spot.x, spot.z) < 2.15) issue('door', i, j, spot.name)
        assert(abs(-dx * sin(spot.yaw) + dz * cos(spot.yaw) - site.d / 2 - 2.813) < 1e-7)
        assert(spot.name && spot.trade && spot.walkup < 4)
        places.set(spot.trade, (places.get(spot.trade) || 0) + 1)
      }
    for (const row of rows.rows) {
      const { group, line, length } = row
      walks++
      count[line.kind] = (count[line.kind] || 0) + group.length
      for (let who of group) {
        assert(!actors.has(who.actor))
        actors.add(who.actor)
        items.add(who.prop)
      }
      for (let s of [0, row.b - row.a, length * 0.5, length * 0.5 + row.b - row.a]) {
        let a = stride(plan, row, s - 0.00031),
          b = stride(plan, row, s + 0.00031)
        assert(hypot(a.x - b.x, a.z - b.z) < 0.0011 && cos(a.angle - b.angle) > 0.99999)
      }
      // Chart seam at ± half a circumference. A person retains their
      // name and phase if the player moves across it.
      if (i === -32) {
        let mark = rows.rows.indexOf(row)
        let next = suburbs(32, j),
          other = paths(next).rows[mark]
        let a = stride(plan, row, 31.54),
          b = stride(next, other, 31.54)
        assert(abs(b.x - a.x - C) < 1e-6 && abs(b.z - a.z) < 1e-7)
        assert(row.group[0].actor === other.group[0].actor)
      }
      const n = ceil(length / (full ? 0.618 : 3.951))
      for (let k = 0; k < n; k++) {
        const { x, z, angle } = stride(plan, row, (length * k) / n)
        const u = x - plan.x - shift(z),
          v = z - plan.z
        const h = ground(x, z)
        water = min(water, h)
        verge = max(verge, max(abs(x - plan.x), abs(v)))
        edge = min(edge, roadEdges(plan, u, v))
        if (h < 2.346 || pillar(x, z, 0.514) || frontAt(x, z, 0.784))
          issue('steps', i, j, line.kind, round(u), round(v), h)
        assert(Number.isFinite(angle) && x >= row.x0 && x <= row.x1 && z >= row.z0 && z <= row.z1)
        battery++
      }
    }
    for (let n = 0; n < 6; n++) {
      const row = rows.rows[(27 * n + towns) % rows.rows.length]
      const person = row.group[0]
      const time = 54.73
      const { x, z } = stride(plan, row, time * row.pace + person.start)
      let present = 0,
        visits = 0
      aroundAvenues(x, z, 58, (a) => {
        if (a !== plan) return
        residentsHere(plan, x, z, 58, time, 1, null, (o, p, speed, d, seat) => {
          if (o.actor === person.actor) present++
          assert(d <= 58 * 58)
          assert(seat ? speed === 0 : speed > 1)
          visits++
        })
      })
      assert(present === 1 && visits >= 1)
      const story = tip(plan, x, z, person.actor)
      if (story) {
        assert(!story[1].includes('@') && story[1].length > 31)
        assert(story[0].trade)
        taps++
      }
      high = max(high, visits)
      found += visits
    }
  }
console.log({
  towns,
  guests,
  read,
  walks,
  shops,
  battery,
  taps,
  actors: actors.size,
  items: items.size,
  water,
  verge,
  edge,
  high,
  found,
})
console.log(count, places)
console.log(messages)
assert(edge > 1.699 && taps > 693 && places.size === 7 && read > 4150 && water > 2.346)
assert(towns === 208 && guests > 200000 && actors.size === guests + read && messages.length === 0)
