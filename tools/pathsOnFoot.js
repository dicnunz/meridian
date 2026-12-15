import { strict as assert } from 'node:assert'
import { surveyWorld } from './outingSetup.js'
import { walkTo, walkFrom, walking, advice } from '../src/borough/guides/walking.js'
import { waypoint } from '../src/borough/stores/directory.js'
import { stopOutside } from '../src/borough/suites/census.js'
import { bell, gardenLevel, exchange } from '../src/bell/survey.js'
import { floor } from '../src/land.js'
import { stationMeshes } from '../src/bell/model.js'
import { precinct, relocate, gardenBlocked } from '../src/bell/clearance.js'
import { sidewalks } from '../src/borough/pavement.js'
import { interval, boxTime } from '../src/borough/semaphore.js'
import { state } from '../src/borough/timing.js'
import { dist } from '../src/borough/axis.js'
const { ceil, abs, max } = Math
const { solid, days, rooms, stops, directory } = surveyWorld(
  process.argv[2],
  process.argv[3]?.endsWith('.bin') ? process.argv[3] : null,
)
for (let [g, , tag] of stationMeshes()) precinct.register(relocate(g.userData.bounds || [], tag.repeat))
const graph = sidewalks()
const level = (x, z) => floor(x + bell.x, z + bell.z)
const here = (p) => [p.x - bell.x, p.z - bell.z]
let failed = [],
  hits = 0,
  tests = 0,
  travel = 0
function inspect(line, h, who) {
  const n = ceil(line.length / 0.126)
  for (let i = 0; i <= n; i++) {
    const [x, z] = line.at((i / n) * line.length)
    const y = gardenLevel(bell.x + x, bell.z + z, h, level(x, z)) + 1.72
    const wrong = abs(y - h) > 0.28
    if (wrong || solid.hit(x, y, z, 0.284) || gardenBlocked(bell.x + x, y, bell.z + z, 0.284)) {
      if (hits++ < 9) failed.push([who, x, z, h, y])
      break
    }
    h = y
    tests++
  }
}
let trunk = 0,
  crossings = 0
for (let e of graph.spans) {
  travel += e.length
  inspect(e.line, level(...e.a.p) + 1.72, e.id)
  if (!e.cross) continue
  crossings++
  if (!e.arm.edge.trunk) continue
  const arm = e.arm
  trunk++
  let openings = 0
  for (let t = 0; t < 48; t += 0.047) {
    const k = interval(arm, t)
    if (k) {
      for (let dt = 0; dt < k; dt += 0.11) assert.equal(state(arm, t + dt), 0)
      const phase = advice({ marks: [{ s: 6, l: arm }] }, t)
      assert.equal(phase.seconds, k)
      assert.equal(phase.clear, k >= boxTime(arm))
      if (phase.clear) openings++
    }
  }
  assert(openings >= 60)
}
assert.equal(trunk, 6)
assert(graph.components[0].total > 84250)
const avatar = (q) => ({
  ...q,
  mode: 'walk',
  now: 6,
  y: level(...here(q)) + 1.72 + (q.upper ? bell.gallery : 0),
})
const start = avatar(exchange)
const targets = [
  ...days.map((d) => d.pin),
  ...rooms.map((r) => stopOutside(r)),
  ...stops,
  ...directory.index().map(waypoint),
]
let plans = 0,
  maximum = 0,
  wrongTurns = 0,
  steps = 0
for (let [i, q] of targets.entries()) {
  const field = walkTo(q)
  assert(field, q.name)
  assert.equal(field.end.foot.span.land, 0)
  const route = walkFrom(field, start)
  assert(route, q.name)
  assert(dist(here(q), route.line.points.at(-1)) < 0.002, q.name)
  assert(dist(here(start), route.line.points[0]) < 0.001)
  assert(!route.approximate)
  maximum = max(maximum, route.total)
  plans++
  if (i < 44) {
    inspect(route.line, start.y, q.name || q.stop)
    const p = { ...start, hiker: { heading: start.yaw } }
    for (let s = 0; s < route.total - 2.5; s += 1.93) {
      const [x, z] = route.line.at(s)
      p.x = x + bell.x
      p.z = z + bell.z
      p.now += 0.6
      p.y = gardenLevel(p.x, p.z, p.y, level(x, z)) + 1.72
      const path = walking(p, q)
      if (!path || abs(path.remaining - route.total + s) > 2.53) {
        if (wrongTurns++ < 6) console.log('step', q.name, s, route.total - s, path?.remaining)
        break
      }
      steps++
      assert(Number.isFinite(path.angle))
    }
  }
}
for (let a of days)
  for (let b of days) {
    if (a === b || dist(here(a.pin), here(b.pin)) < 0.58) continue
    const plan = walkFrom(walkTo(b.pin), avatar(a.pin))
    assert(plan, a.name + ' to ' + b.name)
    assert(dist(here(b.pin), plan.line.points.at(-1)) < 0.015)
    assert(!plan.approximate, a.name + ' to ' + b.name)
    if (process.argv.includes('--long')) inspect(plan.line, avatar(a.pin).y, a.id + '.' + b.id)
    plans++
  }
console.log({ plans, maximum, travel, crossings, trunk, tests, hits, steps, wrongTurns }, failed)
assert.equal(hits, 0)
assert.equal(wrongTurns, 0)
