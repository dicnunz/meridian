import { villagePin, shopWindow } from '../../src/counties/atlas.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, wrap, C } from '../../src/land.js'
import { Batch, contact } from '../../src/batch.js'
import { hamlet, millEdge } from '../../src/mill/plan.js'
import { millPlots, millBuilding } from '../../src/mill/plots.js'
import { plantings } from '../../src/mill/green.js'
import { villageBays } from '../../src/mill/motor.js'
import { paths, readers, residentsHere, aroundAvenues, stride } from '../../src/counties/errands.js'
import { subject } from '../../src/counties/showcase.js'
import { facade } from '../../src/counties/doors.js'
import { gate, inTrade } from '../../src/counties/yards.js'
import { fixture } from '../../src/counties/fixtures.js'
import { pigments } from '../../src/counties/shell.js'
import { tip, millDoor } from '../../src/counties/wander.js'
import { onLead } from '../../src/hounds/neighbours.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const { abs, floor, ceil, max, min, hypot, cos, sin } = Math
class Walls extends Batch {
  quad() {}
  beam() {}
  tube() {}
  soften() {}
  box() {}
}
const totals = {
  walks: 0,
  read: 0,
  mills: 0,
  house: 0,
  messages: 0,
  guests: 0,
  pairs: 0,
  places: 0,
  positions: 0,
  doors: 0,
  nearby: 0,
  worst: 0,
  errors: 0,
  metres: 0,
}
let height = 1e8,
  gutter = 1e8,
  turn = 1,
  sway = 0
const actors = new Set(),
  issues = new Map()
