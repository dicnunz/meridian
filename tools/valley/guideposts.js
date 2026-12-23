// Exercise the two production vertex formats and the real collision
// partitions. Clearing a single reflector must never disable a rail.
import { readFileSync } from 'node:fs'
import { surveyImage } from '../encode.js'
import assert from 'node:assert/strict'
import { setHeightMap, ground, C } from '../../src/land.js'
import { attachPosts, postMotion, postState, leanPost } from '../../src/roads/delineators.js'
import { brushMarkers } from '../../src/roads/roadContact.js'
import { roadside } from '../../src/roads/furniture.js'
import { roadsideAt, roadsideBarrier, reflector, fenceSize } from '../../src/fences.js'
import { metre } from '../../src/roads/chain.js'
import { streets } from '../../src/roads/state.js'
import { vehicle } from '../../src/motors/impacts.js'
import { Casting } from '../../src/works/casting.js'
import { worksGeometry } from '../../src/works/transfer.js'
import { shoreline as E } from '../../src/works/bounds.js'
import { border } from '../../src/works/verges.js'
import { markerPosts, rails, poles, roadside as inYard } from '../../src/works/paddock.js'
import { stand, freeBay } from '../../src/motors/claims.js'
import { sensors } from '../../src/motors/onboard.js'
import { contactForce } from '../../src/valley/padFeedback.js'
const { max, min, abs, sin, cos, hypot, floor } = Math
setHeightMap(process.env.SURVEY ? readFileSync(process.env.SURVEY) : surveyImage().rgba)
const net = streets()
const target = +(process.argv[2] || 54)
const yardHeight = (x, z) => ground(x + E.x, z + E.z) - E.y
const cast = new Casting()
border(cast, yardHeight)
const steel = cast.finish().find((o) => o.guides)
const yard = worksGeometry(steel)
attachPosts(yard, steel.guides)
const counters = {
  yard: 0,
  road: 0,
  rigid: 0,
  trials: 0,
  vertices: 0,
  contacts: 0,
  tests: 0,
  highest: 0,
  maxError: 0,
  parked: 0,
  streamed: 0,
  lapped: 0,
}
let t = 10
function compare(a, d, delta) {
  const { position: g, normal: v, start, x, y, z, n } = a
  let top = -Infinity,
    length = 0
  const nx = d.x,
    nz = d.z
  for (let i = 0; i < n; i++) {
    const k = start + i
    const px = g.getX(k) - x,
      py = g.getY(k) - y,
      pz = g.getZ(k) - z
    const dx = a.shape[i * 3] - x,
      dy = a.shape[i * 3 + 1] - y,
      dz = a.shape[i * 3 + 2] - z
    const mismatch = abs(hypot(px, py, pz) - hypot(dx, dy, dz))
    counters.maxError = max(mismatch, counters.maxError)
    assert(mismatch < 0.0034)
    if (v) assert(abs(hypot(v.getX(k), v.getY(k), v.getZ(k)) - 1) < 0.0001)
    top = max(top, py)
    length = max(length, nx * px + nz * pz)
    if (!delta) assert(px === dx && py === dy && pz === dz)
    counters.vertices++
  }
  if (delta > 1.51) {
    assert(length > 0.87 && top < 0.138)
    counters.highest = max(counters.highest, top)
  }
}
function probe(x, y, z, place) {
  const a = postState(x, z).post
  assert(a && a.n >= 96 && a.start >= 0 && a.start + a.n <= a.position.count)
  const read = sensors()
  const body = vehicle({}, 5, x, z, 0, 0)
  const p = {
    mode: 'drive',
    dynamics: { hull: body, gear: 0, rpm: 850 },
    heading: 0,
    model: 5,
    x,
    y: y + 1.3,
    z,
    now: t,
    v: 0,
    driveCam: 0,
    yaw: 0,
  }
  assert(read(p, t, false))
  for (const angle of [0, 1.47, 2.873, -2.483]) {
    for (const speed of [4, -13.4, 36]) {
      vehicle(body, 5, x, z, angle, speed)
      const state = { ...body }
      const last = p.markerTap
      p.v = speed
      p.heading = p.yaw = angle
      p.now = t
      leanPost(p, body, x, z, y + 10, 0, 0)
      assert(!postState(x, z).motion)
      body.fromX = x - body.vx / 24
      body.fromZ = z - body.vz / 24
      brushMarkers(p, body)
      assert.deepEqual(body, { ...state, fromX: body.fromX, fromZ: body.fromZ })
      assert(p.markerTap && p.markerTap !== last)
      assert(contactForce(p, 1.2)[1] > 0.04)
      const sound = read(p, p.now, false)
      assert(sound.brush && !sound.shock && !sound.contact)
      assert(abs(sound.brush.speed - abs(speed)) < 1e-7)
      assert(!read(p, p.now, false).brush)
      const d = postState(x, z).motion
      assert(d && d.bend > 1.52)
      assert(abs(d.x * body.vx + d.z * body.vz - abs(speed)) < 1e-7)
      counters.contacts++
      for (let k = 0; k <= 6; k++) {
        p.now = t + k * 0.033
        body.fromX = x
        body.fromZ = z
        brushMarkers(p, body)
        postMotion(p.now)
        assert(d === postState(x, z).motion)
        assert(a.angle === d.bend && p.markerTap.at === t)
      }
      compare(a, d, 1.539)
      // The base and the tip can be on opposite sides of the rear bumper.
      // Test a pin by the wheelbase and then by the tip with the base clear.
      // Parking on a bridge well above must never hold a post below it.
      const id = speed < 0 ? 0 : 'yield'
      const delta = speed === 36 ? body.half + 0.69 : 0
      const bay = {
        id,
        moved: true,
        x: x + delta * d.x,
        y,
        z: z + delta * d.z,
        colour: 5 * 16,
        s: body.s,
        c: body.c,
        heading: angle,
      }
      stand({ ...bay, y: y + 6.4 })
      assert.equal(d.holder, null)
      stand(bay)
      assert.equal(d.holder, id)
      p.now += 36.17
      postMotion(p.now)
      assert.equal(a.angle, d.bend)
      const version = (a.position.data || a.position).version
      for (let j = 0; j < 9; j++) postMotion(p.now)
      assert.equal((a.position.data || a.position).version, version)
      freeBay(id)
      assert.equal(d.holder, null)
      assert.equal(postState(x + C, z).motion, d)
      assert.equal(postState(x - C, z).post, a)
      counters.lapped += 2
      counters.parked++
      postMotion(p.now + 0.256)
      assert(a.angle < -0.32 && a.angle > -0.69)
      compare(a, d, -0.44)
      postMotion(p.now + 1.4)
      assert(a.angle === 0 && !postState(x, z).motion)
      compare(a, d, 0)
      counters.trials++
      t = p.now + 2
    }
  }
  counters[place]++
}
for (const p of markerPosts) {
  const x = E.x + p.x,
    z = E.z + p.z,
    y = ground(x, z)
  assert(inYard(x, y + 1, z, 0.22) && !inYard(x, y + 1, z, 0.22, true))
  probe(x, y, z, 'yard')
}
for (const p of [...rails.flat(), ...poles]) {
  assert(inYard(p.x + E.x, 6, p.z + E.z, 0.113, true))
  counters.rigid++
}
yard.dispose()
for (const p of markerPosts) assert(!postState(p.x + E.x, p.z + E.z).post)
const seen = new Set()
for (let i = 0; i < net.edges.length * 5 && counters.road < target; i++) {
  const edge = net.edges[(i * 8737) % net.edges.length]
  const at = metre(edge, edge.length * (0.11 + 0.18 * (i % 5)))
  const a = floor(at.x / fenceSize),
    b = floor(at.z / fenceSize)
  const id = a + '|' + b
  if (seen.has(id)) continue
  seen.add(id)
  const list = roadsideAt(a, b)
  const soft = list.filter((o) => o.kind === reflector)
  for (const o of list)
    if (o.kind !== reflector) {
      const { x, y, z } = o.a
      assert(roadsideBarrier(x, y + 1, z, 0.243, true) === roadsideBarrier(x, y + 1, z, 0.243, false))
      counters.tests++
    }
  if (!soft.length) continue
  const g = roadside(a * fenceSize, b * fenceSize)
  const initial = g.attributes.position.array.slice()
  for (const o of soft) {
    const { x, y, z } = o.a
    assert(roadsideBarrier(x, y + 1, z, 0.161))
    assert(!roadsideBarrier(x, y + 1, z, 0.161, true))
    probe(x, y, z, 'road')
  }
  assert.deepEqual(g.attributes.position.array, initial)
  // Lose the tile while rolling across the post and reconstruct it.
  const { x, y, z } = soft[0].a
  const car = vehicle({}, 1, x, z, 1.635, 11)
  const p = { now: t, y: y + 1.38 }
  leanPost(p, car, x, z, y, 0, 0)
  const motion = postState(x, z).motion
  assert(motion)
  postMotion(t)
  const oldPost = postState(x, z).post
  const g2 = roadside(a * fenceSize, b * fenceSize)
  g.dispose()
  postMotion(t)
  const revived = postState(x, z).post
  assert(revived && revived !== oldPost)
  assert.equal(revived.angle, motion.bend)
  compare(revived, motion, motion.bend)
  postMotion(t - 0.2)
  assert.equal(revived.angle, 0)
  assert.deepEqual(g2.attributes.position.array, initial)
  counters.streamed++
  g2.dispose()
  t += 2
  for (const o of soft) assert(!postState(o.a.x, o.a.z).post)
}
assert(counters.road >= target)
console.log(JSON.stringify(counters))
