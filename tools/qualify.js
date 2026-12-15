import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { schedule, modulo, tramAt, circuit } from '../src/borough/line.js'
import { lineTime, streetcarNear } from '../src/borough/lakeside/conductor.js'
import {
  restoreRide,
  saveRide,
  syncRide,
  drivingTurn,
  coachView,
  lineAction,
  takeSeat,
  jumpLine,
} from '../src/borough/lakeside/passage.js'
import {
  profile,
  sections,
  stoppingDistance,
  depotBook,
  qualified,
} from '../src/borough/lakeside/practice.js'
import { wheelPose, centreOfGrip } from '../src/borough/lakeside/acting.js'
import { drivers } from '../src/borough/lakeside/uniform.js'
import { drivingMechanism, part } from '../src/borough/lakeside/carriage.js'
import { knobAt } from '../src/borough/lakeside/controls.js'
import { Matrix4, Object3D, Vector3 } from 'three'
import { hash } from '../src/land.js'

setHeightMap(readFileSync(process.argv[2]))
const { max, min, hypot, abs } = Math
let memory = {}
globalThis.localStorage = { getItem: (k) => memory[k], setItem: (k, v) => (memory[k] = v) }
const p = { now: 0 }
let error = 0,
  body = 0,
  vMax = 0,
  scoreMax = 0,
  scoreMin = 100,
  requests = 0,
  gap = 0,
  placements = 0,
  power = 0,
  braking = 0,
  motion = 0,
  slips = 0,
  joins = 0,
  lever = 0
let accel = 0,
  stops = 0,
  releases = 0
for (let leg of schedule.legs) {
  for (let j = 0; j <= 1903; j++) {
    const s = (leg.span * (j + 0.115)) / 1904
    const x = profile(leg, s)
    const event = tramAt(x.t)
    error = max(error, abs(event.s - leg.begin.s - s), abs(event.velocity - x.cap))
  }
}
assert(error < 0.000001)
console.log({ error, sections: sections() })
const operator = new Object3D()
operator.userData.joints = Array.from({ length: 15 }, () => new Matrix4())
const m = []
m[part.power] = new Matrix4()
m[part.lever] = new Matrix4()
const grip = new Vector3(),
  target = new Vector3()
