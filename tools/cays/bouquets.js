// Geometry, camera and persistence of the playable florist.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { carBlocks } from '../../src/carshare.js'
import { wallAt } from '../../src/cays/lots.js'
import { local, quay, harbour, harbourFloor, global } from '../../src/cays/book.js'
import { portAction } from '../../src/cays/actions.js'
import { florist } from '../../src/cays/calls.js'
import { approach, fieldFor, portJourney } from '../../src/cays/laneGuide.js'
import { arrangements, stake } from '../../src/cays/arrangements.js'
import { contents } from '../../src/cays/supply.js'
import { turntable, glass, frameHead, hitFlower } from '../../src/cays/floristLens.js'
import {
  stands,
  stems,
  atCounter,
  tau,
  inventory,
  fileGarden,
  flowerValid,
  mixGarden,
  flowerScore,
  journal,
  initial,
  offer,
  deliver,
  letters,
  bouquetCode,
  petals,
} from '../../src/cays/floristry.js'
import { PerspectiveCamera, Vector3 } from 'three'

setHeightMap(readFileSync(process.argv[2]))
const { hypot, min, max, sin, cos, abs, ceil } = Math
const { tables, lawns } = stands()
assert.equal(tables.length, 3)
assert.equal(lawns.length, 7)
assert.equal(stems.length, 19)
assert.equal(petals.length, 12)
let shortest = Infinity,
  longest = 0,
  metres = 0,
  segments = 0,
  jobs = 0,
  probes = 0
const foot = (p) => ({ ...p, mode: 'walk', y: harbourFloor(p.x, p.z) + 1.72 })
const counters = [florist, ...tables.map((v) => global(v.x + 1.924 * v.s, v.z + 1.924 * v.c))]
for (let v of tables) {
  assert.equal(atCounter(v.x + 1.97 * v.s, v.z + 1.97 * v.c), v)
  for (let d of [-5, -2, -0.25, 0, 4.73]) assert.notEqual(atCounter(v.x + d * v.s, v.z + d * v.c), v)
}
function checkFoot(q) {
  const { x, y, z } = foot(q)
  assert.ok(local(x, z) && y > quay)
  assert.ok(!wallAt(x, y, z, 0.305) && !carBlocks(x, y, z, 0.305))
  probes++
}
for (let shop of counters) {
  checkFoot(shop)
  assert.ok(approach(shop).length)
  assert.equal(portAction(foot(shop))?.label, 'Arrange flowers')
  for (let v of lawns) {
    checkFoot(v.call)
    const centre = hypot(v.x - v.o.x, v.z - v.o.z)
    assert.ok(centre - 0.178 > 3.989 && centre + 0.178 < 4.407)
    for (let j = 0; j < 32; j++) {
      // No snag on a raised separator, even under the widest gilt collar.
      const a = (j * tau) / 32
      const reach = (v.x - v.o.x) * sin(a) + (v.z - v.o.z) * cos(a)
      if (reach < 0) continue
      const side = abs((v.x - v.o.x) * cos(a) - (v.z - v.o.z) * sin(a))
      assert.ok(side - 0.011 > 0.178)
      if (j % 2) assert.ok(side - 0.163 > 0.178)
    }
    assert.ok(approach(v.call).length > 0)
    for (let [a, b] of [
      [shop, v.call],
      [v.call, shop],
    ]) {
      const trip = portJourney(fieldFor(b), foot(a))
      assert.ok(trip?.total > 0)
      jobs++
      metres += trip.total
      shortest = min(shortest, trip.total)
      longest = max(longest, trip.total)
      const { points } = trip.line
      for (let j = 1; j < points.length; j++) {
        segments++
        const [x, z] = points[j - 1]
        const [x1, z1] = points[j]
        const n = ceil(hypot(x1 - x, z1 - z) / 0.104)
        for (let k = 0; k < n; k++) checkFoot(global(x + ((x1 - x) * k) / n, z + ((z1 - z) * k) / n))
      }
    }
  }
}
console.log({ jobs, metres, shortest, longest, segments, probes })
const deny = () => {
  throw new Error('blocked')
}
const blank = inventory(() => null)
assert.deepEqual(inventory(deny), blank)
assert.ok(!fileGarden(blank, deny))
for (let raw of [null, undefined, '', 'broken', 'false', '[9]', '{"gifts":{}}', '{"parcel":1}'])
  assert.deepEqual(
    inventory(() => raw),
    blank,
  )
for (let key of ['vase', 'glaze', 'flowers'])
  for (let bad of [true, null, false, -1, 99, 0.13, {}, '0', []]) {
    const q = initial(2)
    q[key] = bad
    assert.ok(!flowerValid(q))
    const read = inventory(() => JSON.stringify({ draft: q, parcel: 4, request: null, gifts: [q] }))
    assert.deepEqual(read, blank)
  }
let combos = 0,
  post = 0
