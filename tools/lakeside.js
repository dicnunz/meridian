import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ground, setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { cityNetwork } from '../src/borough/network.js'
import { dist, angle, delta } from '../src/borough/axis.js'
import {
  tramAt,
  atRail,
  schedule,
  headway,
  modulo,
  circuit,
  fleet,
  railLocation,
  nextService,
  platforms,
  railRise,
} from '../src/borough/line.js'
setHeightMap(readFileSync(process.argv[2]))
const roads = cityNetwork().edges.filter((e) => e.type === 'rail')
function level(s) {
  const {
    p: [x, z],
  } = atRail(s)
  return ground(bell.x + x, bell.z + z) + railRise(z, x)
}
let peak = 0,
  misalignment = 0
for (let i = 0; i <= circuit; i += 0.2111) {
  const { p, v } = atRail(i)
  const near = railLocation(p)
  assert(near.d < 1e-7 && dist(near.v, v) < 1e-7)
  for (let k of [-4.1, 4.1]) {
    const q = atRail(i, k).p,
      l = railLocation(q)
    assert(Math.abs(l.w - k) < 1e-6)
  }
  let rise = level(i + 1) - level(i)
  peak = Math.max(peak, Math.abs(rise))
  assert(Math.abs(rise) < 0.063)
  if (p[0] < -52.341 && Math.round(i * 100) % 5 === 0) {
    const d = Math.min(...roads.map((e) => e.line.locate(p).d))
    misalignment = Math.max(d, misalignment)
    assert(d < 0.052, [i, p, d])
  }
}
assert.equal(platforms.length, 8)
assert.equal(level(0), bell.top)
let maxError = 0,
  vel = 0,
  acc = 0,
  least = Infinity,
  open = 0
const dt = 1 / 30
let last = tramAt(-dt)
for (let t = 0; t < schedule.period + 0.5; t += dt) {
  const m = tramAt(t),
    q = tramAt(t + schedule.period)
  const d = modulo(m.s - last.s + 1) - 1
  assert(d >= -1e-7)
  const predicted = (m.velocity + last.velocity) * dt * 0.5
  maxError = Math.max(maxError, Math.abs(d - predicted))
  acc = Math.max(acc, Math.abs(last.velocity - m.velocity) / dt)
  assert(m.velocity < 13.8 && m.velocity >= -1e-8)
  vel = Math.max(vel, m.velocity)
  assert(Math.abs(modulo(m.s - q.s + 1) - 1) < 0.0001)
  if (m.door > 0.01) {
    assert(m.dwell && m.velocity === 0)
    assert(dist(atRail(m.s).p, m.here.p) < 1e-8)
    open++
  }
  for (let j = 1; j < fleet; j++) {
    const other = tramAt(t, j)
    least = Math.min(least, dist(atRail(m.s).p, atRail(other.s).p))
  }
  last = m
}
assert(least > 60 && open > 1520 && acc < 1.41 && maxError < 0.001)
for (let t = -1000; t < 1000; t += 0.137)
  for (let stop of platforms) {
    const service = nextService(t, stop)
    const m = tramAt(t + Math.max(service.seconds + 2.013, 0), service.id)
    assert(service.seconds < headway + 0.01 && m.here === stop && m.dwell)
  }
console.log({
  circuit,
  period: schedule.period,
  headway,
  misalignment,
  peak,
  maxError,
  vel,
  acc,
  least,
  open,
})
