import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { titles, deeds, readDeeds } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { approaches } from '../src/borough/shops/approach.js'
import { shops } from '../src/borough/shops/decorate.js'
import { assembleSteps } from '../src/borough/shops/treads.js'
import { shopList } from '../src/borough/stores/directory.js'
import { setHeightMap } from '../src/land.js'
import { clearance } from '../src/borough/space.js'
import { obstruction } from '../src/borough/enclosure.js'
import { Panels, stonework as S } from '../src/borough/panel.js'
import { raise } from '../src/borough/builders.js'
import { profile } from '../src/borough/surveyor.js'
import { topRing } from '../src/borough/tier.js'
import { bell } from '../src/bell/survey.js'
import {
  directoryOfHouses,
  leaseFor,
  housePlan as h,
  suitePoint,
  loungePoint,
  stopOutside,
  landing,
} from '../src/borough/suites/census.js'
import { walkable, storey, suiteFloor, suiteWalk, stair } from '../src/borough/suites/plan.js'
import {
  roomService,
  outside,
  boardHouse,
  leaveHouse,
  stateFor,
  cabinMotion,
  recallHouse,
  suiteBookmark,
} from '../src/borough/suites/ride.js'
import { suiteSeat, suiteAction } from '../src/borough/suites/visit.js'

setHeightMap(readFileSync(process.argv[2]))
const { abs, hypot, min, max, PI, ceil } = Math
const { blocks, stock } = titles()
for (let block of blocks) skin(block)
const g = shops(stock)
const m = (g.doors = approaches(stock))
const city = clearance()
for (let b of stock) b.solid = city.prism(b.ring, b.low - 0.483, b.top)
assembleSteps(m.records, city)
const list = shopList(g)
obstruction(stock)
const original = structuredClone(directoryOfHouses(stock, list))
const restored = readDeeds(deeds(blocks))
for (let block of restored.blocks) skin(block)
const rooms = directoryOfHouses(restored.stock, list)
assert.deepEqual(original, rooms)
assert.equal(rooms.length, 12)
let gates = 0,
  windows = 0,
  frames = 0,
  panels = 0,
  places = 0,
  longest = 0,
  shortest = 1e6,
  headroom = 1e6
