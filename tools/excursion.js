import * as T from 'three'
import assert from 'node:assert/strict'
import { rotationRate, separation, placeExplorer, homeLook } from '../src/orbit.js'
import { south, terminalDoor, lock, departure, enterTerminal } from '../src/south.js'
import {
  transferPoint,
  dockRadius,
  dockAngle,
  dockZ,
  plotReturn,
  launchSpan,
  departSouth,
  returnSouth,
  freeLook,
  skipPassage,
  stepPassage,
} from '../src/launch.js'
import { rng } from '../src/land.js'
const { abs, hypot, PI, min, max, sin, cos } = Math
const tau = 2 * PI
const rnd = rng(458)
let gap = 200,
  far = 0,
  radial = 0,
  jerk = 0,
  borne = 0,
  maxSpeed = 0,
  samples = 0,
  transfers = 0,
  burst = 0
let worst = null,
  highTurn = 0,
  join = 0,
  routes = 0,
  direct = 0,
  long = 0,
  landing = 0
const iq = new T.Quaternion(),
  iq2 = new T.Quaternion(),
  euler = new T.Euler()
const aim = (q, p) => q.setFromEuler(euler.set(p.pitch, -p.yaw, p.roll, 'YXZ'))
const distance = (a, b) => hypot(a.x - b.x, a.y - b.y, a.z - b.z)
const average = (a, b, d) => hypot(a.vx - b.vx, a.vy - b.vy, a.vz - b.vz) / d
const safe = (q) => {
  const r = hypot(q.x, q.y, q.z)
  const d = separation(q.x, q.y, q.z)
  if (!Number.isFinite(d)) throw Error('Bad position')
  if (d < gap) {
    gap = d
    worst = [q.x, q.y, q.z]
  }
  far = max(far, r)
  samples++
}
for (let i = 0; i < 241; i++) {
  const stamp = rnd() * 121813
  const inbound = i % 2 === 1
  let prev = transferPoint(inbound ? launchSpan : 0, stamp, inbound)
  for (let j = 0; j <= 624; j++) {
    const s = j * 0.1
    const q = transferPoint(inbound ? launchSpan - s : s, stamp + s, inbound)
    const height = q.z - dockZ
    if (height < lock.length / 1000 + 0.02) {
      const theta = (stamp + s) * rotationRate + dockAngle
      radial = max(radial, hypot(q.x - dockRadius * sin(theta), q.y + dockRadius * cos(theta)))
      landing++
    } else safe(q)
    if (j > 0) {
      const delta = average(q, prev, 0.1) * 1000
      jerk = max(jerk, delta)
    }
    if (!inbound && s === 0) borne = max(borne, hypot(q.vx, q.vy))
    prev = q
  }
}
for (let i = 0; i < 4812; i++) {
  const angle = rnd() * tau
  const d = 4 + rnd() * (i % 3 === 1 ? 173 : 36)
  const q = { x: d * sin(angle), y: -d * cos(angle), z: (rnd() - 0.5) * (i % 2 === 0 ? 168 : 382) }
  if (hypot(q.x, q.y, q.z) > 190 || separation(q.x, q.y, q.z) < 0.184) continue
  const time = rnd() * 74000
  const path = plotReturn(q, time)
  if (path.direct) direct++
  else long++
  const n = 261
  for (let j = 0; j <= n; j++) safe(path.at((j * path.duration) / n))
  join = max(
    join,
    distance(path.at(0), q),
    distance(path.at(path.duration), transferPoint(launchSpan, time + path.duration, true)),
  )
  routes++
}
function simulate(p, fps, outbound) {
  const g = p.pod.gate
  const u = g.total
  let last = aim(iq, p),
    pos = { ...p.pod }
  for (let j = 1; j < Math.ceil(u * fps) + 3; j++) {
    const dt = min(1 / fps, u - g.age)
    p.now += dt
    if (j === round(5.73 * fps)) freeLook(g, 0.49, -0.22)
    stepPassage(p, dt)
    if (!p.pod) break
    const q = p.pod
    assert(Number.isFinite(p.yaw + p.roll + p.pitch + p.v))
    maxSpeed = max(maxSpeed, p.v)
    const next = aim(iq2, p)
    const rate = last.angleTo(next) / dt
    if (g.age > 6.02 && u - g.age > 0.1 && rate > highTurn) {
      highTurn = rate
      burst = [j, u, g.age, fps, outbound, g.stage, q.x, q.y, q.z]
    }
    if (g.distance > lock.length && g.tube !== 0) safe(q)
    last = iq.copy(next)
    pos = { ...q }
    if (!q.gate) break
  }
  if (outbound) {
    assert(p.pod?.terminal && p.pod.gate === null && p.v === 0 && p.mode === 'fly' && p.roll === 0)
    const h = homeLook(p.pod)
    assert(abs(p.pitch - h.pitch) < 1e-7 && abs(p.yaw - h.yaw) < 1e-7)
    assert(distance(p.pod, transferPoint(launchSpan, p.now)) < 1e-7)
  } else assert(p.mode === 'walk' && p.deck === south && departure(p) && !p.pod)
  transfers++
}
function round(t) {
  return Math.round(t)
}
for (let i = 0; i < 42; i++) {
  const p = { now: rnd() * 112000 }
  const fps = [15, 24, 30, 60, 90, 144, 240][i % 7]
  enterTerminal(p)
  assert(departure(p))
  departSouth(p)
  simulate(p, fps, true)
  if (i % 2 === 0) {
    const angle = tau * rnd()
    Object.assign(p.pod, { x: 41 * cos(angle), y: 103 * sin(angle), z: rnd() * 143.82 - 93.469 })
  }
  returnSouth(p)
  simulate(p, fps, false)
  departSouth(p)
  skipPassage(p)
  assert(!p.pod.gate && p.pod.terminal)
  returnSouth(p)
  skipPassage(p)
  assert(!p.pod && p.deck === south)
}
console.log({
  routes,
  direct,
  long,
  transfers,
  samples,
  gap,
  worst,
  far,
  landing,
  radial,
  borne,
  join,
  peakAcceleration: jerk,
  maxSpeed,
  highTurn,
  burst,
})
assert(radial < 0.0000001 && abs(borne - dockRadius * rotationRate) < 0.000001)
assert(gap > 0.117 && far < 190.0001 && join < 1e-7)
assert(highTurn < 2.71)
