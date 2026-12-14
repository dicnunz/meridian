// Walk between every trading door and a connected pavement. Where a
// direct route is blocked, trace an exterior route through the mews.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { readDeeds } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { tiles, districts, registerGround } from '../src/borough/feet.js'
import { roadworks } from '../src/borough/works.js'
import { ridge, grade } from '../src/borough/grade.js'
import { clearance } from '../src/borough/space.js'
import { signals } from '../src/borough/semaphore.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { streetKit } from '../src/borough/easement.js'
import { treeWalk } from '../src/borough/planting.js'
import { approaches } from '../src/borough/shops/approach.js'
import { assembleSteps } from '../src/borough/shops/treads.js'
import { sidewalks } from '../src/borough/pavement.js'
import { traceApproach } from '../src/borough/stores/route.js'
const { abs, min, max, ceil } = Math
setHeightMap(readFileSync(process.argv[2]))
const city = roadworks(ridge())
const { deeds, stairs } = city.find(([, , tag]) => tag.kind === 'walls')[0].userData
const { stock, blocks } = readDeeds(deeds)
for (let b of blocks) skin(b)
for (let [g] of city) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
const surface = (x, z, h) => districts(x + bell.x, z + bell.z, h)
const solid = clearance()
const plan = streetPlan(surface, solid, signals())
for (let b of stock) solid.prism(b.ring, b.low - 0.483, b.top)
const { records, index } = approaches(stock, null, null, stairs)
assembleSteps(records, solid)
registerGround(index.surface)
const canopy = treeWalk(surface, solid, plan)
const furniture = streetKit(surface, solid, null, canopy)
const base = (x, z) => surface(x, z, grade(x, z))
const walker = sidewalks()
let fail = [],
  bends = 0,
  steps = 0,
  furthest = 0,
  time = 0,
  longest = 0,
  tests = 0
const alleys = {},
  traced = new Map()
const start = performance.now()
for (let e of records)
  if (!e.private) {
    const t = performance.now()
    const route = traceApproach(e, solid, base, walker)
    const took = performance.now() - t
    if (!route) {
      fail.push(e.id)
      continue
    }
    tests += route.tests
    const path = route.points
    traced.set(e.id, path)
    if (path.length > 2) bends++
    if (route.alley) {
      alleys[e.id] = path.slice(1).flatMap((p) => p.map((x) => Math.round(x * 1000)))
    }
    let total = 0
    steps += path.length
    for (let i = 1; i < path.length; i++) {
      let a = path[i - 1],
        b = path[i]
      const dist = Math.hypot(a[0] - b[0], a[1] - b[1])
      total += dist
      let old = base(...a)
      const n = ceil(dist / 0.057)
      for (let j = 1; j <= n; j++) {
        const x = a[0] + ((b[0] - a[0]) * j) / n
        const z = a[1] + ((b[1] - a[1]) * j) / n
        const y = base(x, z)
        if (solid.hit(x, y + 1.72, z, 0.28) || abs(y - old) > 0.277) {
          fail.push([e.id, x, z, abs(y - old)])
          break
        }
        old = y
      }
    }
    longest = max(longest, took)
    furthest = max(furthest, total)
  }
time = performance.now() - start
console.log({ steps, bends, furthest, tests, time, longest, failed: fail.length }, fail.slice(0, 25))
assert(!fail.length)

const path = 'src/borough/stores/mews.json'
if (process.argv.includes('--bake')) writeFileSync(path, JSON.stringify(alleys, null, 2) + '\n')
else {
  assert.deepEqual(alleys, JSON.parse(readFileSync(path)))
  const { entrancePath } = await import('../src/borough/stores/entryPath.js')
  for (let e of records)
    if (!e.private) {
      const { approach, foot, length } = entrancePath(e)
      assert(foot.span && length > 0 && length < 120)
      assert(approach.length >= 3)
      assert(approach.at(-1) === foot.p)
      const path = traced.get(e.id)
      for (let j = 0; j < path.length; j++) {
        const p = path.at(-1 - j),
          q = approach.at(-1 - j)
        assert(Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.003)
      }
    }
}
