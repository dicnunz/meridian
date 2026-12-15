import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap, hash } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
import { bearing, pose } from '../src/parkway/tape.js'
import { motoring } from '../src/parkway/surface.js'
import { journal } from '../src/parkway/journal.js'
import { crossings } from '../src/parkway/crossings.js'
setHeightMap(readFileSync(process.argv[2]))
const net = motorSurvey(traceMotorways())
rightOfWay(net)
const fake = {
  getItem() {
    return this.saved
  },
  setItem(k, v) {
    this.saved = v
  },
}
let messages = 0
const log = journal(
  net,
  () => messages++,
  () => fake,
)
const settings = { hour: 18, weather: 3 }
let speed = 1,
  steps = 0
const p = { mode: 'drive', heading: 0.7 }
function draw(r, s, side = 1) {
  const q = pose(r, s, side * (r.closed ? 6.4 : 0))
  p.x = wrap(q.x)
  p.y = q.y + 1.59
  p.z = q.z
  p.heading = bearing(q, side)
  const m = motoring(p)
  assert(m)
  log.advance(p, settings, 0.033)
  steps++
}
function pass(r, a, b, step = 1) {
  const d = Math.sign(b - a)
  const n = Math.ceil(Math.abs(a - b) / step)
  for (let j = 0; j <= n; j++) draw(r, a + ((b - a) * j) / n, d)
}
for (let c of crossings) {
  const r = net.roads[c.route]
  draw(r, c.a)
  draw(r, c.b)
  assert.equal(log.count, 0)
  pass(r, c.s, c.b, 3.1)
  assert.equal(log.count, 0)
  pass(r, c.b, c.s)
  draw(r, c.a)
  assert.equal(log.count, 0)
}
draw(net.roads[0], 100)
pass(net.roads[0], -115, 35, 0.62)
assert(log.distance > 100)
const prior = log.distance
for (let [i, c] of crossings.entries()) {
  const r = net.roads[c.route]
  p.mode = i === 1 ? 'bike' : i === 3 ? 'walk' : 'drive'
  p.cruise = i % 3 || i === 1 ? null : { motorway: true, passenger: i % 2 === 0 }
  const a = c.s - c.span * 0.5 - 11,
    b = c.s + c.span * 0.5 + 11
  pass(r, a, b, i % 2 === 0 ? 3.2 : 0.077)
  assert.equal(log.count, i + 1)
  assert.equal(log.archive[i].side, 1)
  const before = log.coverage
  pass(r, b, a, i % 2 === 0 ? 0.014 : 1.766)
  assert.equal(log.count, i + 1)
  assert(log.archive[i].visits === 2)
  assert.equal(log.coverage, before)
}
assert.equal(messages, 25)
assert(log.distance > prior + 19000)
for (let r of net.lanes)
  if (!r.closed && r.link.kind === 'diamond') {
    pass(r, 1, r.len - 1, 0.93)
    assert(log.districts[r.link.node.i] & (r.link.from ? 1 : 2))
  }
assert(log.entries === 40)
for (let n of log.districts) assert.equal(n, 3)
log.save()
const thaw = journal(
  net,
  () => {},
  () => fake,
)
assert.equal(thaw.distance, log.distance)
assert.equal(thaw.entries, log.entries)
assert(Math.abs(thaw.coverage - log.coverage) < 0.00001)
assert.deepEqual(thaw.archive, log.archive)
assert.deepEqual(thaw.districts, log.districts)
assert(log.durable)
assert(
  !journal(
    net,
    () => {},
    () => {
      throw Error('Unavailable')
    },
  ).durable,
)
console.log({
  steps,
  crossings: log.count,
  exits: log.entries,
  distance: log.distance,
  coverage: log.coverage,
  bytes: fake.saved.length,
})
