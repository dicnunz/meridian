// Hold a car, or keep one speed on a genuine motorway. No automated
// lane centring, advice, cruise or disabled collision detection in the
// traffic solver. Check individual rigid silhouettes as cars pass.
import assert from 'node:assert/strict'
import { setup } from './road.js'
import { wrap } from '../../src/land.js'
import { motorSurvey } from '../../src/parkway/foundations.js'
import { traceMotorways } from '../../src/parkway/corridors.js'
import { rightOfWay } from '../../src/parkway/rightOfWay.js'
import { pose, bearing } from '../../src/parkway/tape.js'
import { stripes } from '../../src/parkway/plans.js'
import { roadUsers } from '../../src/parkway/sharing.js'
import { vehicle, overlap } from '../../src/motors/impacts.js'
import { incidents } from '../../src/motors/claims.js'
const { abs, min, max, sin, cos } = Math
const r = (x) => +x.toFixed(4)
setup()
const net = motorSurvey(traceMotorways())
rightOfWay(net)
const fleet = roadUsers(net)
const totals = {
  tested: 0,
  samples: 0,
  pairs: 0,
  forced: 0,
  touches: 0,
  player: 0,
  signal: 0,
  passed: 0,
  tucked: 0,
  wait: 0,
  peak: 0,
}
const examples = []
const onRoad = (u, p, out) =>
  vehicle(
    out,
    u.variant,
    p.x + wrap(u.x - p.x),
    u.z,
    Math.atan2(u.fx, -u.fz),
    u.speed,
    0,
    0,
    u.width,
    u.length,
  )
function watch(road, at, slot, dir, speed = 0, time = 0, duration = 60, hz = 30, incident = false) {
  const highway = net.roads[road]
  const p = { mode: 'drive', model: 5, v: speed, dynamics: {} }
  const h = {},
    test = {},
    other = {},
    follower = {}
  const identity = (a) => [
    a.uid,
    a.car.variant,
    a.car.slot,
    r(a.gap),
    r(a.offset),
    r(a.car.speed),
    r(a.lag),
    r(a.transfer?.time ?? -1),
  ]
  const stats = {
    tested: 1,
    samples: 0,
    pairs: 0,
    touches: 0,
    player: 0,
    forced: 0,
    signal: 0,
    passed: 0,
    tucked: 0,
    wait: 0,
    peak: 0,
  }
  const hitFromBehind = new Set()
  let example
  fleet.reset()
  incidents.clear()
  let width = stripes[slot]
  for (let i = 0; i <= duration * hz; i++) {
    const s = at + (dir * speed * i) / hz
    const q = pose(highway, s, dir * width)
    p.x = wrap(q.x)
    p.y = q.y + 1.51
    p.z = q.z
    p.heading = bearing(q, dir)
    p.now = time + i / hz
    p.vx = sin(p.heading) * speed
    p.vz = -cos(p.heading) * speed
    if (incident && i === 0) {
      const u = pose(highway, s - 5 * dir, dir * stripes[1])
      incidents.set('stalled', { body: vehicle({}, 4, u.x, u.z, bearing(u, dir) + 0.048, 0), y: u.y })
    }
    vehicle(h, p.model, p.x, p.z, p.heading, speed)
    const l = fleet.watch(p)
    for (let j = 0; j < l.near.length; j++) {
      const a = l.near[j],
        u = a.car
      if (!a.coast || !a.same || a.skip) continue
      stats.samples++
      if (a.signal && a.transfer && !a.transfer.counted) {
        stats.signal++
        a.transfer.counted = true
      }
      if (abs(a.offset + 3.73) < 1e-7 && a.before + 3.73 > 1e-7) stats.passed++
      if (!a.offset && a.before) stats.tucked++
      if (u.speed < 0.17) stats.wait++
      const v = abs(a.offset - a.before) * hz
      stats.peak = max(stats.peak, v)
      onRoad(u, p, other)
      if (abs(a.gap) < 14 && overlap(h, other, test)) {
        // The test cursor moves on rails. Count the occasions when it
        // overtakes the slower car in its own lane. On a real drive the
        // contact solver takes over as soon as the bumpers meet.
        if (a.gap < 0 && speed > u.speed && abs(a.offset) < 0.013 && !a.transfer) hitFromBehind.add(a.uid)
        if (hitFromBehind.has(a.uid)) stats.forced++
        else {
          example ??= ['driver', r(i / hz), identity(a), r(test.depth)]
          stats.player++
        }
      }
      const b = incidents.get('stalled')?.body
      if (b && abs(a.gap) < 25 && overlap(b, other, test)) {
        example ??= ['stationary', r(i / hz), identity(a), r(test.depth)]
        stats.player++
      }
      for (let k = j + 1; k < l.near.length; k++) {
        const b = l.near[k]
        if (b.gap > a.gap + 14) break
        if (!b.coast || !b.same || b.skip) continue
        const v = b.car
        stats.pairs++
        if (overlap(other, onRoad(v, p, follower), test)) {
          example ??= ['traffic', r(i / hz), identity(a), identity(b), r(test.depth)]
          stats.touches++
        }
      }
    }
  }
  if (example) examples.push([[...arguments], stats.player, stats.touches, example])
  totals.peak = max(totals.peak, stats.peak)
  for (const k in stats) if (k !== 'peak') totals[k] += stats[k]
  return stats
}
const base = watch(1, 1322, 1, 1, 0, 0, 60, 60)
console.log('First mile', base)
for (const i of [0, 1, 2, 3]) {
  for (const dir of [1, -1])
    for (const slot of [0, 1, 2]) {
      const index = i * 6 + slot + (dir < 0 ? 3 : 0)
      watch(i, 2455 + index * 791.394, slot, dir, 0, index * 17.187, 64, 24)
      watch(
        i,
        5136 + index * 1361.743,
        slot,
        dir,
        [7.238, 21.86, 30.486][(slot + i) % 3],
        index * 29.939,
        49,
        24,
      )
    }
}
for (let i = 0; i < 4; i++) watch(i, 6024 + i * 190.47, 2, i % 2 ? 1 : -1, 0, i * 197.118, 34, 30, true)
console.log(totals)
console.log(JSON.stringify(examples))
assert(base.passed > 0 && base.tucked > 0)
assert(totals.wait && totals.signal && totals.peak < 2.169)
assert.equal(totals.touches + totals.player, 0)