const full = process.argv.includes('--full')
const pitch = full ? 0.093 : 0.391
for (let j = -28; j <= 28; j++)
  for (let i = -32; i < 32; i++) {
    const town = hamlet(i, j)
    if (!town) continue
    function issue(reason, ...detail) {
      if (!issues.has(reason)) issues.set(reason, [])
      const hits = issues.get(reason)
      if (hits.length < 4) hits.push([i, j, ...detail])
      hits.total = (hits.total || 0) + 1
      totals.errors++
    }
    const { rows, count } = paths(town)
    const { plots, mill } = millPlots(town)
    const { forest, stock } = plantings(town)
    const walls = new Walls(),
      chart = new Map()
    function gather(kind, who) {
      for (let b of walls.bounds) {
        const margin = hypot(b[3], b[5]) + 0.59
        b.desc = kind
        b.src = who
        for (let a = floor((b[0] - margin) / 8); a <= floor((b[0] + margin) / 8); a++)
          for (let t = floor((b[2] - margin) / 8); t <= floor((b[2] + margin) / 8); t++) {
            const key = a + t * 16384
            if (!chart.has(key)) chart.set(key, [])
            chart.get(key).push(b)
          }
      }
      walls.bounds = []
    }
    for (let site of plots) {
      if (site.kind === 'granary') continue
      facade(walls, site, town, false)
      gather('door ' + site.kind, site)
      if (full) {
        facade(walls, site, town, true)
        gather('pot ' + site.kind, site)
      }
      gate(walls, site, town, false)
      gather('gate ' + site.kind, site)
      if (site.kind === 'shops' || site.kind === 'works')
        inTrade(walls, site, town, site.kind === 'works' ? 'mill' : subject(pigments(site).stripe), false)
      gather('trade ' + site.kind, site)
    }
    for (let q of stock) {
      fixture(walls, q, false)
      gather(q.kind, q)
    }
    walls.origin(0, 0, 0)
    for (let [x, z, h] of forest) walls.column(x, ground(x, z) + h * 0.25, z, h * 0.043, h * 0.62)
    gather('tree')
    for (let a of villageBays(town)) walls.block(a.x, a.y + 0.846, a.z, 5.097, 2.151, 2.277)
    gather('car')
    function test(x, z, r = 0.306, walk = true) {
      const y = ground(x, z)
      const src = millBuilding(x, z, r)
      if (src) issue(walk ? 'wall' : 'invite', x, z, src.kind)
      const blocked = chart.get(floor(x / 8) + floor(z / 8) * 16384)
      if (!blocked) return
      for (let box of blocked) {
        if (box[1] + box[4] < y + 0.179 || box[1] - box[4] > y + 1.99) continue
        if (contact(box, x, z, r))
          issue((walk ? 'stride ' : 'invite ') + box.desc, x, z, [...box], box.src?.id, box.src?.line)
      }
    }
    const arrival = villagePin(town)
    assert(!arrival.alt && arrival.hamlet && arrival.name && !arrival.name.includes('undefined'))
    const local = arrival.x + Math.round((town.mx - arrival.x) / C) * C
    test(local, arrival.z, 0.364, false)
    if (mill) {
      const q = millDoor(town, mill)
      const map = shopWindow(mill.x, mill.z, 1.09)
      assert(map.granary && map.name === q.name && abs(wrap(map.x - q.x)) < 1e-7 && map.z === q.z)
      test(q.x, q.z, 0.321, false)
      totals.doors++
    }
    for (let bench of readers(town)) {
      assert(!actors.has(bench.actor))
      actors.add(bench.actor)
      totals.read++
    }
    assert(count > 5)
    for (let path of rows) {
      totals.walks++
      totals.metres += path.length
      let n = ceil(path.length / pitch)
      const p = path.vertices
      for (let i = 5; i < p.length; i += 5) assert(p[i] > p[i - 5])
      for (let k = 0; k < n; k++) {
        const at = (k * path.length) / n
        const { x, z, angle } = stride(town, path, at)
        if (abs(x - town.mx) > town.half + 19 || abs(z - town.z) > 232) issue('bounds', x, z)
        const y = ground(x, z)
        height = min(height, y)
        gutter = min(gutter, millEdge(town, x, z))
        test(x, z)
        if (k % 5 === 0) {
          const prev = stride(town, path, at - 0.061)
          const next = stride(town, path, at + 0.061)
          const dx = next.x - prev.x,
            dz = next.z - prev.z
          turn = min(turn, (dx * sin(angle) + dz * cos(angle)) / hypot(dx, dz))
          sway = max(sway, abs(hypot(dx, dz) - 0.122) / 0.122)
        }
        totals.positions++
      }
      for (let actor of path.group) {
        assert(!actors.has(actor.actor))
        actors.add(actor.actor)
        totals.guests++
        if (!actor.prop && onLead(actor.actor)) totals.pairs++
        let flag = stride(town, path, actor.start)
        const invite = tip(town, flag.x, flag.z, actor.actor)
        if (invite) {
          assert(invite[1].length > 25 && !/[%@]/.test(invite[1]))
          totals.messages++
          if (invite[0].town) totals.mills++
          else totals.house++
        }
      }
      let q = path.group[0]
      let pt = stride(town, path, q.start + 772 * path.pace)
      if (i === -32) {
        const wrapTown = hamlet(32, j)
        const g = paths(wrapTown).rows[rows.indexOf(path)]
        let e = stride(wrapTown, g, q.start + 772 * g.pace)
        assert(abs(e.x - pt.x - C) < 0.00001 && abs(pt.z - e.z) < 0.00001)
      }
      let shows = 0,
        yes = 0
      aroundAvenues(pt.x, pt.z, 62, (near) => {
        if (near !== town) return
        residentsHere(near, pt.x, pt.z, 62, 772, 1, null, (a, step, pace, ds, seat) => {
          if (a === q) yes++
          assert(ds <= 62 * 62)
          assert(seat ? pace === 0 : pace > 1.061)
          shows++
        })
      })
      assert(yes === 1)
      totals.worst = max(totals.worst, shows)
      totals.nearby += shows
    }
    totals.places++
  }
console.log(totals, { height, gutter, turn, sway, actors: actors.size })
console.dir(issues, { depth: 4 })
assert(totals.guests > 21000 && totals.pairs > 800 && totals.metres > 950000 && totals.read > 1300)
assert(height > 3.2 && gutter > 1.17 && turn > 0.99 && sway < 0.01)
assert.equal(totals.errors, 0)