function verify(dt, before, e) {
  placements++
  const q = p.streetcar,
    u = q.training
  const actual = tramAt(lineTime(p), q.id)
  assert(hypot(e.s - actual.s, e.t - actual.t) < 0.001)
  const advance = modulo(e.s - before.s + 1e-7) - 1e-7
  assert(advance < 0.018 + 14.6 * dt, JSON.stringify({ advance, before, e }))
  const deltaV = e.velocity - before.velocity
  const a = deltaV / dt
  if (Math.abs(a) > 3.7) {
    slips++
    if (slips <= 2) console.log('acceleration', a, [e.velocity, before.velocity], e.t, e.s)
  }
  accel = max(accel, Math.abs(a))
  vMax = max(vMax, e.velocity)
  body = max(body, Math.abs(advance - 0.5 * (e.velocity + before.velocity) * dt))
  if (u && u.protected) {
    for (let c of sections())
      if (c.enter + 0.21 <= e.s && e.s <= c.exit - 0.5) {
        gap = max(gap, abs(e.t - before.t - dt), abs(actual.velocity - e.velocity))
        joins++
      }
  }
  const car = streetcarNear(p.x, p.z, lineTime(p), 25, q)
  assert.equal(car.e.id, e.id)
  assert.equal(car.e.velocity, e.velocity)
  assert([p.y, p.z, p.x, p.pitch, p.v, q.meters].every(Number.isFinite))
  if (e.door > 0.04) assert(e.velocity < 0.001)
  if (e.velocity > actual.velocity + 0.0001) throw new Error('overspeed')
  if (!e.dwell) {
    motion++
    if (u && u.power > 0.75) power++
    if (u && u.valve > 0.75) braking++
  }
  if (placements % 31 === 0) {
    const f = q.pose
    const id = drivers[q.id]
    const h = 0.984 + 0.034 * hash(id, 1, 751)
    const w = h * (0.885 + 0.226 * hash(id, 42, 106))
    operator.scale.set(w, h, w)
    const d = { frame: f, event: e, face: id, x: 0.032, z: 5.411, base: 0.91 }
    wheelPose(operator, d, p.now + 0.207 * id)
    drivingMechanism(m, e, f)
    for (let k = 0; k < 2; k++) {
      centreOfGrip(operator, k, grip)
      const [x, y, z] = knobAt(m, !!k)
      target.set(x - d.x, y - d.base + (k ? 0.024 : 0), z - d.z)
      lever = max(lever, grip.distanceTo(target))
    }
  }
}
function sample(dt, f) {
  const q = p.streetcar
  const before = q.event
  p.now += dt
  syncRide(p, dt, f, 0, false)
  verify(dt, before, q.event)
}
function arriveAt(i, id, dt = 0) {
  restoreRide(p, { id, time: schedule.legs[i].start + 2.561 + dt, z: 1.4, x: 0 })
  const n = drivingTurn(p)
  assert(n && p.streetcar.training?.active)
  assert.equal(p.streetcar.view, 1)
}
const describe = (d) => [Math.round(d.late * 100) / 100, d.signal, d.touch, d.steady, d.score]
for (let fps of [19, 60, 144]) {
  const dt = 1 / fps
  arriveAt(0, fps % 7)
  let reports = []
  const q = p.streetcar
  for (let j = 0; j < fps * 880; j++) {
    const u = q.training
    let power = 1
    if (u.approach && u.bellTime == null && u.remaining < 80) takeSeat(p)
    const d = stoppingDistance(u.velocity)
    if (u.remaining < d + 1.466) power = -0.864
    if (u.remaining < 0.266) power = -1
    if (u.remaining < 1.62 && u.velocity < 0.278) power = 0.286
    if (u.remaining < 5.162 && u.velocity < 0.688) power = 0.47
    if (u.remaining < 0.641) power = -1
    sample(dt, power)
    const w = q.training
    if (w !== u) {
      assert(w.report)
      reports.push(describe(w.report))
      stops++
      scoreMin = min(scoreMin, w.report.score)
      scoreMax = max(scoreMax, w.report.score)
      if (reports.length === 8) break
    }
  }
  console.log(fps, Math.round(q.meters), reports.map((d) => d.join('/')).join(' '))
  if (reports.length < 8)
    console.log(q.training.s, q.training.remaining, q.training.velocity, q.training.advice)
  assert.equal(reports.length, 8)
  assert(abs(q.meters - circuit) < 0.011)
}
console.log({
  motion,
  power,
  braking,
  placements,
  gap,
  lever,
  slips,
  accel,
  vMax,
  scoreMin,
  scoreMax,
  joins,
  body,
  stops,
  best: p.cabBook,
})
for (let i = 0; i < 8; i++) {
  const dt = 1 / (23 + 7 * i)
  arriveAt(i, i % 7)
  const q = p.streetcar
  assert.equal(coachView(p), 2)
  assert.equal(coachView(p), 1)
  let controlled = false
  for (let j = 0; j * dt < 50; j++) {
    const u = q.training
    if (u.s > 12.7) controlled = true
    sample(dt, controlled ? -1 : 1)
    if (controlled && u.velocity <= 0.0068) break
  }
  if (q.training.velocity < 0.01) {
    const a = q.training.s
    sample(dt, -1)
    assert(abs(q.training.s - a) < 0.01)
    requests++
  }
  const out = lineAction(p).use()
  assert.match(out, /saloon/)
  assert.equal(q.view, 0)
  assert(!q.training?.active)
  for (let j = 0; j * dt < 39 && q.training; j++) sample(dt, 0)
  assert(!q.training)
  releases++
  drivingTurn(p)
  jumpLine(p)
  assert(!q.training)
}
console.log({ requests, releases, accel, body, gap, lever, slips })
assert.equal(depotBook({}).count, 24)
assert.equal(qualified(p.cabBook), 8)
assert(lever < 0.001 && gap < 0.03)
assert(joins > 100 && power > 100 && braking > 100)
assert(slips === 0 && body < 0.002 && accel < 3)
assert(scoreMin >= 80 && scoreMax === 100)
// Save several times on a curve, in a crossing and while under power.
// Restoring must leave wheel speed, work and the intended leg intact.
let snapshots = 0,
  largest = 0
for (let k = 0; k < 8; k++) {
  arriveAt(k, k % 7)
  if (k % 2) coachView(p)
  for (let j = 0; j < 3640; j++) {
    const d = p.streetcar.training
    if (d.report) break
    if (d.approach && d.bellTime == null) takeSeat(p)
    sample(0.023, d.remaining > 32 ? 1 : j % 6 < 3 ? -1 : 0.91)
    if (j % 193 === 0 || (d.protected && j % 57 === 0)) {
      const q = p.streetcar,
        u = q.training
      if (u.report) break
      const rec = JSON.parse(JSON.stringify(saveRide(p)))
      assert(restoreRide(p, rec))
      const current = p.streetcar,
        b = current.training
      assert(b.active)
      assert.equal(q.view, current.view)
      for (let field of [
        's',
        'remaining',
        'velocity',
        'power',
        'braking',
        'late',
        'shock',
        'brakeWork',
        'assist',
        'bellTime',
      ]) {
        const gap = abs(u[field] - b[field])
        assert(gap < 0.00001, field + ' ' + u[field] + ' ' + b[field])
        largest = max(largest, gap)
      }
      snapshots++
    }
  }
  assert(p.streetcar.training.report?.full)
}
console.log({ snapshots, largest })
assert(snapshots > 60)
// A warm-up, handover or skip cannot put stamps on anyone's card.
const finished = depotBook(p).count
arriveAt(2, 5, 24)
assert(!p.streetcar.training.complete)
for (let j = 0; j < 4300 && !p.streetcar.training.report; j++) sample(0.021, 1)
const warmup = p.streetcar.training.report
assert(warmup && !warmup.full)
assert.equal(depotBook(p).count, finished)
assert(warmup.score < 80)
console.log({ finished, warmup })
