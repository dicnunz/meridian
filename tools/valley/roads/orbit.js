// Exercise the actual player tyres on both collars. Control the
// accelerator and the rack, never the position or the player's speed.
// The service clock is allowed to deliver traffic while the car turns.
import { setup } from '../road.js'
import { streets } from '../../../src/roads/state.js'
import { service } from '../../../src/roads/pulse.js'
import { atLane } from '../../../src/roads/movements.js'
import { throughTraffic } from '../../../src/roads/readout.js'
import { projectLane } from '../../../src/roads/projection.js'
import { roadRail } from '../../../src/roads/trestle.js'
import { headlands, pad, width, serviceBarrier } from '../../../src/roads/watch.js'
import { works } from '../../../src/roads/seawall.js'
import { floor, wrap, clamp } from '../../../src/land.js'
import { Batch } from '../../../src/batch.js'
import { roadsideBarrier } from '../../../src/fences.js'
import { fleet } from '../../../src/motors/tuning.js'
import { throttle, advanceGround } from '../../../src/motors/contact.js'
import { roadStep, resetRoad } from '../../../src/motors/physical.js'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const { min, max, sin, cos, atan2, abs, hypot, PI, atan, tan } = Math
const block = (x, y, z, r) => roadsideBarrier(x, y, z, r) || roadRail(x, y, z, r)
const stats = {
  turns: 0,
  fixtures: 0,
  probes: 0,
  triangles: 0,
  contacts: 0,
  steps: 0,
  steering: 0,
  side: 0,
  far: 0,
}
setup()
const { lanes } = service(streets())
const delta = (n) => +n.toFixed(4)
const report = []
const sequences = []
const now = performance.now()
const attempts = +process.argv[2] || 1
const hz = +process.env.HZ || 60
const keys = process.argv.includes('--keys')
function tryRoad(l, d) {
  resetRoad()
  const car = (d + stats.turns) & 7
  const a = fleet[car],
    speed = 3.924 + d * 0.043
  const q = atLane(l, l.finish - 12),
    heading = atan2(q.fx, -q.fz)
  const p = {
    x: wrap(q.x),
    y: floor(q.x, q.z) + 1.53,
    z: q.z,
    mode: 'drive',
    model: car,
    heading,
    yaw: heading,
    v: speed,
    vx: speed * q.fx,
    vz: speed * q.fz,
    now: 0,
    trip: 0,
  }
  // Give the car a gap for a rolling start. Do not drop the player
  // directly in front of a truck, or on top of the preceding vehicle.
  let gap = -1
  for (let k = 0; k < 90; k++) {
    const time = d * 45.451 + k * 0.835
    let free = 436
    throughTraffic(
      p,
      time,
      (v) => {
        const dx = v.x - p.x,
          dz = v.z - p.z
        if (q.fx * v.fx + q.fz * v.fz < -0.1) return
        const behind = dx * q.fx + dz * q.fz < 0
        free = min(free, hypot(dx, dz) - (behind ? 4.7 : 0))
      },
      120,
    )
    if (free > gap) {
      gap = free
      p.now = time
    }
    if (gap > 28) break
  }
  const start = { ...p }
  let at = 0,
    offset = 0,
    slop = 0
  const dt = 1 / hz,
    goal = l.length + l.next.start + 18
  let i = 0
  const steps = []
  for (; i < 42 * hz; i++) {
    const m = projectLane(l, p.x, p.z)
    at = m.at
    if (at > goal || p.rub) break
    const r = 4.182 + 0.158 * p.v,
      target = at + r
    const q = target > l.length ? atLane(l.next, target - l.length) : atLane(l, target)
    const x = q.x - p.x,
      z = q.z - p.z
    const across = cos(p.heading) * x + sin(p.heading) * z
    const k = (2 * across) / (x * x + z * z + 0.765 * r * a.b)
    const extent = atan((13.94 * a.length) / (p.v * p.v + (13.94 * a.length) / tan(a.lock)))
    const aim = atan(k * a.length)
    let steer = clamp((1.154 * aim) / extent, -1, 1)
    let gas = min(1, max(0, (speed - p.v) * 0.731 + 0.074))
    if (keys) {
      const off = aim - 0.736 * (p.dynamics?.steering || 0)
      steer = abs(off) < 0.042 ? 0 : Math.sign(off)
      gas = +(p.v < speed)
      let code = (gas ? 'w' : '') + (steer < 0 ? 'a' : steer > 0 ? 'd' : '')
      if (!i || steps.at(-1)[1] !== code) steps.push([0, code, ''])
      steps.at(-1)[0]++
    }
    p.now += dt
    p.y = floor(p.x, p.z) + 1.53
    throttle(p, dt, gas, steer, false, false)
    advanceGround(p, dt, block, roadStep)
    stats.steps++
    assert(Number.isFinite(p.x + p.z + p.heading + p.v + p.dynamics.steering))
    offset = max(offset, abs(m.right))
    slop = max(slop, hypot(m.x - p.x, m.z - p.z))
    stats.far = max(stats.far, abs(p.z))
    stats.steering = max(stats.steering, abs(p.dynamics.steering))
    stats.side = max(stats.side, offset)
  }
  if (p.rub) stats.contacts++
  if (p.rub || at < goal || offset > 1.56)
    report.push([
      l.key,
      car,
      d,
      delta(i * dt),
      delta(gap),
      delta(at - goal),
      delta(offset),
      delta(slop),
      p.rub?.other,
      delta(p.rub?.force || 0),
    ])
  if (keys)
    sequences.push({
      l: l.key,
      start,
      steps,
      hz,
      stop: [p.x, p.z, p.heading, p.v].map(delta),
      offset: delta(offset),
      gap: delta(gap),
    })
  stats.turns++
}
for (let q of headlands()) {
  stats.fixtures++
  const B = new Batch()
  works(B, q.x - 31, q.z - 31, 63)
  assert(B.p.length > 4000 && B.p.every(Number.isFinite))
  stats.triangles += B.i.length / 3
  assert(B.i.every((i) => i >= 0 && i < B.p.length / 3))
  const { x, y, z, gx, gy, gz } = q
  for (let i = 0; i < 241; i++) {
    const f = i / 240,
      t = 2 * PI * f
    for (let [r, yes] of [
      [pad + 0.26, true],
      [pad + 0.38, false],
    ]) {
      assert.equal(block(x + r * sin(t), y + 1.51, z + r * cos(t), 0.29), yes)
      stats.probes++
    }
    for (let [depth, yes] of [
      [0.42, true],
      [0.53, false],
    ]) {
      assert.equal(serviceBarrier(gx + (2 * f - 1) * width, gy + 1.51, gz - q.dir * depth, 0.29), yes)
      stats.probes++
    }
  }
}
for (let d = 0; d < attempts; d++) for (let l of lanes) if (l.to.dead) tryRoad(l, d)
console.log({ stats, seconds: delta((performance.now() - now) / 1000), fails: report.length })
console.log(report.slice(0, 6))
if (keys) writeFileSync('qa/lab/returnKeys.json', JSON.stringify(sequences))
if (process.argv.includes('--strict')) {
  assert.equal(report.length, 0)
  assert.equal(stats.fixtures, 14)
  assert.equal(stats.turns, stats.fixtures * attempts)
  assert(stats.far < 49988)
}
