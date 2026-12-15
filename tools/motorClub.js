import assert from 'node:assert/strict'
import { driver, roll, net } from './wheelRig.js'
import { courses, clock, legIndex, clubPoint } from '../src/parkway/club/courses.js'
import { marshal } from '../src/parkway/club/courseworks.js'
import { register, targets } from '../src/parkway/club/records.js'
import { motoring } from '../src/parkway/surface.js'
import { roadUsers } from '../src/parkway/sharing.js'
const stages = courses(net)

import { issue, tickClock, markCourse, paceCar } from '../src/parkway/club/timing.js'
function pilot(p) {
  const a = p.trial
  const { gate, here, turn, leg, next } = markCourse(p)
  if (gate.narrow) {
    const target = gate.lane
    if (!p.assist) return target - 1
    if (p.assist.id !== leg.id) return 0
    if (p.assist.edge) return 0
    return Math.sign(target - p.assist.wish)
  }
  if (here || (turn && next?.exit)) return 1
  return 0
}
function compete(
  stage,
  model = 5,
  { boost = true, fps = 72, decision = pilot, tape = null, wet = false } = {},
) {
  const g = stage.plan.legs[0],
    p = driver(net.roads[g.id], g.start, 1, 0, g.dir, model)
  p.trial = issue(stage, p.model, 0, tape)
  p.wet = wet
  p.rainLevel = stage.weather === 3 ? 0.926 : 0
  const dt = 1 / fps
  let i = 0,
    q
  while (i < fps * 256) {
    const steer = decision(p)
    q = roll(p, steer, dt, boost)
    const r = tickClock(p, dt, q)
    if (!r || r.status === 'out' || r.status === 'done') break
    i++
  }
  return p
}

const storage = new Map()
const vault = () => ({ getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) })
const archive = register(vault)
let gates = 0,
  seconds = 0,
  passes = 0,
  poses = 0,
  triangles = 0,
  comparison = 0
const rows = []
for (let stage of stages) {
  const works = marshal(net, stage)
  for (let part of [works.body, works.halo]) {
    const arr = part.g.attributes.position.array
    assert(arr.every(Number.isFinite))
    assert(part.g.attributes.uv.count === arr.length / 3)
    assert(part.g.attributes.tint.count === arr.length / 3)
    assert(part.g.index.array.every((v) => v >= 0 && 3 * v < arr.length))
    triangles += part.g.index.count / 3
    assert(part.parts.length === stage.gates.length + 1)
  }
  const row = [[], []]
  for (let model = 0; model < 8; model++) {
    const threshold = targets(stage, model)
    const p = compete(stage, model),
      a = p.trial
    const q = compete(stage, model, { boost: false }),
      b = q.trial
    for (let run of [p, q]) {
      const t = run.trial
      assert.equal(t.errors, 0)
      assert.equal(t.status, 'done')
      assert.equal(t.at, stage.plan.distance)
      assert.equal(t.next, stage.gates.length)
      assert(!run.rub)
      assert.equal(t.trace.length % 3, 0)
      assert.equal(t.elapsed, t.time)
      assert.equal(t.splits.at(-1).time, t.time)
      gates += t.next
      seconds += t.elapsed
      passes++
    }
    row[0].push(Math.round(a.time * 10) / 10)
    row[1].push(Math.round(b.time * 10) / 10)
    assert(a.time < threshold[3])
    assert(b.time < threshold[1])
    assert.equal(archive.score(b).improved, true)
    const r = archive.score(a)
    assert(r.improved && r.saved && r.old.time === b.time)
    assert.equal(archive.score(b).improved, false)
    const previous = register(vault).ghost(stage, model)
    assert(previous && previous.medal === 3 && previous.trace)
    assert.equal(previous.trace.length, a.trace.length)
    assert.equal(previous.time, a.time)
    assert.equal(previous.model, model)
    for (let t = 0; t < previous.elapsed; t += 0.281) {
      const point = paceCar(net, stage, previous, t)
      const local = motoring({ x: point.x, y: point.y + 1.462, z: point.z })
      assert(local, 'lost ghost in stage ' + stage.index + ' at ' + t)
      assert.equal(legIndex(stage.plan.legs, point.at), point.section)
      const original = paceCar(net, stage, a, t)
      const d = Math.hypot(point.x - original.x, point.z - original.z, point.y - original.y)
      comparison = Math.max(comparison, d)
      assert(d < 0.254)
      poses++
    }
  }
  assert.equal(archive.best(stage).count, 8)
  rows.push(row)
}
if (process.argv.includes('--times')) console.log(JSON.stringify(rows))
const stage = stages[0]
const missed = compete(stage, 2, { decision: () => 0 })
assert.equal(missed.trial.errors, 2)
assert.equal(missed.trial.time - missed.trial.elapsed, 6)
assert.equal(compete(stages[3], 3, { decision: () => 0 }).trial.status, 'out')
const log = register(() => {
  throw new Error('Storage disabled')
})
assert.equal(log.read(stage, 2), null)
assert(!log.score(missed.trial).saved)
assert(log.read(stage, 2))
const ghost = log.ghost(stage, 2)
const compare = compete(stage, 2, { tape: ghost })
assert(compare.trial.last.delta < -5.97)
const stopped = compete(stage, 3)
stopped.trial = issue(stage, 3, 0)
stopped.v = 0
tickClock(stopped, 1 / 72)
assert.equal(stopped.trial.elapsed, 0)
stopped.v = 3
tickClock(stopped, 1 / 72)
assert.equal(stopped.trial.status, 'out')
roadUsers(net)
const rerun = compete(stages[9], 7, { fps: 81 })
assert.equal(rerun.trial.status, 'done')
assert(!rerun.trial.errors)
console.log({
  passes,
  seconds,
  gates,
  poses,
  triangles,
  comparison,
  storage: [...storage.values()].reduce((n, s) => n + s.length, 0),
})
