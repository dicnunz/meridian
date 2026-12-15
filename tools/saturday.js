import { strict as assert } from 'node:assert'
import { pavementCity } from './footways/setup.js'
import { layOut, picnicProps, atSlot } from '../src/borough/gardens/arrangement.js'
import {
  activity,
  guidance,
  setMarket,
  issue,
  layTable,
  release,
  nearPicnic,
  suggestTray,
  prepareGuide,
  trayUnderEye,
} from '../src/borough/gardens/picnic.js'
import { album, almanac, prizes, matching } from '../src/borough/gardens/supper.js'
import { names } from '../src/borough/gardens/fair.js'
import { dinnerTables } from '../src/borough/gardens/terrace.js'
import { setting } from '../src/borough/gardens/cafe.js'
import { measure } from './gardens/shapes.js'
import { takeSeat, sitting, standUp } from '../src/roastery.js'
import { bell } from '../src/bell/survey.js'
import { carry } from '../src/basket.js'
import { Matrix4 } from 'three'
import { unpack, propNames } from '../src/packed.js'
import { marketModels } from '../src/market.js'
import { readFileSync } from 'node:fs'
const stock = Object.fromEntries([...marketModels, ...propNames].map((n, i) => [n, null]))
for (let [labels, file] of [
  [marketModels, 'market'],
  [propNames, 'props'],
])
  unpack(Uint8Array.from(readFileSync('assets/' + file + '.dat')), labels).forEach(
    (g, i) => (stock[labels[i]] = g),
  )

const { min, max, abs, sin, cos, hypot, PI } = Math
measure(setting, 3)
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
dinnerTables(places)
const { stops, tables, seats } = setMarket(places)
let tick = 0
const p = { mode: 'walk', yaw: 0, pitch: 0, now: 1.3, hiker: { gait: 0.25, speed: 0.327, heading: 0 } }
function go({ x, z, yaw, pitch }) {
  p.x = x
  p.z = z
  p.y = 1.72 + get(x - bell.x, z - bell.z)
  p.yaw = yaw
  p.pitch = pitch
  p.now = ++tick * 0.771
  assert(!solid.hit(x - bell.x, p.y, z - bell.z, 0.341))
}
const tried = new Set()
let rays = 0
for (let { s, c, at } of stops) {
  for (let d of [-0.216, 0, 0.216]) {
    for (let v of [2.263, 2.581, 3.011]) {
      let [x, z] = s.pose(c.u + d, v)
      go({ ...at, x: x + bell.x, z: z + bell.z })
      let hit = trayUnderEye(p)
      assert.equal(hit?.c, c)
      assert.equal(hit?.s, s)
      rays++
    }
  }
  go(at)
  const a = activity(p)
  a.use()
  tried.add(p.picnic.list[0].model)
  assert.equal(p.picnic.list[0].model, c.item)
  assert.equal(p.picnic.list[0].stall, s.id)
  const b = nearPicnic(p)
  assert(b)
  assert(guidance(p))
  p.yaw += PI
  assert.notEqual(trayUnderEye(p)?.s, s)
  assert(!activity({ ...p, mode: 'drive' }))
  go(at)
  activity(p).use()
  assert(!p.picnic)
}
assert.equal(stops.length, 144)
assert.equal(tried.size, names.length)
const joints = Array.from({ length: 17 }, () => new Matrix4())
let bits = 0
function inspect(name, x, y, z, a, s) {
  assert(stock[name] && s > 0 && s < 4)
  assert([x, y, z, a, s].every(Number.isFinite))
  bits++
}
let stamps = 0,
  tries = 0