const eps = 1e-6
for (let b of stock.filter(leaseFor)) {
  const r = rooms.find((r) => r.shopId === b.id)
  assert.equal(r.at.trade, r.trade)
  assert.equal(b.shape[r.rear].entrance, -1)
  assert(abs(r.alignment - 1) < 0.000008)
  assert(r.roof - r.top > h.height + 0.1)
  headroom = min(headroom, r.roof - r.top - h.height)
  const walls = profile(topRing(b))
  const overhang = walls[r.face]
  assert(overhang.w > h.width + 0.1)
  const near = (x, z) => suitePoint(r, x, z)
  for (let x of [-1, 1]) {
    for (let [w, z] of [
      [h.width / 2, -0.071],
      [h.width / 2, -h.depth],
      [1.751, h.lift - h.cabinDepth * 0.5 - 0.22],
    ]) {
      const q = near(x * w, z)
      for (let a of walls)
        assert((q.x - bell.x - a.a[0]) * a.out[0] + (q.z - bell.z - a.a[1]) * a.out[1] < -0.01)
      places++
    }
  }
  const B = new Panels(),
    C = new Panels(),
    D = new Panels()
  raise(B, C, b, D)
  let pane = 0,
    gate = 0
  for (let i = 0; i < B.n; i += 4) {
    const kind = B.color[i * 4 + 3]
    if (kind !== S.gardenPane && kind !== S.gardenDoor) continue
    const front = kind === S.gardenPane
    if (front) {
      pane++
      windows++
    } else {
      gate++
      gates++
    }
    for (let j = i; j < i + 4; j++) {
      assert.equal(B.trim[4 * j + 3], r.trade + 1)
      const [x, z] = loungePoint(r, bell.x + B.p[j * 3], bell.z + B.p[j * 3 + 2])
      assert(abs(z - (front ? 0 : r.gate)) < (front ? 0.0001 : 0.006), [b.id, x, z, front, r.gate])
      assert(abs(abs(x) - (front ? h.windowWidth : h.gateWidth) * 0.5) < 0.0001)
    }
  }
  assert.equal(pane, 1)
  assert.equal(gate, 1)
  panels += B.m / 3 + C.m / 3 + D.m / 3
  const door = stopOutside(r)
  assert(!city.hit(door.x - bell.x, door.y, door.z - bell.z, 0.321))
  assert.equal(outside({ ...door, mode: 'walk' }), r)
  for (let up of [true, false]) {
    for (let dt of [1 / 144, 1 / 60, 0.053]) {
      const p = { mode: 'walk', ...(up ? door : { ...landing(r), yaw: -r.yaw, deck: r }) }
      const action = suiteAction(p)
      assert(action?.use().includes('skip'))
      assert.equal(p.deck, r)
      let yy = p.y
      while (p.lift) {
        const q = stateFor(r, p.lift)
        const [x, z] = loungePoint(r, p.x, p.z)
        assert(abs(x) < 0.001)
        if (abs(z - r.gate) < 0.272) assert(q.lobby > 0.958, r.trade + ' lobby ' + JSON.stringify(q))
        if (abs(z - h.lift + h.cabinDepth * 0.5) < 0.228)
          assert(q.back > 0.941, r.trade + ' back ' + JSON.stringify(q))
        if (abs(z + h.depth) < 0.231) assert(q.front > 0.941, r.trade + ' front ' + JSON.stringify(q))
        if (q.height > r.bottom + 0.001 && q.height < r.top - 0.001)
          assert(abs(z - h.lift) + q.front + q.back < 0.001)
        const prev = p.y
        cabinMotion(p, dt)
        assert((p.y - prev) * (up ? 1 : -1) > -eps)
        assert(abs(p.y - prev) < dt * 17.501)
        assert(Number.isFinite(p.x + p.y + p.z + p.yaw + p.pitch + p.bob))
        frames++
      }
      assert.equal(p.deck, up ? r : null)
      assert(hypot(p.x - (up ? landing(r) : door).x, p.z - (up ? landing(r) : door).z) < eps)
    }
  }
  const p = { ...door, mode: 'walk' }
  boardHouse(p, r)
  cabinMotion(p, r.span * 0.521)
  assert(suiteBookmark(p).x === landing(r).x)
  suiteAction(p).use()
  assert(!p.lift && p.deck === r)
  const stops = [
    [0, -9.897],
    [0, -6.04],
    [2.007, -6.04],
    [2.38, -4.7],
    [2.832, -4.319],
    [2.854, -1.243],
    [4.793, -1.193],
    [4.793, -8.164],
    [2.269, -8.027],
    [2.259, -9.716],
    [2.269, -8.027],
    [-0.679, -7.893],
    [-4.198, -7.946],
    [-4.196, -9.809],
    [-4.158, -7.013],
    [3.14, -6.68],
    [3.179, -8.036],
    [4.82, -8.071],
    [4.82, -1.17],
    [0.27, -1.316],
    [-3.807, -2.006],
    [-4.116, -5.814],
    [-3.662, -6.627],
    [0, -6.745],
    [0, -9.897],
  ]
  let previous = 0
  let upstairs = false
  for (let i = 1; i < stops.length; i++) {
    const [x, z] = stops[i - 1],
      [a, b] = stops[i]
    const n = ceil(hypot(a - x, b - z) * 67)
    for (let j = 1; j <= n; j++) {
      const u = x + ((a - x) * j) / n,
        v = z + ((b - z) * j) / n
      const at = near(u, v)
      assert(suiteWalk(r, at.x, at.z, r.top + previous + 1.72), 'path ' + i + ' ' + [u, v, previous])
      const foot = suiteFloor(r, at.x, at.z, r.top + previous + 1.72) - r.top
      assert(abs(foot - previous) <= stair.step + eps)
      if (abs(foot - h.mezzanine) < eps) upstairs = true
      const ref = { ...at, y: r.top + foot + 1.72, deck: r }
      const saved = suiteBookmark(ref)
      const read = { ...at }
      assert(recallHouse(read, r.id, saved.loft))
      assert(abs(read.y - ref.y) < eps)
      previous = foot
      places++
    }
  }
  assert(upstairs && previous < eps)
  assert(!walkable(4.78, stair.landing - 0.05, 0))
  assert(!walkable(1, -6.031, h.mezzanine))
  assert(!walkable(0, 0, 0))
  for (let [x, z] of [
    [-0.82, -3.49],
    [0.92, -3.478],
    [0.482, -2.628],
  ]) {
    assert(walkable(x, z, 0))
    const spot = suiteSeat({ ...near(x, z), mode: 'walk', deck: r })
    assert(spot)
  }
  longest = max(longest, r.span)
  shortest = min(shortest, r.span)
}
// Visit every reachable grid cell on both floors. Test that even a
// diagonal step cannot cross from one level to another through a wall.
let tested = 0,
  reachable = 0