for (let i of letters) {
  const v = lawns[i.i]
  assert.ok(i.garden === v.call.name)
  let sales = new Set()
  for (let j = 0; j < 1000; j++) {
    const q = mixGarden(i.i, j, true)
    assert.ok(flowerValid(q) && flowerScore(q, i.i) === 2)
    assert.equal(offer(q, i.i), v.call)
    assert.equal(portAction(foot(v.call)).label, 'Place flowers for ' + i.who)
    const signature = bouquetCode(q)
    q.flowers[1] = (q.flowers[1] + 1) % 12
    assert.equal(bouquetCode(journal.draft), signature)
    assert.ok(!deliver((i.i + 2) % 7))
    assert.ok(deliver(i.i))
    assert.ok(!deliver(i.i))
    assert.equal(portAction(foot(v.call)).label, 'Read the garden note')
    let text = ''
    assert.ok(fileGarden(journal, (s) => (text = s)))
    assert.ok(text.length < 1280)
    assert.deepEqual(
      inventory(() => text),
      journal,
    )
    sales.add(signature)
    combos++
  }
  assert.ok(sales.size > 192)
}
const goods = contents()
const batches = new Map()
const display = arrangements((name, gen, units, near, fast, opt) => {
  batches.set(name, { units, opt })
})
for (let i = 0; i < 12; i++) {
  for (let j = 0; j < 7; j++) journal.gifts[j].flowers.fill(i)
  const studio = turntable(tables[i % 3], initial(2))
  studio.choose(3)
  studio.insert(i)
  studio.step(0.29)
  display({ pastime: { petal: studio } }, 41.616)
  for (let [key, q] of batches) {
    const used = q.opt.used
    assert.ok(used >= 0 && used <= q.units.length)
    if (key.startsWith('stem-')) assert.equal(used, key === 'stem-' + petals[i].form ? 152 : 0)
    for (let o of q.units.slice(0, used)) {
      for (let k of ['x', 'y', 'z', 'sx', 'sy', 'sz', 's', 'c']) assert.ok(Number.isFinite(o[k]))
      assert.ok(!o.hidden)
      post++
    }
  }
  assert.equal(goods.lots.filter((o) => o.hidden).length, 2)
  assert.equal(goods.cards.filter((o) => o.hidden).length, 2)
  display({}, 49)
  assert.ok(!goods.cards.some((o) => o.hidden) && !goods.lots.some((o) => o.hidden))
}
let frames = 0,
  picked = 0,
  single = 0
const camera = new PerspectiveCamera()
const vec = new Vector3()
const screens = [
  [320, 310],
  [320, 480],
  [390, 844],
  [360, 740],
  [432, 932],
  [540, 312],
  [568, 320],
  [640, 375],
  [768, 1024],
  [844, 390],
  [1024, 480],
  [1024, 578],
  [910, 1180],
  [1440, 900],
  [1600, 730],
  [2160, 900],
  [2560, 1440],
]
for (let spot of [...tables, ...lawns]) {
  const studio = turntable(spot, initial(0), true)
  for (let k of stems) {
    studio.pick(k.i)
    const orig = bouquetCode(studio.q)
    const q = studio.q
    for (let j = 0; j < 12; j++) {
      studio.insert(j)
      assert.ok(studio.q.flowers.every((x, l) => (l === k.i ? x === j : x === q.flowers[l])))
      single++
    }
    while (studio.back()) {}
    assert.equal(bouquetCode(studio.q), orig)
  }
  studio.choose(2)
  studio.colour()
  studio.pot()
  assert.ok(studio.q.vase === 1 && studio.q.glaze === 1)
  for (let [w, h] of screens)
    for (let j = 0; j < 18; j++) {
      studio.spinBy(tau / 18, 0)
      for (let view = 0; view < 3; view++) {
        studio.style(view)
        studio.step(0.016)
        const lens = glass(studio, w / h, w, h)
        camera.fov = lens.fov
        camera.aspect = lens.aspect
        camera.updateProjectionMatrix()
        camera.position.set(lens.x, lens.y, lens.z)
        camera.rotation.set(-lens.pitch, lens.a, 0, 'YXZ')
        camera.updateMatrixWorld(true)
        for (let k of stems) {
          const point = frameHead(studio, lens, k)
          assert.ok(point.d > 0.14 && point.r > 0)
          const o = {}
          stake(o, spot, spot.a + studio.spin, k, studio.t)
          vec.set(harbour.x + o.x, o.y, harbour.z + o.z).project(camera)
          assert.ok(
            abs(((vec.x + 1) * w) / 2 - point.x) < 0.0001 && abs(((1 - vec.y) * h) / 2 - point.y) < 0.0001,
          )
          frames++
          if (view === 1) {
            assert.ok(abs(vec.x) < 1 && abs(vec.y) < 1)
            assert.equal(hitFlower(studio, lens, point.x, point.y), k.i)
            picked++
          }
        }
      }
    }
}
console.log({ combos, post, single, frames, picked })
