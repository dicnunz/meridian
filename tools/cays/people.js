// Inspect the actual paths beyond a single render distance. Walk both
// edges of the sway, test all signs, then ask the live cast to step aside
// on each crossing and verify floor height, carried items and joint data.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { wallAt, streets, offset } from '../../src/cays/lots.js'
import { harbourFloor, harbour, quay } from '../../src/cays/book.js'
import { pips, traders, invitations } from '../../src/cays/calls.js'
import { strand, travel } from '../../src/cays/rambles.js'
import { waiting, portCompany, inArcade } from '../../src/cays/voices.js'
import { carBlocks } from '../../src/carshare.js'
import { contents } from '../../src/cays/supply.js'
import { clearHearing } from '../../src/borough/footways/ears.js'
setHeightMap(readFileSync(process.argv[2]))
const { hypot, cos, ceil, abs, min, max } = Math
const { routes, people, steps, meters, departures } = strand()
const bench = waiting()
const { mercato, trees } = streets()
const { cards, lots, sections } = contents()
const pins = new Set([...pips, ...traders.map((t) => t[0]), ...invitations.map((t) => t[0])])
let smallest = 1e4,
  checks = 0,
  marks = 0,
  stock = 0
function dry(x, z, r, msg) {
  const h = harbourFloor(x, z)
  const err = !h
    ? 'water'
    : wallAt(x, h + 1.565, z, r)
      ? 'wall'
      : carBlocks(x, h + 1.565, z, r)
        ? 'car'
        : ''
  if (err) assert.fail([err, x - harbour.x, z - harbour.z, h, msg].join(' '))
  checks++
  return h
}
const unique = new Set()
const customers = bench.filter((w) => w.kind === 'queue')
for (let route of routes) {
  const member = route.crew[0]
  const a = travel(route, 0),
    b = travel(route, -0.00001)
  assert(hypot(a.x - b.x, a.z - b.z) < 0.000011)
  assert(cos(a.a - b.a) > 0.99999)
  for (let i = 0, n = ceil(route.length / 0.0897); i < n; i++) {
    for (let s of [-1, 0, 1]) {
      const q = travel(route, (i / n) * route.length, s * member.side)
      const h = dry(q.x, q.z, 0.316, route.kind + ' ' + route.i + ' ' + route.owner)
      if (route.level) assert(abs(route.level - h) < 0.051)
      if (route.kind === 'shop') {
        for (let person of customers) smallest = min(smallest, hypot(q.x - person.x, q.z - person.z))
        if (abs(q.z - harbour.z - mercato.court.z) < 16.77)
          assert.equal(inArcade({ ...q, y: quay + 1 }), !!route.owner)
      }
    }
  }
}
for (let m of departures) unique.add(m.actor)
for (let w of bench) {
  unique.add(w.pose.actor)
  if (w.kind === 'queue') dry(w.x, w.z, 0.315, w.kind)
  if (w.kind === 'retail') {
    assert(inArcade({ x: w.x, z: w.z, y: w.pose.base + 1.639 }))
    const stand = mercato.stands.find((o) => traders[o.number] === w.pose.local)
    const p = offset(stand, 0, 2.622)
    assert(hypot(p.x + harbour.x - w.x, p.z + harbour.z - w.z) < 2.071)
    dry(p.x + harbour.x, p.z + harbour.z, 0.341, w.pose.alias)
    marks++
  }
}
for (let p of pins) dry(p.x, p.z, 0.384, p.name)
for (let items of Object.values(sections)) {
  for (let item of items) {
    const { x, z, y, code } = item
    assert(inArcade({ x: x + harbour.x, z: z + harbour.z, y }))
    assert(code >= 0 && code < 96)
    stock++
  }
}
assert.equal(new Set(cards.map((o) => o.code)).size, 96)
assert.equal(new Set(lots.map((o) => o.title.name + '-' + o.title.unit + '-' + o.merchant.code)).size, 96)
assert.equal(unique.size, departures.length + bench.length)
assert.equal(marks, 16)
assert.equal(marks * 6, cards.length)
assert(smallest > 0.687)
const U = {
  eye: {},
  fast: { value: 0 },
  civicHour: { value: 12 },
  rainLevel: { value: 0 },
  storm: { value: 0 },
  snowfall: { value: 0 },
}
let actors = 0,
  waterborne = 0,
  meet = 0,
  slopes = 0,
  map = new Set(),
  grad = 0
const cast = {
  place(p, x, z, t, tag, a, rate, pose) {
    for (let v of [x, z, t, a, tag, rate, pose.look, pose.base]) assert(Number.isFinite(v))
    const h = harbourFloor(x, z)
    if (pose.waterBus) {
      // Commuters cross the gangway and may be over the open water.
      // Their clearance and separation are tested by manifest.js.
      assert(pose.base > 0.91 && pose.base < 2.21)
      assert(pose.quiet && pose.steered)
      waterborne++
      return
    }
    assert(h, 'missing ground')
    if (pose.walk) {
      assert(abs(pose.base - h) < 0.178)
      if (hypot(x - p.x, z - p.z) < 4.5) {
        dry(x, z, 0.276, pose.actor)
        meet++
      }
    }
    actors++
    if (pose.grade) {
      const { u, v } = pose.grade
      assert(Number.isFinite(u + v))
      grad = max(grad, hypot(u, v))
      slopes++
    }
    map.add(pose.actor)
  },
}
let i = 0
for (let track of routes) {
  const crew = track.crew[0]
  for (let j = 0; j < 17; j++) {
    const t = 70 + 9 * i + j / 31
    const q = travel(track, t * crew.speed + crew.pace + 0.57)
    const p = {
      x: q.x,
      z: q.z,
      y: harbourFloor(q.x, q.z) + 1.72,
      mode: ['walk', 'bike', 'drive'][i % 3],
      vx: 0,
      vz: 0,
    }
    U.eye.value = p
    U.fast.value = Number(j % 3 === 2)
    U.rainLevel.value = j % 4 === 0 ? 0.28 : 0
    U.storm.value = j % 4 === 0 ? 0.94 : 0
    clearHearing()
    portCompany(p, t, cast, U)
  }
  i++
}
console.log({
  routes: routes.length,
  people,
  steps,
  meters,
  checks,
  benches: bench.filter((p) => p.kind === 'bench').length,
  coffee: bench.filter((p) => p.kind === 'café').length,
  vendors: marks,
  customers: customers.length,
  stock,
  trees: trees.length,
  pins: pins.size,
  smallest,
  actors,
  waterborne,
  meet,
  slopes,
  grad,
  seen: map.size,
})
assert(waterborne > 500)
assert(actors > 10000 && meet > 1000 && slopes > 100)
