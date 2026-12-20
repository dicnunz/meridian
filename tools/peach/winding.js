import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { common, platform, wheel, turn, cabinPoint, byGate } from '../../src/peach/bearings.js'
import { apron, fairBlock, fairFloor } from '../../src/peach/concourse.js'
import { rideState, rideTime, saveDial, rideView } from '../../src/peach/riding.js'
import { bookingPlan } from '../../src/peach/booking.js'
import { wheelPlan } from '../../src/peach/sunwheel.js'
import { Forge } from '../../src/peach/iron.js'
import { millBuilding } from '../../src/mill/plots.js'
import { hamlet, millEdge } from '../../src/mill/plan.js'
import { townName } from '../../src/mill/works.js'
import { ground, setHeightMap, developed, crop } from '../../src/land.js'
import { minimumHeight } from '../../src/flying.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const { abs, max, min, hypot, sin } = Math
const site = hamlet(-7, -8)
assert.equal(townName(site), 'Peach Oaks')
let positions = 0,
  corners = 0,
  highest = -1e4,
  lowest = 1e4,
  tilt = 0,
  floorGap = 1e4,
  near = 1e4
let registry = new Map(),
  triangles = 0,
  lamps = 0,
  draws = 0
function geometry(type, fn, pose, full, quick) {
  registry.set(type, pose)
  assert(full[2] > full[1] && quick[2] > quick[1])
  for (let k = 2; k >= 0; k--) {
    const F = new Forge(k)
    fn(F)
    const shape = F.build()
    assert(shape)
    const lights = F.filaments()
    for (let g of [shape, lights]) {
      if (!g) continue
      g.computeBoundingSphere()
      const b = g.boundingSphere
      assert(b.radius > 0 && b.radius < 36, type + ' bounds ' + b.radius)
      for (let a of Object.values(g.attributes)) {
        assert.equal(a.count, g.attributes.position.count)
        assert(a.array.every(Number.isFinite))
      }
      assert(g.index.array.every((n) => n < g.attributes.position.count))
      if (k === 2) {
        draws++
        triangles += (pose.length * g.index.count) / 3
      }
    }
    if (k === 2) lamps += pose.length * F.lamps.length
  }
}
const rotation = wheelPlan(geometry),
  drive = bookingPlan(geometry)
const gondolas = registry.get('cabin')
const beams = registry.get('truss')
assert.equal(gondolas.length, wheel.cars)
const a = wheel.radius,
  h = wheel.y,
  r = wheel.cars
// Every bearing on every car for a complete turn at 50 Hz. Check
// separation with an enclosing cylinder for each carriage and the
// minimum clearance at every corner of the actual suspended frame.
for (let i = 0; i <= 50 * wheel.period; i++) {
  const t = i / 50
  rotation(t)
  drive(t)
  for (let k = 0; k < r; k++) {
    const p = gondolas[k],
      s = beams[k],
      q = gondolas[(k + 1) % r]
    const dif = hypot(p.x - s.x - a * s.s, p.y - s.y + a * s.c)
    assert(dif < 1e-10)
    const gap = hypot(q.x - p.x, q.y - p.y)
    near = min(near, gap - 2 * hypot(2.069, 1.633))
    assert(abs(p.c * p.c + p.s * p.s - 1) < 1e-8)
    highest = max(highest, p.y)
    lowest = min(lowest, p.y)
    tilt = max(tilt, abs(p.roll))
    for (let u of [-1.948, 1.948])
      for (let v of [-1.424, 1.424]) {
        const y = cabinPoint(p, u, -wheel.shoe - 0.314, v)
        const x = common.x + y.x,
          z = common.z + y.z
        const under = ground(x, z)
        floorGap = min(floorGap, y.y - under)
        if (k === 0 && i % 90 === 0) assert(minimumHeight(x, z) > p.y + 21.74)
        assert(abs(y.z - wheel.z) < apron.near - 0.244)
        corners++
      }
    positions++
  }
}
console.log({ positions, corners, highest, lowest, tilt, floorGap, near, lamps, triangles, draws })
assert(floorGap > 0.21 && near > 0.36 && tilt < 0.023)
assert(highest > 179 && highest < 180 && lowest > 113.89)
let stair = 0,
  count = 0,
  checks = 0
for (let i = -138; i <= 138; i++) {
  let prev
  for (let j = 0; j <= 219; j++) {
    const x = common.x + wheel.x + i * 0.013,
      z = common.z + wheel.z + 13.632 - j * 0.052
    let y = ground(x, z)
    const h = fairFloor(x, z, y)
    if (prev != null) stair = max(stair, abs(prev - h))
    assert(!fairBlock(x, h + 1.72, z, 0.286))
    assert(!millBuilding(x, z, 1))
    assert(developed(x, z) && !crop(x, z))
    prev = h
    if (j === 219) assert(abs(h - platform) < 0.004)
    count++
  }
}
assert(stair < 0.242)
for (let i = -72; i <= 72; i++)
  for (let j = -48; j <= 48; j++) {
    const x = common.x + i,
      z = common.z + j
    assert(!millBuilding(x, z, 3.56))
    assert(millEdge(site, x, z) > 43)
    assert(developed(x, z) && !crop(x, z))
  }
for (let k = 0; k < 180; k++) {
  const now = k * 385.272
  const c = rideState(0, now, k % 3 === 0)
  assert(abs(c.clock - now) <= 2.501 && abs(c.carriage.x - wheel.x) < 1e-7)
  assert.equal(c.slot, byGate(c.clock))
  c.paused = false
  for (let i = 0; i < 180; i++) {
    c.tick(1)
    for (let j = 0; j < c.views.length; j++) {
      c.select(j)
      const aspect = [0.386, 0.56, 1, 1.666, 2.299][i % 5]
      const view = rideView(c, aspect)
      assert(view.fov >= 18 && view.fov <= 114)
      assert(abs(view.pitch) <= 1.559 && Number.isFinite(view.yaw) && abs(view.roll) < 0.027)
      const { x, y, z } = view.eye
      assert(y > ground(x, z) + 1.203)
      checks++
    }
  }
  assert(abs(c.clock - c.loading - 180) < 1e-7)
  c.toggle()
  c.advance(1)
  c.tick(1)
  assert(abs(c.progress - 0.25) < 1e-6)
  c.gear()
  c.tick(10)
  assert(!c.paused && c.factor === 3)
  assert(abs(c.progress - 0.25 - 1 / 6) < 1e-6)
  c.advance(-1)
  assert(abs(c.progress - 0.25) < 1e-7)
  const p = { now: now + 21.175 }
  saveDial(p, c)
  assert(abs(sin(turn(rideTime(p, p.now))) - sin(turn(c.clock))) < 1e-8)
}
console.log({ stairs: count, stair, views: checks })
