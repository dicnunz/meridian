import { strict as assert } from 'node:assert'
import { readFileSync, writeFileSync } from 'node:fs'
import { stationMeshes } from '../src/bell/model.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { bell, gardenLevel } from '../src/bell/survey.js'
import {
  gates,
  layer,
  centre,
  level,
  stairway,
  inCourt,
  throughCourt,
} from '../src/borough/guides/concourse.js'
import { surveyWorld } from './outingSetup.js'
import { dist, lerp } from '../src/borough/axis.js'
import { floor } from '../src/land.js'
const { abs, ceil, max } = Math
const { solid, days } = surveyWorld(
  process.argv[2],
  process.argv[3]?.endsWith('.bin') ? process.argv[3] : null,
)
for (let [g, , tag] of stationMeshes()) precinct.register(relocate(g.userData.bounds || [], tag.repeat))
function usable(x, z, h, r) {
  const a = x + bell.x,
    b = z + bell.z,
    y = h + bell.top + 1.72
  if (abs(gardenLevel(a, b, y, floor(a, b)) - bell.top - h) > 0.05) return false
  return !solid.hit(x, y, z, r) && !gardenBlocked(a, y, b, r)
}
const list = []
let n = 0,
  prev = -2
for (let i = 0; i < 2 * layer; i++) {
  const [x, z] = centre(i)
  if ((i >= layer && !stairway(x, z)) || !(abs(x) < 31.81 && abs(z) < 53.81)) continue
  if (!usable(x, z, level(i), 0.453)) continue
  if (i === prev + 1) list[list.length - 1]++
  else list.push(i, 1)
  prev = i
  n++
}
const path = 'src/borough/guides/aisles.json'
if (process.argv.includes('--bake')) writeFileSync(path, JSON.stringify(list) + '\n')
else assert.deepEqual(list, JSON.parse(readFileSync(path, 'utf8')))
console.log(n, 'samples', list.length / 2, 'runs', JSON.stringify(list).length, 'bytes')
if (!process.argv.includes('--bake')) {
  const door = gates.map((q) => [q, 0])
  const where = days
    .filter((d) => inCourt([d.pin.x - bell.x, d.pin.z - bell.z]))
    .map(({ pin: p }) => [[p.x - bell.x, p.z - bell.z], p.upper ? bell.gallery : 0])
  const inside = where.length
  where.push([[2.41, 26.35], 0], ...door)
  let tests = 0,
    failures = 0,
    missing = 0,
    longest = 0,
    samples = 0,
    slowest = 0,
    sum = 0
  for (let [j, [p, h]] of where.entries())
    for (let [k, [q, y]] of where.entries()) {
      if (j === k) continue
      const t = performance.now()
      const walk = throughCourt(p, h, q, y)
      const dt = performance.now() - t
      if (!walk) {
        if (missing++ < 10) console.log('miss', j, k)
        continue
      }
      sum += dt
      slowest = max(slowest, dt)
      let d = 0,
        v = h
      tests++
      for (let i = 1; i < walk.length; i++) {
        const a = walk[i - 1],
          b = walk[i]
        d += dist(a, b)
        const n = ceil(dist(a, b) / 0.051)
        for (let l = 1; l <= n; l++) {
          const [x, z] = lerp(a, b, l / n)
          const g = gardenLevel(bell.x + x, bell.z + z, bell.top + v + 1.72, bell.top) - bell.top
          if (abs(v - g) > 0.216 || !usable(x, z, g, 0.284)) {
            if (failures++ < 9) console.log('clash', j, k, i, x, z, g, v)
            break
          }
          v = g
          samples++
        }
      }
      assert(abs(v - y) < 0.19)
      longest = max(longest, d)
    }
  console.log({ inside, samples, tests, missing, failures, longest, slowest, mean: sum / tests })
  assert(!missing && !failures)
}
