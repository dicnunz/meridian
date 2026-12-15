import { gates } from '../src/borough/guides/concourse.js'
// Survey each short approach to the pavement. The street graph then
// handles arbitrary destinations without a large in-game nav mesh.
import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { surveyWorld } from './outingSetup.js'
import { stationMeshes } from '../src/bell/model.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { bell, exchange, stair, gardenLevel } from '../src/bell/survey.js'
import { sidewalks } from '../src/borough/pavement.js'
import { stopOutside } from '../src/borough/suites/census.js'
import { traceFrom } from '../src/borough/stores/route.js'
import { dist, lerp } from '../src/borough/axis.js'
import { floor } from '../src/land.js'
const { abs, ceil, round, sign } = Math
const { solid, days, rooms, stops } = surveyWorld(
  process.argv[2],
  process.argv[3]?.endsWith('.bin') ? process.argv[3] : null,
)
const graph = sidewalks()
for (const [g, , tag] of stationMeshes()) precinct.register(relocate(g.userData.bounds || [], tag.repeat))
const here = (q) => [q.x - bell.x, q.z - bell.z]
const all = [
  ...days.map((e) => e.pin),
  ...rooms.map((r) => stopOutside(r)),
  ...stops,
  exchange,
  ...gates.map(([x, z]) => ({ x: bell.x + x, z: bell.z + z })),
]
const ground = (x, z) => floor(x + bell.x, z + bell.z)
const block = { hit: (x, y, z, r) => solid.hit(x, y, z, r) || gardenBlocked(bell.x + x, y, bell.z + z, r) }
const publicLand = graph.components.reduce((a, b) => (a.total > b.total ? a : b)).land
function outside(q) {
  let start = here(q),
    points = []
  if (q.upper) {
    const dir = sign(start[1])
    const landing = [stair.x, dir * 15]
    const height = bell.top + bell.gallery
    const obstacles = {
      hit: (x, y, z, r) =>
        gardenLevel(bell.x + x, bell.z + z, y, 0) < height - 0.1 || block.hit(x, y, z, r),
    }
    const back = traceFrom(start, obstacles, () => height, {
      nearest: (p) => ({ p: landing, d: dist(p, landing) }),
    })
    if (!back) return
    points = back.points
    start = [stair.x, (stair.outer + 1.3) * dir]
  }
  const exit = traceFrom(start, block, ground, { nearest: (p) => graph.nearest(p, publicLand) })
  if (!exit) return
  return points.concat(exit.points)
}
const path = 'src/borough/guides/approaches.json'
let trial = process.argv.includes('--bake')
const made = trial ? {} : JSON.parse(readFileSync(path, 'utf8'))
const key = (q) =>
  here(q)
    .map((x) => round(1000 * x))
    .join(',')
let steps = 0,
  failures = 0,
  bends = 0,
  total = 0
for (let [j, q] of all.entries()) {
  const id = key(q)
  if (trial && !made[id]) {
    const route = outside(q)
    if (!route) {
      console.error('Failed walk', j, q.name, id)
      failures++
      continue
    }
    made[id] = route.slice(1).flatMap((p) => p.map((x) => round(x * 1000)))
  }
  const data = made[id]
  assert(data?.length >= 2, q.name + ' path')
  const route = [here(q)]
  for (let i = 0; i < data.length; i += 2) route.push([data[i] * 0.001, data[i + 1] * 0.001])
  let y = ground(...route[0]) + 1.72 + (q.upper ? bell.gallery : 0),
    len = 0
  const end = graph.nearest(route.at(-1), publicLand)
  assert(end && end.d < 0.00084, 'end ' + id)
  for (let k = 1; k < route.length; k++) {
    const a = route[k - 1],
      b = route[k]
    const n = ceil(dist(a, b) / 0.048)
    len += dist(a, b)
    for (let i = 0; i <= n; i++) {
      const [x, z] = lerp(a, b, i / (n || 1))
      const h = gardenLevel(bell.x + x, bell.z + z, y, ground(x, z)) + 1.72
      if (abs(h - y) > 0.253 || block.hit(x, h, z, 0.284)) {
        console.error('Interrupted', j, id, x, z, y, h)
        failures++
        break
      }
      steps++
      y = h
    }
  }
  total += len
  bends += route.length - 2
  if (trial) console.log(j, q.name || q.stop, round(len), route.length - 2)
}
console.log(
  all.length,
  'walks',
  Object.keys(made).length,
  'entrances',
  steps,
  'steps',
  round(total),
  'm',
  bends,
  'bends',
  failures,
  'failed',
)
assert.equal(failures, 0)
if (trial) writeFileSync(path, JSON.stringify(made, null, 2) + '\n')
