import { streetKit } from '../src/borough/easement.js'
import { treeWalk } from '../src/borough/planting.js'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { setHeightMap, floor } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { pickupSpot, boardAuto, unload, carBlocks, returnToBay } from '../src/carshare.js'
import { curbFleet } from '../src/borough/parking.js'
import { cityNetwork } from '../src/borough/network.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { clearance } from '../src/borough/space.js'
import { state, gateClosed } from '../src/borough/timing.js'
import { signals, signalId, interval } from '../src/borough/semaphore.js'
import { step, dist } from '../src/borough/axis.js'
import { circuit, atRail } from '../src/borough/line.js'
import { roadworks } from '../src/borough/works.js'
import { ridge, grade } from '../src/borough/grade.js'
import { districts, tiles, registerGround } from '../src/borough/feet.js'
setHeightMap(readFileSync(process.argv[2]))
for (let [g] of roadworks(ridge())) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
const city = cityNetwork()
const solid = clearance()
const occupied = (x, y, z, r) => !!(carBlocks(x, y, z, r) || solid.hit(x - bell.x, y, z - bell.z, r))
const lights = signals()
let plan = streetPlan((x, z, h) => districts(bell.x + x, bell.z + z, h), solid, lights)
console.log(
  Object.fromEntries(Object.entries(plan.batches).map(([k, v]) => [k, v.length])),
  plan.lamps.length,
)
const canopy = treeWalk((x, z, h) => districts(x + bell.x, z + bell.z, h), solid, plan)
console.log(
  canopy.trees.length,
  'trees',
  canopy.guards.length,
  'tree guards',
  canopy.markers.length,
  'markers',
)
const furniture = streetKit((x, z, h) => districts(x + bell.x, z + bell.z, h), solid, null, canopy)
console.log(Object.fromEntries(Object.entries(furniture.rows).map(([k, v]) => [k, v.length])))
let failures = [],
  count = 0,
  maxError = 0
function fail(error, ...args) {
  if (count++ < 9) failures.push([error, ...args])
}
for (let d of curbFleet()) {
  let q = pickupSpot(d)
  let p = { ...q, mode: 'walk', driveCam: 0, y: floor(q.x, q.z) + 1.72 }
  if (occupied(q.x, p.y, q.z, 0.358)) fail('door', d.slot.edge, d.slot.s, q.x - bell.x, q.z - bell.z)
  if (!boardAuto(p, d, 1.51)) fail('enter', d.id)
  const msg = unload(p, occupied)
  if (!msg?.startsWith('Parked')) fail('leave', d.id, msg)
  returnToBay(p)
}
for (let l of city.arms.filter((l) => l.zebra)) {
  for (let k of [-1, 1]) {
    for (let i = 1.4; i < 4.21; i += 0.271) {
      let [x, z] = l.point(l.cut + i, k * (l.edge.w + 0.714))
      if (solid.hit(x, grade(x, z) + 1.72, z, 0.373)) fail('cross', l.edge.index, i, k)
    }
  }
}
for (let e of city.edges)
  for (let s = 0; s < e.line.length; s += 0.73)
    for (let w of e.lanes)
      for (let k of [-1, 1]) {
        let [x, z] = e.line.at(s, w * k)
        if (solid.hit(x, grade(x, z) + 1.72, z, 1.283)) fail('lane', e.index, s, k * w)
      }
for (let s = 0; s < circuit; s += 0.377) {
  const { p } = atRail(s)
  if (solid.hit(p[0], grade(...p) + 1.6, p[1], 1.49)) fail('tram', s)
}
for (let { l, p, code, h, heads, reach } of plan.holders) {
  assert(l.junction.signal)
  const link = l.edge
  const n = link.lanes.length
  for (let j = 0; j < n; j++) {
    let [x, y, z, a] = heads[j]
    if (y - grade(x, z) < 5.09) fail('low signal', link.index)
    let q = l.point(l.cut + 12, -link.lanes[j])
    const offset = Math.abs(Math.sin(a) * (q[1] - z) - Math.cos(a) * (q[0] - x))
    maxError = Math.max(maxError, offset)
    if (offset > 2.37) fail('face', link.index, offset)
  }
}
const seen = new Set(),
  tallies = new Map()
let samples = 0
for (let i = 0; i < 1740; i++) {
  let t = i * 0.127 - 17
  lights.update(t)
  for (let l of lights.controlled) {
    const k = signalId(l) * 4
    if (state(l, t) !== lights.info[k]) fail('vehicle', l.edge.index)
    if (lights.info[k + 1] === 2) {
      if (state(l, t) !== 0) fail('walk', k)
      seen.add(l)
    }
    if (l.zebra) {
      let diff = interval(l, t) - lights.info[k + 2]
      if (diff !== 0) fail('time', l.edge.index, diff)
      if (i % 31 === 0)
        for (let j = 0.056; j < lights.info[k + 2]; j += 0.173)
          if (state(l, t + j) !== 0) fail('blind', l.edge.index, t, j, lights.info[k + 2])
      tallies.set(l, Math.max(tallies.get(l) || 0, lights.info[k + 2]))
    }
    samples++
  }
  for (let { l, gate, code } of plan.gates)
    if (+gateClosed(t, gate.pass) !== lights.info[4 * code + 3]) fail('gate', l.edge.index)
}
console.log({ samples, seen: seen.size, live: tallies.size, maxError, count, failures })
let absent = []
for (let [k, v] of tallies) if (!seen.has(k)) absent.push([k.edge.index, k.edge.name, v])
console.log('No walk phase', absent.length, absent.slice(0, 8))
assert.equal(count, 0)
assert.equal(absent.length, 0)
