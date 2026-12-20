// Drive every route, hold up the line and release it. Run the same
// circulation and headway solver used in the walkable browser build.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { circulation } from '../../src/cays/avenues.js'
import { routes, roadAt } from '../../src/cays/tidalRoad.js'
import { harbour, harbourFloor } from '../../src/cays/book.js'
import { streets } from '../../src/cays/lots.js'
import { pickupSpot, byCar, boardAuto, returnToBay } from '../../src/carshare.js'
setHeightMap(readFileSync(process.argv[2]))
const { max, min, abs, round, hypot, atan2 } = Math
const lanes = routes()
const stream = circulation()
let slow = 0,
  fast = 0,
  merges = 0,
  stops = 0,
  ticks = 0,
  poses = 0,
  following = Infinity,
  clearance = Infinity,
  travel = 0,
  served = 0
const loop = (lane, d) => abs(d - lane.length * round(d / lane.length))
function sample(p, dt) {
  p.now += dt
  stream.observe(p)
  ticks++
  for (let c of stream.cars) {
    const gap = loop(c.lane, c.d - c.lead.d)
    following = min(gap, following)
    poses++
    fast = max(c.velocity, fast)
    if (!(gap > 6.985 && c.velocity >= 0 && c.velocity < 12)) assert.fail([gap, c.id, c.velocity])
    if (c.velocity < 0.6) slow++
  }
}
for (let lane of lanes) {
  const at = roadAt(lane, lane.steps[0].out + lane.steps[0].length * 0.41)
  const heading = atan2(at.fx, -at.fz)
  let p = {
    mode: 'drive',
    x: at.x,
    z: at.z,
    y: harbourFloor(at.x, at.z) + 1.58,
    heading,
    yaw: heading,
    v: 0,
    now: 100 * lane.index,
  }
  stream.reset()
  for (let i = 0; i < 1079; i++) {
    sample(p, 1 / 36)
    if (stream.occupied(p.x, p.y, p.z, 1.141)) assert.fail([lane.index, 'held', i])
  }
  const queue = stream.cars.filter((q) => q.velocity < 0.43 && q.lane === lane)
  if (!queue.length) assert.fail('no one yielded ' + lane.index)
  stops += queue.length
  // Move the player off the road and let traffic catch up.
  const before = queue.map((q) => q.progress)
  p.mode = 'fly'
  p.y = 58
  for (let i = 0; i < 630; i++) sample(p, 1 / 37)
  for (let i = 0; i < before.length; i++) assert(queue[i].progress - before[i] > 20)
  p.mode = 'drive'
  p.y = harbourFloor(p.x, p.z) + 1.61
  let msg = stream.engage(p)
  assert.equal(p.cruise?.canal.index, lane.index, lane.index + ' ' + msg)
  let s = p.cruise.canal
  let frames = 0
  // Include hitch-sized intervals to exercise sub-stepping.
  while (s.travel < lane.length + 43) {
    let dt = frames % 73 === 0 ? 0.127 : frames % 6 === 0 ? 0.051 : 1 / 31
    sample(p, dt)
    const q = stream.drive(p, dt, frames % 200 < 113)
    const dist = hypot(p.x - q.x, p.z - q.z)
    assert(dist > 0 && dist < dt * 12.7)
    p.x = q.x
    p.z = q.z
    p.y = harbourFloor(p.x, p.z) + 1.61
    p.heading = q.heading
    assert(Number.isFinite(p.x + p.y + p.z + p.v + q.heading))
    for (let c of stream.cars)
      if (c.lane === lane) {
        const gap = loop(lane, c.d - s.d)
        if (!(gap > 6.977)) assert.fail([lane.index, c.id, frames, gap])
        clearance = min(clearance, gap)
      }
    assert(!stream.occupied(p.x, p.y, p.z, 1.127))
    assert(frames++ < lane.period * 41)
  }
  travel += s.travel
  served++
}
console.log({ stops, following, clearance, slow, fast, ticks, poses, travel, served })
// Exercise actual flowing queues, including a merge within two lengths.
assert(following < 7.05 && clearance < 10.452 && slow > 1000)
const snap = circulation()
for (let i = 0; i < 2; i++)
  for (let c of streets().bays) {
    const at = pickupSpot(c)
    const p = {
      ...at,
      heading: at.yaw,
      mode: 'walk',
      v: 0,
      now: i * 38 + (c.id % 1521) / 90,
      y: c.y + 1.72,
    }
    const bay = byCar(p)
    assert.equal(c.id, bay?.id)
    assert(boardAuto(p, bay, 1.62))
    const brief = snap.engage(p)
    assert(p.cruise?.canal, 'bay ' + c.id + ' ' + brief)
    assert(hypot(p.x - c.x, p.z - c.z) < 94)
    const u = p.cruise.canal
    for (let f = 0; f < 48; f++) {
      snap.observe(p, (p.now += 1 / 48))
      const q = snap.drive(p, 1 / 48, false)
      p.x = q.x
      p.z = q.z
      p.y = harbourFloor(q.x, q.z) + 1.577
      p.heading = q.heading
      assert(!snap.occupied(p.x, p.y, p.z, 1.229))
    }
    assert(u.travel > 0.95 && p.v > 1.81)
    returnToBay(p)
    merges++
  }
const pilot = { ...harbour, y: 3841, mode: 'fly', v: 28, yaw: 0.578, now: 73.5 }
assert(snap.join(pilot) && pilot.y < 12)
snap.observe({ x: 0, z: 0, y: 0, mode: 'fly', now: 93 })
assert(!snap.occupied(pilot.x, pilot.y, pilot.z, 15))
console.log({ merges })
