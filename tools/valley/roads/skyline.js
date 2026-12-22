// Verify civic access against the foundation survey before the
// regional planning pass. In particular it must still be possible to
// walk from either lift across every original paired garden.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { blocksOf, foundations, setHeightMap, C } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { settlementPlan, districtOf } from '../../../src/roads/growth.js'
import { blocksToRooms, concourses, towerStyle, roofWalk } from '../../../src/cityPlans.js'
import { crests, shadowHeight, profile } from '../../../src/downtown/capitals.js'
import { levelAt } from '../../../src/downtown/link.js'

const { max, abs } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const before = performance.now()
const { ranked, trail, demand } = settlementPlan(net)
const cities = ranked.length
const cost = performance.now() - before
assert.equal(cities, 368)
assert(trail.every((x) => x >= 0 && Number.isFinite(x)))
assert.equal(trail.length, net.edges.length)
assert(demand.every((x) => x >= 0 && Number.isFinite(x)))
let oldEntrances = 0,
  oldLifts = 0,
  oldLinks = 0,
  lifts = 0,
  links = 0,
  lots = 0,
  roofs = 0,
  reached = 0
let low = 0,
  tall = 0,
  highest = 0,
  median = [],
  skirts = 0
for (const w of ranked) {
  const { i, j, key } = w.start
  assert(w.density > 0 && w.density <= 1)
  const prev = districtOf(net, i - 64, j)
  assert.equal(prev, w)
  const base = foundations(i, j),
    built = blocksOf(i, j),
    twice = blocksOf(i - 64, j)
  const rooms = concourses(i, j)
  const markers = crests(built, i, j)
  const plan = blocksToRooms(i, j, base)
  let height = 0
  for (const [k, r] of plan) {
    const p = rooms.get(k)
    assert(p && p.id === r.id)
    assert.deepEqual(p.ends, r.ends)
    assert.equal(p.floor, r.floor)
    oldEntrances++
    if (r.lift) {
      oldLifts++
      assert(p.lift)
    }
    if (r.link) {
      oldLinks += 0.5
      assert.equal(p.link?.id, r.link.id)
    }
  }
  for (const p of rooms.values()) {
    if (!p.lift) continue
    lifts++
    assert(p.roof - p.floor > 11.7)
    assert(roofWalk(p, p.a, p.b))
    if (p.link && p.side === -1) {
      const k = p.link
      const q = rooms.get(k.east * 16 + p.v)
      assert.equal(q?.link, k)
      assert(abs(k.rise) <= 0.216 * k.span)
      assert(abs(k.from + levelAt(k, 0) - p.roof) < 0.00001)
      assert(abs(k.from + levelAt(k, k.span) - q.roof) < 0.00001)
      for (let j = 0; j <= 128; j++) {
        const x = k.x0 + (k.span * j) / 128
        assert(roofWalk(p, x, k.z) || roofWalk(q, x, k.z))
        reached++
      }
      links++
    }
  }
  assert.equal(base.length, built.length)
  assert.equal(twice.length, base.length)
  for (let index = 0; index < built.length; index++) {
    const a = base[index],
      b = built[index],
      c = twice[index]
    lots++
    assert.equal(a.u, b.u)
    assert.equal(a.v, b.v)
    assert.equal(a.w, b.w)
    assert.equal(a.d, b.d)
    assert.deepEqual(towerStyle(a, i, j), towerStyle(b, i, j))
    assert(abs(c.a + C - b.a) < 0.00001)
    assert(abs(c.h - b.h) < 0.0001)
    const cap = markers.get(b)
    if (cap) {
      assert(!rooms.get(b.u * 16 + b.v)?.lift)
      assert(cap.y + profile(cap) < 991)
      roofs++
    }
    const now = b.h + (cap ? profile(cap) : 0)
    assert(b.h >= 9 && now <= 290)
    assert(shadowHeight(b, cap) <= 248)
    height = max(height, now)
  }
  if (height < 42) low++
  if (height > 150) tall++
  if (w.leader !== key) skirts++
  median.push(height)
  highest = max(highest, height)
}
assert.equal(lots, 30968)
assert.equal(oldEntrances, 18898)
assert.equal(oldLifts, 7566)
assert.equal(oldLinks, 161)
assert(low > 180 && tall > 22 && tall < 80)
assert(highest > 238)
median.sort((a, b) => a - b)
console.log({
  cities,
  lots,
  cost,
  oldEntrances,
  oldLifts,
  lifts,
  oldLinks,
  links,
  reached,
  roofs,
  low,
  tall,
  skirts,
  highest,
  median: median[184],
})