for (let y of [0, h.mezzanine]) {
  for (let j = 0; j < 227; j++)
    for (let i = -113; i <= 113; i++) {
      const x = i * 0.05,
        z = -j * 0.05
      if (!walkable(x, z, y)) continue
      const k = storey(x, z, y)
      if (abs(k - y) > 0.035) continue
      reachable++
      for (let [u, v] of [
        [0.151, 0.062],
        [-0.103, 0.124],
        [0.053, -0.151],
        [-0.106, -0.123],
      ]) {
        if (!walkable(x + u, z + v, k)) continue
        assert(abs(storey(x + u, z + v, k) - k) < stair.step + 0.001)
        tested++
      }
    }
}
console.log(
  JSON.stringify(
    { gates, windows, panels, frames, places, reachable, tested, shortest, longest, headroom },
    null,
    2,
  ),
)

// Slow worker at the top landing, an impatient visitor, cancellation,
// two quick presses of X and a cold recall to a specific mezzanine point.
for (let r of rooms) {
  const at = stopOutside(r)
  const p = { mode: 'walk', ...at }
  let ready = false
  roomService(() => ready)
  boardHouse(p, r)
  for (let i = 0; i < Math.ceil(r.span * 60); i++) cabinMotion(p, 1 / 60)
  assert.equal(p.lift.age, r.dock)
  assert.equal(stateFor(r, p.lift).front, 0)
  assert.equal(suiteAction(p).label, 'Return to court')
  assert.ok(leaveHouse(p))
  assert.equal(p.deck, null)
  Object.assign(p, at)
  boardHouse(p, r)
  leaveHouse(p)
  assert.equal(p.lift.skip, true)
  assert.equal(p.lift.age, r.dock)
  ready = true
  cabinMotion(p, 1 / 30)
  assert.equal(p.lift, null)
  assert.equal(p.x, landing(r).x)
  assert.equal(p.deck, r)
  ready = false
  const mark = suitePoint(r, -3.541, -7.628, -1.1, 0.278, h.mezzanine + 1.72)
  Object.assign(p, mark)
  recallHouse(p, r.id, h.mezzanine)
  assert.equal(stateFor(r, p.lift).front, 0)
  assert.equal(suiteBookmark(p).pitch, mark.pitch)
  ready = true
  cabinMotion(p, 1 / 60)
  for (let key in mark) assert.ok(abs(p[key] - mark[key]) < 1e-5, key + ' ' + p[key] + ' vs ' + mark[key])
  assert.equal(p.lift, null)
  Object.assign(p, at, { deck: null })
  ready = false
  boardHouse(p, r)
  leaveHouse(p)
  for (let i = 0; i < 181; i++) if (p.lift) cabinMotion(p, 0.1)
  assert.equal(p.deck, null)
}
console.log('Cold recall, arrival, cancel and skip at twelve landings')
