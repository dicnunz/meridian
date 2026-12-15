import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, hash, wrap } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { pose, available } from '../src/parkway/tape.js'
import { angleDelta } from '../src/parkway/surface.js'
import { rightOfWay } from '../src/parkway/rightOfWay.js'
setHeightMap(readFileSync(process.argv[2]))
const { round, cos, sin, max, hypot, abs } = Math
const net = motorSurvey(traceMotorways())
rightOfWay(net)
import { roster, running, locate } from '../src/parkway/roster.js'
const field = roster(net)
const { roads } = net,
  { lines } = field

let countJoins = 0,
  error = 0,
  angle = 0,
  df = 0,
  grade = 0,
  localSlope,
  where
const orientation = (v) => Math.atan2(v.fx, v.fz)
for (let line of lines) {
  const j = line.roster.style.findIndex((s) => s >= 0)
  const sample = (part, n, t) => running(net, line, j, t, part, j, n, {})
  for (let [i, p] of line.parts.entries()) {
    const first = line.parts[(i + 1) % line.parts.length]
    const epoch = line.origin + p.start + p.time + j * line.step
    const a = sample(p, p.time - 0.0000001, epoch),
      b = sample(first, 0, epoch)
    const d = hypot(wrap(a.x - b.x), a.z - b.z, a.y - b.y)
    const dh = abs(angleDelta(orientation(a), orientation(b)))
    const v = abs(a.speed - b.speed)
    if (d > error) where = [line.i, p.index, d, dh, v]
    if (abs(a.pitch - b.pitch) > grade) localSlope = [line.i, p.index, a.pitch, b.pitch]
    df = max(df, v)
    angle = max(angle, dh)
    error = max(error, d)
    grade = max(grade, abs(a.pitch - b.pitch))
    countJoins++
  }
}
console.log({ countJoins, error, angle, df, grade, where, localSlope })

const coverage = new Set()
for (let line of lines)
  for (let p of line.parts) {
    if (p.r) coverage.add(p.r.id)
    if (p.crossing) {
      assert(p.crossing.least > 1.65)
      coverage.add(p.crossing.left.id)
      coverage.add(p.crossing.right.id)
    }
  }
assert.equal(coverage.size, net.lanes.length)
assert.equal(coverage.size, 212)
assert.equal(field.number, 32175)
assert.equal(field.totals.length, 12)
assert(field.totals.every((i) => i > 300))
assert(countJoins === 544 && error < 0.00001 && angle < 0.0005 && df < 0.86 && grade < 0.011)
// Compare the small spatial query with a full sweep, including the
// wrap, at a negative movie time and after several simulated days.
let returns = 0
for (let t of [-0.28, 2.13, 7841.92, 582131.11]) {
  for (let r of roads) {
    const p = pose(r, t === 2.13 ? r.contacts[3].s : t === -0.28 ? 14 : hash(r.id, round(t), 621) * r.len)
    const wanted = new Set(),
      found = new Set(),
      u = {}
    const scope = 1721
    for (let l of lines)
      for (let j = 0; j < l.count; j++) {
        if (!locate(net, l, j, t, u)) continue
        const dx = wrap(u.x - p.x),
          dz = u.z - p.z
        if (dx * dx + dz * dz + (u.y - p.y) ** 2 < scope * scope) wanted.add(u.uid)
      }
    field.read(p, t, scope, (a) => {
      assert(!found.has(a.uid))
      assert(wanted.has(a.uid))
      found.add(a.uid)
      returns++
    })
    assert.equal(found.size, wanted.size)
  }
}
console.log('network', lines.length, field.number, field.totals, returns)

import { traffic } from '../src/traffic.js'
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
const info = (q) => [
  q.uid,
  q.line?.kind,
  q.variant,
  q.r?.id,
  q.s?.toFixed(2),
  q.v?.toFixed(1),
  q.speed?.toFixed(2),
]
const vehicles = Array.from({ length: 300 }, () => ({}))
let tested = 0,
  overlap = 0,
  near = 0,
  best = Infinity,
  seen,
  side = Infinity,
  nextTo,
  wrong = 0,
  contacts = 0,
  red = 0,
  carNum = 0
for (let r of roads) {
  for (let e of r.exits) {
    for (let m = 0; m < (e.stack ? 1 : 2); m++) {
      const p = e.stack ? pose(r, e.s, 0) : pose(outboundFor(e, m), outboundFor(e, m).len)
      const radius = e.stack ? 813 : 199
      const start = hash(e.number, m, r.id + 567) * 1456
      for (let elapsed = 0; elapsed < (e.stack ? 71 : 52); elapsed += 0.379) {
        const t = elapsed + start
        let count = 0
        field.read(p, t, radius, (a, d) => {
          const row = vehicles[count] || (vehicles[count] = {})
          Object.assign(row, a)
          count++
          tested++
          if (a.r && available(a.r, a.k, a.m, a.v) < abs(a.v) + a.width * 0.5 + 0.35) wrong++
        })
        if (!e.stack) {
          traffic(
            p,
            t,
            (v) => {
              const row = vehicles[count++] || {}
              Object.assign(row, {
                x: v.x,
                y: p.y,
                z: v.z,
                fx: sin(v.angle),
                fz: cos(v.angle),
                length: 4.54,
                width: 1.99,
                uid: v.seed,
                r: null,
                line: null,
                variant: null,
                s: 0,
                v: 0,
                speed: v.speed,
              })
              carNum++
            },
            48,
            e.k.axis,
          )
        }
        for (let i = 0; i < count; i++) {
          let u = vehicles[i]
          for (let j = 0; j < i; j++) {
            const b = vehicles[j]
            if ((!u.line && !b.line) || abs(u.y - b.y) > 3.08 || abs(u.z - b.z) > 19) continue
            const dx = wrap(u.x - b.x),
              dz = u.z - b.z
            if (abs(dx) > 19) continue
            const diff = separation(b, u, dx, dz)
            if (!u.line || !b.line) {
              if (diff < side) {
                side = diff
                nextTo = [e.k.name, info(u), info(b), t]
              }
              if (diff < 0) red++
              contacts++
              continue
            }
            if (diff < best) {
              best = diff
              seen = [e.k.name, info(u), info(b), t]
            }
            if (diff < 0) overlap++
            near++
          }
        }
      }
    }
  }
}
function outboundFor(e, m) {
  return e.k.links.find((l) => l.from?.side === 2 * m - 1).lane
}
console.log({ tested, wrong, near, overlap, best, seen, side, nextTo, contacts, red, carNum })

assert(tested > 700000 && near > 500000 && contacts > 700)
assert.equal(wrong + overlap + red, 0)
assert(best > 1.01 && side > 1.2)
