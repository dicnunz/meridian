import { arrangements } from '../../src/cays/arrangements.js'
import { packets } from '../../src/cays/packetBoat.js'
import { terminals } from '../../src/cays/terminals.js'
import { admiralty } from '../../src/cays/admiralty.js'
import { lanternRoom } from '../../src/cays/fresnel.js'
import { ironSteps } from '../../src/cays/winding.js'
import { watchHouse } from '../../src/cays/keep.js'
import { creepers } from '../../src/cays/creepers.js'
import { shindig } from '../../src/cays/shindig.js'
import { rentals } from '../../src/cays/hire.js'
import { kiosks } from '../../src/cays/kiosks.js'
import { orrery } from '../../src/cays/orrery.js'
import { bloom } from '../../src/cays/bloom.js'
import { bakeryRows } from '../../src/cays/bread.js'
import { pantry } from '../../src/cays/pantry.js'
import { barrows } from '../../src/cays/barrows.js'
import { awning } from '../../src/cays/awning.js'
import { oranges } from '../../src/cays/mercato.js'
import { drays } from '../../src/cays/dray.js'
import { stowage } from '../../src/cays/stowage.js'
import { hoists } from '../../src/cays/hoists.js'
import { addresses } from '../../src/cays/placards.js'
import { wet } from '../../src/cays/wet.js'
import { vespers } from '../../src/cays/vespers.js'
import { towers, clockFaces } from '../../src/cays/towers.js'
import assert from 'node:assert/strict'
import { Joiner } from '../../src/cays/joiner.js'
import { quays } from '../../src/cays/quays.js'
import { crossings } from '../../src/cays/arches.js'
import { warehouses } from '../../src/cays/masonry.js'
import { lamplight } from '../../src/cays/lamps.js'
import { lanternChart } from '../../src/cays/albedo.js'
import { signs } from '../../src/cays/printshop.js'
import { streets } from '../../src/cays/lots.js'
const { hypot, max } = Math
const cut = []
let draws = 0,
  geometry = 0,
  triangles = 0,
  lumens = 0,
  count = 0
const estimates = []
let positions = [
  [-37, 4.9, -72],
  [-127, 4.9, -54],
  [-87, 2.1, -62],
  [59, 4.9, 57],
  [29, 72, 156],
  [213, 4.8, -397],
  [-462, 623, 481],
]
for (const at of positions)
  for (let quality = 0; quality < 2; quality++)
    estimates.push({ at, quality, total: 0, objects: 0, byStyle: {} })
function add(name, draw, pop, range, quick = range) {
  assert(pop.length > 0)
  assert.equal(range.length, quick.length)
  assert.equal(typeof range.at(-1), 'number')
  let ref,
    reach = 0
  const group = []
  for (let i = 0; i < range.length; i++) {
    const f = new Joiner(range.length - 1 - i)
    draw(f)
    const g = f.build()
    const lamps = f.lights.length
    for (const l of f.lights) assert(l.every(Number.isFinite))
    let n = 2 * lamps
    if (g) {
      g.computeBoundingSphere()
      ref ??= g.boundingSphere.center
      reach = max(reach, ref.distanceTo(g.boundingSphere.center) + g.boundingSphere.radius)
      const a = g.attributes
      const points = a.position.count
      assert(points > 0)
      for (const attr of Object.values(a)) {
        assert.equal(points, attr.count)
        assert(attr.array.every(Number.isFinite))
        geometry += attr.array.byteLength
      }
      geometry += g.index.array.byteLength
      assert(g.index.array.every((x) => x >= 0 && x < points))
      assert(g.boundingSphere.radius < 251 && g.boundingSphere.radius > 0.05)
      assert(a.facet)
      n += g.index.count / 3
      draws++
    }
    group.push(n)
    if (i === 0) {
      triangles += pop.length * n
      count += pop.length
      lumens += pop.length * lamps
    }
  }
  if (!ref) return
  for (const o of pop) {
    for (const key of ['x', 'y', 'z', 'sx', 'sy', 'sz', 's', 'c', 'code', 'ink'])
      assert(Number.isFinite(o[key]), key + ' ' + name)
    assert(Math.abs(o.s * o.s + o.c * o.c - 1) < 1e-8)
    if (o.hidden) continue
    const x = o.x + o.c * ref.x * o.sx + o.s * ref.z * o.sz,
      y = o.y + o.sy * ref.y,
      z = o.z + o.c * ref.z * o.sz - o.s * ref.x * o.sx
    for (let s of estimates) {
      const [a, b, c] = s.at
      const dist = max(0.001, hypot(x - a, y - b, z - c) - reach * max(o.sx, o.sy, o.sz))
      const i = (s.quality ? range : quick).findIndex((v) => v >= dist)
      if (i < 0) continue
      s.total += group[i]
      s.objects++
      const key = name.startsWith('wall') ? 'walls' : name.startsWith('link') ? 'links' : name
      s.byStyle[key] = (s.byStyle[key] || 0) + group[i]
    }
  }
  if (!/^wall|^link/.test(name)) cut.push({ name, count: pop.length, group, radius: +reach.toFixed(2) })
}
for (const fn of [
  arrangements,
  packets,
  terminals,
  admiralty,
  lanternRoom,
  ironSteps,
  watchHouse,
  creepers,
  shindig,
  rentals,
  kiosks,
  orrery,
  bloom,
  bakeryRows,
  pantry,
  barrows,
  awning,
  oranges,
  drays,
  stowage,
  hoists,
  addresses,
  wet,
  vespers,
  quays,
  crossings,
  warehouses,
  lamplight,
  towers,
])
  fn(add)
console.log({ draws, bytes: geometry, elements: count, fullPopulation: triangles, lights: lumens })
console.table(cut)
for (const q of estimates) {
  const ids = Object.entries(q.byStyle)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
  console.log(q.at.join(' '), q.quality, q.objects, q.total, JSON.stringify(ids))
}
const map = lanternChart().image
assert.equal(map.width * map.height * 4, map.data.length)
for (const lot of streets().lots) {
  const x = Math.floor(lot.x + map.width * 0.5),
    z = Math.floor(lot.z + map.height * 0.5)
  const i = 4 * (x + z * map.width)
  assert(map.data[i] >= lot.shape.eaves * lot.sy)
}
assert.equal(signs.length, 64)
assert.equal(new Set(signs.map((c) => c[0])).size, 64)

const { clocks, hours, minutes, tick } = clockFaces()
assert.equal(clocks.length, 2)
assert.equal(hours.length + minutes.length, 16)
let i = 0
for (let second = 0; second < 86400; second += 3) {
  tick(second / 3600)
  for (const batch of [hours, minutes]) {
    for (const hand of batch) {
      const ratio = second / (batch === hours ? 43200 : 3600)
      const theta = hand.roll + ratio * Math.PI * 2
      assert(Math.abs(Math.sin(theta)) < 1e-10 && Math.cos(theta) > 0.999999)
      const l = clocks.find((o) => hypot(hand.x - o.x, hand.z - o.z) < 9)
      assert(l && hand.y === l.y + l.sy * 39.731)
      const u = (hand.x - l.x) * hand.c - (hand.z - l.z) * hand.s
      const v = (hand.z - l.z) * hand.c + (hand.x - l.x) * hand.s
      assert(
        Math.abs(u) < 1e-8 && Math.abs(v / l.sz - (7.023 + 0.416 + (batch === hours ? 0 : 0.091))) < 1e-8,
      )
      i++
    }
  }
}
console.log(i, 'clock hand placements')
