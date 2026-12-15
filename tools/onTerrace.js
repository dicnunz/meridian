import { measure } from './gardens/shapes.js'
import { coffee, napkin, rattan, sprig, sunlight, table, shadeHeight } from '../src/borough/gardens/cafe.js'
import { dinnerTables, freeChair, tablePosition } from '../src/borough/gardens/terrace.js'
import { pavementCity } from './footways/setup.js'
import { bell } from '../src/bell/survey.js'
import { strict as assert } from 'node:assert'
import { seating, takeSeat, sitting, standUp } from '../src/roastery.js'
const { places, solid, get } = pavementCity(process.argv[2], process.argv[3])
const { sin, cos, abs, max, min, PI, hypot } = Math
measure(table, 3, [98, 816, 2273])
measure(coffee, 3, [54, 477, 2071])
measure(sunlight, 3, [145, 1190, 4141])
measure(rattan, 3, [90, 810, 3116])
measure(napkin, 3, [16, 50, 140])
measure(sprig, 3, [360, 580, 3378])
assert(shadeHeight(0, 0) > 2.94)
for (let j = 0; j < 240; j++) {
  const a = (j * PI) / 120
  const y = shadeHeight(sin(a) * 1.545, cos(a) * 1.545)
  assert(y >= 2.2 && y < 2.36)
  assert.equal(shadeHeight(sin(a) * 1.637, cos(a) * 1.637), 0)
}
dinnerTables(places)
const empty = places.chairs.filter((s) => !s.occupied)
let bad = 0,
  taken = 0,
  furthest = 0
for (const t of places.tables) {
  assert(solid.hit(t.x, t.h + 1.71, t.z, 0.19))
  assert(t.chairs.some((c) => !c.occupied))
  for (let s of t.chairs) {
    const distance = hypot(t.x - s.x, t.z - s.z)
    assert(distance > 0.852 && distance < 1.051)
    assert.equal(t.id, s.table)
    assert(abs(s.h - get(s.x, s.z)) < 0.002)
    assert(abs(hypot(t.x - s.cover[0], t.z - s.cover[1]) - 0.371) < 1e-6)
    assert(solid.hit(s.x, s.h + 1.711, s.z, 0.164))
    if (s.occupied) continue
    let approach = null,
      steps = 0
    for (let a of [0, 0.156, -0.156, 0.378, -0.378]) {
      const u = s.x - 0.91 * sin(s.a + a),
        v = s.z - 0.91 * cos(s.a + a)
      const p = {
        x: bell.x + u,
        y: get(u, v) + 1.72,
        z: bell.z + v,
        mode: 'walk',
        yaw: PI - s.a,
        pitch: -0.19,
        heading: 0,
      }
      if (solid.hit(u, p.y, v, 0.348)) continue
      if (freeChair(p)?.spot.terrace !== s.id) continue
      if (!approach) approach = p
      steps++
    }
    if (!approach) {
      console.log('missed', s.table, s.id)
      bad++
      continue
    }
    const q = approach,
      from = { ...q }
    const entered = seating(q)
    assert.equal(entered?.spot.terrace, s.id)
    assert(takeSeat(q))
    assert.equal(freeChair(q), undefined)
    let last = [q.x, q.y, q.z]
    for (let i = 0; i < 62; i++) {
      sitting(q, 1 / 60)
      furthest = max(furthest, hypot(q.x - last[0], q.y - last[1], q.z - last[2]))
      last = [q.x, q.y, q.z]
    }
    assert(hypot(q.x - bell.x - s.x, q.z - bell.z - s.z, q.y - s.h - 1.267) < 1e-5)
    assert.equal(q.cafeSeat.t, 1)
    assert.deepEqual(q.cafeSeat.spot, tablePosition(s).spot)
    standUp(q)
    assert(!q.cafeSeat)
    for (let field of ['x', 'y', 'z', 'pitch', 'yaw']) assert.equal(q[field], from[field])
    taken++
  }
}
const stats = {
  tables: places.tables.length,
  chairs: places.chairs.length,
  empty: empty.length,
  occupied: places.chairs.length - empty.length,
  taken,
  bad,
  furthest,
  coffee: places.pieces.service.length,
  shade: places.pieces.sunshade.length,
}
console.log(stats)
assert.equal(stats.tables, 22)
assert.equal(stats.chairs, 88)
assert.equal(bad, 0)
assert(taken > 48 && stats.occupied > 31)
assert(furthest < 0.042)