for (let m of prizes) {
  assert(m.n.every((n) => names.includes(n)))
  assert.equal(new Set(m.n).size, 3)
  assert.equal(matching(m.n), m)
  for (let order of [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [1, 0, 2],
    [0, 2, 1],
    [2, 1, 0],
  ]) {
    issue(p, m.i)
    let start = 0
    for (let i of order) {
      const plan = prepareGuide(p, m.i)
      assert(plan.compatible && plan.n.includes(m.n[i]))
      let q = suggestTray(p, [m.n[i]])
      go(q)
      activity(p).use()
      assert(p.picnic)
      const basket = carry(joints, p, p.now + 0.237, p.picnic)
      p.loadedBasket = { ...basket, picnic: p.picnic }
      const before = bits
      picnicProps(p, p.now + 0.529, inspect, (n) => stock[n])
      assert(bits > before + 1)
      assert.equal(p.picnic.list.length, ++start)
      assert(guidance(p))
    }
    p.loadedBasket = null
    let guide = prepareGuide(p, m.i)
    assert(!guide.n.length)
    go(guide.next)
    assert(guidance(p).d < 1e-4)
    assert(takeSeat(p))
    assert.equal(layTable(p, p.now, 12.63), -1)
    assert.equal(p.picnic.list.length, 3)
    for (let i = 0; i < 64; i++) sitting(p, 1 / 60)
    p.now += 1
    let j = layTable(p, p.now, 12.63)
    assert.equal(j, p.cafeSeat.spot.terrace)
    assert.equal(activity(p).picnic.note.i, m.i)
    stamps += +activity(p).picnic.fresh
    assert(!p.picnic && !guidance(p))
    assert.equal(layTable(p, p.now + 0.71, 15.171), j)
    assert.equal(activity(p).picnic.note.hour, 12.63)
    picnicProps(p, p.now + 3, inspect, (n) => stock[n])
    p.cafeSeat.lunch.opened = true
    assert(!activity(p))
    standUp(p)
    assert.equal(layTable(p, p.now + 1, 12.63), -1)
    tries++
  }
}
assert.equal(stamps, prizes.length)
assert.equal(stamps, album().count)
let serialized = ''
const mem = () => ({
  getItem() {
    return serialized
  },
  setItem(k, s) {
    serialized = s
  },
})
const ledger = almanac(mem)
for (let s of album().entries) {
  assert(ledger.keep(s))
  assert(!ledger.keep(s))
}
const fresh = almanac(mem)
assert.deepEqual(fresh.entries, ledger.entries)
assert.deepEqual(fresh.last, ledger.last)
const scrambled = { ...ledger.last, table: '8', i: 1 }
assert(!ledger.keep(scrambled))
serialized = '{'
assert.equal(almanac(mem).count, 0)
serialized = JSON.stringify({ entries: [scrambled], last: scrambled })
assert.equal(almanac(mem).last, null)
for (const omit of [1, 2]) {
  serialized = JSON.stringify({ last: { ...ledger.last, list: ledger.last.list.slice(omit), i: -1 } })
  assert.equal(almanac(mem).last, null)
}
const noStorage = almanac(() => {
  throw Error('No storage')
})
assert(noStorage.keep(ledger.last))
assert.deepEqual(noStorage.last, ledger.last)
let forced = 0
for (let a = 0; a < names.length; a++)
  for (let b = a + 1; b < names.length; b++)
    for (let c = b + 1; c < names.length; c++) {
      const trio = [names[a], names[b], names[c]]
      const list = trio.map((model) => ({ model, at: 0, pitch: suggestTray(p, [model]).pitchNo }))
      layOut({ list, at: 0 }, { x: 0, y: 0, z: 0, angle: 0.15 }, 4, inspect, (n) => stock[n], true)
      layOut({ list, at: 0 }, { x: 0, y: 0, z: 0, angle: PI }, 4, inspect, (n) => stock[n], false)
      forced += +!!matching(trio)
    }
assert.equal(forced, 12)
for (let i of [0, 1, 3, 4]) {
  go(suggestTray(p, [names[i]]))
  activity(p).use()
}
assert.equal(p.picnic.list[2].model, names[4])
assert.equal(p.picnic.list.length, 3)
release(p)
assert(!guidance(p))
console.log({ rays, stamps, tries, bits, forced })
