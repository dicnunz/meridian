import assert from 'node:assert/strict'
import { setup } from '../road.js'
import { streets } from '../../../src/roads/state.js'
import { service } from '../../../src/roads/pulse.js'
import { atLane } from '../../../src/roads/movements.js'
import { floor, hash, wrap } from '../../../src/land.js'
import { traceMotorways } from '../../../src/parkway/corridors.js'
import { motorSurvey } from '../../../src/parkway/foundations.js'
import { pose, bearing } from '../../../src/parkway/tape.js'
import { stripes } from '../../../src/parkway/plans.js'
import { rightOfWay } from '../../../src/parkway/rightOfWay.js'
import { tarLevel, rack } from '../../../src/parkway/surface.js'
import { byCar, carBlocks, boardAuto, unload, registered } from '../../../src/carshare.js'
import { standing, incidents } from '../../../src/motors/claims.js'
import { passingBy } from '../../../src/motors/physical.js'
import { findExit } from '../../../src/motors/alight.js'
import { vehicle } from '../../../src/motors/impacts.js'
setup()
const net = motorSurvey(traceMotorways())
rightOfWay(net)
const { lanes } = service(streets())
const { abs, hypot, sin, cos, atan2 } = Math
const totals = { local: 0, main: 0, link: 0, deck: 0, alternate: 0, sweep: 0, gate: 0 }
const fails = {}
function problem(k, ...a) {
  const t = (fails[k] ??= { count: 0, first: [] })
  t.count++
  if (t.first.length < 2) t.first.push(a)
}
let n = 0
const blocked = (x, y, z, r) => rack(x, y, z, r) || carBlocks(x, y, z, r)
function visit(layer, x, y, z, heading, index, off) {
  const model = n++ % 8
  const car = registered('exit-trial', x, z, heading, model * 16 + 10, y)
  car.moved = true
  const p = { mode: 'walk', now: 45, x, y: y + 1.72, z, heading }
  assert(boardAuto(p, car, 1.52))
  const h = (u, v) => tarLevel(u, v, p.y) ?? floor(u, v)
  const explain = [layer, index, off, model, x, y, z, h(x, z)]
  if (abs(h(x, z) - y) > 0.57) return problem('surface', ...explain)
  const lateral = (u, v) => wrap(u - x) * car.c + (v - z) * car.s
  const alt = findExit(p, (u, h, v) => lateral(u, v) < -0.9, h)
  if (alt && alt.u > 0) totals.alternate++
  const latch = findExit(p, (u, h, v) => abs(lateral(u, v)) > 1.02 && abs(lateral(u, v)) < 1.32, h)
  if (!latch) totals.sweep++
  if (n % 79 === 0) {
    p.v = 2.5
    assert.match(unload(p, blocked, h), /Brake/)
    p.v = 0
    assert(!findExit(p, () => true, h))
    assert(!standing.has(car.id))
    totals.gate++
  }
  const msg = unload(p, blocked, h)
  if (p.mode !== 'walk') return problem('refused', msg, ...explain)
  const b = byCar(p)
  if (b?.id !== car.id) return problem('lost', ...explain, b?.id, p.x, p.y, p.z)
  if (abs(h(p.x, p.z) - p.y + 1.72) > 0.01 || blocked(p.x, p.y, p.z, 0.289)) problem('landing', ...explain)
  if (!standing.has(b.id) || abs(b.y - y) > 0.579) problem('stance', ...explain, b.y)
  if (abs(y - floor(x, z)) > 3 && b.patch) totals.deck++
  if (!boardAuto(p, b, 1.52) || standing.has(b.id)) problem('return', ...explain)
  totals[layer]++
}
for (const l of lanes) {
  const q = atLane(l, l.start + (0.2 + 0.6 * hash(l.key, 724, 91)) * (l.finish - l.start))
  const x = wrap(q.x)
  visit('local', x, floor(x, q.z), q.z, atan2(q.fx, -q.fz), l.key, 0)
}
for (const r of net.lanes) {
  for (const k of r.closed ? [-1, 1] : [1])
    for (const offset of r.closed ? stripes : [0]) {
      for (let j = 0; j < (r.closed ? 131 : 5); j++) {
        const a = r.len * (0.11 + 0.78 * hash(j, 205, r.id + 5))
        const q = pose(r, a, k * offset)
        visit(r.closed ? 'main' : 'link', wrap(q.x), q.y, q.z, bearing(q, k), r.id, k * offset)
      }
    }
}
console.log(totals, n, JSON.stringify(fails))
const q = atLane(lanes[788], 489)
const p = {
  x: q.x,
  y: floor(q.x, q.z) + 1.52,
  z: q.z,
  mode: 'drive',
  heading: atan2(q.fx, -q.fz),
  now: 83.78,
  v: 0,
  model: 0,
}
const b = vehicle({}, 2, p.x - q.fx * 17 + q.fz * 1.72, p.z - q.fz * 17 - q.fx * 1.72, p.heading, 15)
b.y = p.y - 1.52
incidents.set('trial', { body: b, y: b.y })
const check = passingBy(p)
assert(check(p.x + q.fz * 1.72, b.y, p.z - q.fx * 1.72, 0.29))
assert(!check(p.x + q.fz * 1.72, b.y + 10, p.z - q.fx * 1.72, 0.29))
incidents.delete('trial')
if (process.argv.includes('--strict')) {
  assert.deepEqual(fails, {})
  assert(
    totals.deck > 4000 &&
      totals.local >= 9322 &&
      totals.main >= 3000 &&
      totals.link >= 1000 &&
      totals.sweep === n &&
      totals.alternate === n,
  )
}
