// Use the same rack, engine, governor, traffic interaction and tyre
// contact as motion.move without importing a DOM or GPU module.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, clamp, wrap } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { pose, bearing } from '../src/parkway/tape.js'
import { angleDelta, driveDeck, roadGrade, motoring } from '../src/parkway/surface.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
const { max, min, round, sin, cos, abs } = Math
setHeightMap(readFileSync(process.argv[2]))
export const net = motorSurvey(traceMotorways())
rightOfWay(net)

import { wheelAssist } from '../src/parkway/steering.js'
import { roadAxis } from '../src/parkway/surface.js'
import { chassis, accelerate } from '../src/powertrain.js'
import { stripes } from '../src/parkway/plans.js'
export function driver(r, d, slot = 1, v = 30, side = 1, model = 5) {
  const pos = pose(r, d, r.closed ? side * stripes[slot] : 0)
  const heading = bearing(pos, side)
  const p = {
    ...pos,
    x: wrap(pos.x),
    y: pos.y + 1.51 + chassis[model][5],
    v,
    mode: 'drive',
    heading,
    yaw: heading,
    now: 0,
    model,
  }
  net.traffic?.reset()
  return p
}
export function roll(p, s = 0, dt = 1 / 72, boost = true, f = 1, brake = false) {
  p.now += dt
  const speed = p.v
  p.v = accelerate(p, f, boost, brake, sin(roadGrade(p) || 0), dt)
  const authority = chassis[p.model][2] * clamp(p.v / 6, -1, 1) * clamp(25 / (abs(p.v) + 4), 0.46, 1.4)
  const turn = wheelAssist(p, s, dt, authority, speed) ?? s * authority
  p.heading += turn * dt
  p.yaw += turn * dt
  net.traffic?.safeguard(p, dt, speed)
  probe(p, turn, dt, speed, p.tag)
  if (!driveDeck(p, wrap(p.x + p.v * dt * sin(p.heading)), p.z - p.v * dt * cos(p.heading), dt)) return null
  const q = motoring(p)
  if (!q) return null
  p.y = q.y + 1.51 + chassis[p.model][5]
  p.current = q
  return q
}
function separation(p, b, dx = wrap(b.x - p.x), dz = b.z - p.z) {
  const dot = abs(p.fx * b.fx + p.fz * b.fz)
  const cross = abs(p.fx * b.fz - p.fz * b.fx)
  return max(
    abs(dx * p.fx + dz * p.fz) - (p.length + b.length * dot + b.width * cross) * 0.5,
    abs(dz * p.fx - dx * p.fz) - (p.width + b.length * cross + b.width * dot) * 0.5,
    abs(dx * b.fx + dz * b.fz) - (b.length + p.length * dot + p.width * cross) * 0.5,
    abs(dz * b.fx - dx * b.fz) - (b.width + p.width * dot + p.length * cross) * 0.5,
  )
}

export const result = {
  seconds: 0,
  metres: 0,
  wait: 0,
  contacts: 0,
  impacts: 0,
  brakes: 0,
  close: Infinity,
  rubs: 0,
  below: 10,
  peaks: [],
  samples: 0,
  signal: 0,
  turn: 0,
  angle: 0,
  brake: 0,
}
let lastHit, record, stage
function probe(p, turn, dt, speed, tag = '') {
  const local = net.traffic?.local
  const a = p.assist
  if (!a) return
  const u = a.position
  result.seconds += dt
  result.samples++
  assert(Number.isFinite(p.heading) && Number.isFinite(p.v))
  result.metres += p.v * dt
  result.brake = max(result.brake, (speed - p.v) / dt)
  result.turn = max(abs(turn), result.turn)
  if (a.action) result.signal += dt
  if (a.waiting) result.wait += dt
  if (p.now < (p.warnUntil || 0)) result.brakes += dt
  if (p.rub && p.rub !== record) {
    record = p.rub
    result.rubs++
  }
  if (!local?.q) return
  const q = local.q
  result.angle = max(result.angle, abs(angleDelta(roadAxis(q), p.heading)))
  result.below = min(result.below, q.r.closed ? min(abs(q.v), q.margin) : q.margin)
  const player = {
    fx: sin(p.heading),
    fz: -cos(p.heading),
    x: p.x,
    y: p.y,
    z: p.z,
    length: 4.67,
    width: 2.01,
  }
  for (let v of local.near) {
    const b = v.car
    if (v.skip || abs(v.gap) > 22 || abs(b.y - p.y) > 4.4) continue
    const d = separation(player, b)
    result.close = min(result.close, d)
    if (d < -0.025) {
      result.contacts++
      if (lastHit !== b.uid || stage !== tag) {
        result.impacts++
        stage = tag
        lastHit = b.uid
        if (result.peaks.length < 7)
          result.peaks.push([
            tag,
            round(p.now * 10) / 10,
            b.uid,
            round(v.gap * 10) / 10,
            q.r.id,
            round(q.s),
            q.v.toFixed(2),
            b.v.toFixed(2),
            round(p.v),
            round(b.speed),
            a.wish,
            a.lane,
            v.following,
          ])
      }
    }
  }
}
