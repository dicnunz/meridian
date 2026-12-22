// Intercept an active side-street driver using the same input
// integrator, tyres, transfer of momentum and stampable body panels.
// The registration must leave the scheduled passes at first contact.
import assert from 'node:assert/strict'
import { setup } from '../road.js'
import { movementInput } from '../../../src/movementInput.js'
import { throttle, advanceGround } from '../../../src/motors/contact.js'
import { roadStep, resetRoad } from '../../../src/motors/physical.js'
import { incidents, claimed } from '../../../src/motors/claims.js'
import { overlap } from '../../../src/motors/impacts.js'
import { floor, wrap } from '../../../src/land.js'
import { roadsideBarrier } from '../../../src/fences.js'
import { survey } from '../../../src/ribbon/survey.js'
import { blocks, rearAt } from '../../../src/lanes/blocks.js'
import { departures, schedule } from '../../../src/lanes/schedule.js'
import { branchFleet } from '../../../src/lanes/fleet.js'
const { atan2, hypot, max, min, abs, PI } = Math
setup()
const d = survey(),
  { loops } = blocks(d)
const strict = process.argv.includes('--strict')
const stamps = []
const clock = 8.22
function trial(a, hz, model) {
  const x = wrap(a.x + a.fx * 28.461 - a.fz * 0.528),
    z = a.z + a.fz * 28.461 + a.fx * 0.528
  const v = 17.69
  const heading = atan2(-a.fx, a.fz)
  const p = {
    x,
    z,
    y: floor(x, z) + 1.51,
    v,
    vx: -a.fx * v,
    vz: -a.fz * v,
    heading,
    yaw: heading,
    mode: 'drive',
    model,
    trip: 0,
    now: clock,
  }
  resetRoad()
  const pad = movementInput(new Set(), { x: 0, y: 0 })
  let force = 0,
    first = null
  const presence = () => branchFleet.active.filter((c) => c.uid === a.uid)
  const block = (x, y, z, r) => roadsideBarrier(x, y, z, r)
  for (let j = 0; j < hz * 4; j++) {
    pad.advance((1000 * (j + 1)) / hz, 1 / hz, (dt) => {
      p.now += dt
      p.y = floor(p.x, p.z) + 1.51
      branchFleet.observe(p)
      throttle(p, dt, 0, 0, j > hz * 1.782, false)
      advanceGround(p, dt, block, roadStep)
      assert(Number.isFinite(p.v + p.x + p.z))
      if (p.rub && p.rub.other === a.uid) force = max(force, p.rub.force)
      if (!first && claimed(a.uid)) first = p.now
    })
  }
  const e = incidents.get(a.uid)
  if (!e) return null
  assert.equal(presence().length, 0)
  branchFleet.view(p, p.now, p, 173, (a) => assert(!claimed(a.uid)))
  const hull = e.body
  const active = overlap(p.dynamics.hull, hull, {})
  return {
    first,
    force,
    x: p.x,
    z: p.z,
    v: p.v,
    dent: p.dents?.[0]?.depth || 0,
    other: e.dents?.[0]?.depth || 0,
    yaw: abs(hull.heading - atan2(a.fx, -a.fz)),
    active,
    end: e.v,
  }
}
const hz = [24, 30, 48, 60, 90, 120, 144, 240]
const variants = new Set(),
  errors = []
let drift = 0,
  spread = 0,
  largest = 0
for (const loop of loops) {
  if (variants.size >= 8) break
  const roster = schedule(d, loop)
  let found = null
  departures(d, roster, clock, (p) => {
    if (
      p.speed < 4.2 ||
      p.leg.main ||
      p.leg.turnAt - p.at < 49 ||
      p.at - p.leg.mark < 19 ||
      variants.has(p.variant)
    )
      return
    for (let i = 0; i < 34; i += 3.67) if (abs(rearAt(loop, p.at + i).curve) > 0.00174) return
    found = { ...p }
  })
  if (!found) continue
  const model = found.variant ^ 5
  const a = hz.map((n) => trial(found, n, model))
  variants.add(found.variant)
  if (a.some((o) => !o || o.force < 9 || o.dent < 0.073 || o.other < 0.073 || o.active || abs(o.v) > 0.1)) {
    errors.push([found.uid, model, a[0], a.at(-1)])
    continue
  }
  const b = a.at(-1)
  let diff = max(...a.map((q) => hypot(q.x - b.x, q.z - b.z)))
  const m = max(...a.map((q) => q.force)) - min(...a.map((q) => q.force))
  spread = max(m, spread)
  drift = max(diff, drift)
  stamps.push(
    [loop.id, found.variant, model, b.force, b.first - clock, b.yaw, b.dent, b.other, diff].map(
      (u) => +u.toFixed(4),
    ),
  )
}
console.log({ hz, stamps, drift, spread, errors })
if (strict) {
  assert.equal(stamps.length, 8)
  assert.equal(errors.length, 0)
  assert(drift < 0.229 && spread < 0.55)
}
