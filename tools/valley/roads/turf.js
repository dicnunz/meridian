import { surveyImage } from '../../encode.js'
import { setHeightMap, shift, ground } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { garden, entrance } from '../../../src/parcels.js'
import { lawnAt } from '../../../src/counties/woodlots.js'
import { inside, lots } from '../../../src/counties/lots.js'
import { roadEdges, suburbs } from '../../../src/counties/form.js'
import { parade } from '../../../src/downtown/parade.js'
import { ribbonPaving, ribbonClearance } from '../../../src/ribbon/survey.js'
import assert from 'node:assert/strict'

const { floor, min, max, abs, hypot } = Math
setHeightMap(surveyImage().rgba)
const cases = streets().nodes.filter((t) => t?.flags & 1)
let tests = 0,
  positive = 0,
  denied = 0,
  missing = 0,
  conflicts = 0,
  sidewalks = 0,
  approaches = 0,
  buildings = 0
let lowest = 1,
  highest = 0,
  road = Infinity,
  verge = Infinity,
  totalTime = 0
const markers = []
function warn(id, i, j, x, z) {
  if (markers.length < 6) markers.push({ id, i, j, x, z })
}
for (const { i, j } of cases) {
  const plan = suburbs(i, j)
  if (!plan) continue
  const homes = [...lots(plan).plots, ...parade(i, j).plots]
  for (const axis of [0, 1])
    for (const side of [-1, 1])
      for (const dir of [-1, 1]) {
        const visits = [383.27, 409.772, 422.163, 449.82, 494.52, 531.24, 570.61, 616.72]
        const near = homes.filter((b) => {
          const u = b.x - plan.x - shift(b.z),
            v = b.z - plan.z
          return (axis ? v : u) * dir >= 337 && abs(axis ? u : v) < 72
        })
        for (const s of visits)
          for (const depth of [9.72, 12.21, 13.81, 19.12, 27.97, 35.312]) {
            const z = plan.z + (axis ? s * dir : side * depth),
              x = plan.x + shift(z) + (axis ? side * depth : s * dir)
            const cx = floor(x / 4) * 4 + 2,
              cz = floor(z / 4) * 4 + 2
            const start = performance.now(),
              grass = lawnAt(cx, cz)
            totalTime += performance.now() - start
            for (const du of [-1.797, 0, 1.804])
              for (const dv of [-1.816, 0, 1.772]) {
                tests++
                const a = cx + du,
                  b = cz + dv
                const blade = grass?.(a, b)
                if (blade == null) {
                  missing++
                  continue
                }
                if (blade === 0) {
                  denied++
                  continue
                }
                lowest = min(lowest, blade)
                highest = max(highest, blade)
                positive++
                const w = a - plan.x - shift(b),
                  h = b - plan.z
                const nearRoad = roadEdges(plan, w, h)
                road = min(road, nearRoad)
                verge = min(verge, min(abs(w), abs(h)))
                if (nearRoad < 4.495 || min(abs(w), abs(h)) < 11.36) {
                  sidewalks++
                  warn('road', i, j, a, b)
                }
                for (const o of near) {
                  if (abs(o.x - a) > 39 || abs(o.z - b) > 39) continue
                  if (inside(o, a, b, 0.41)) {
                    buildings++
                    warn('building', i, j, a, b)
                  }
                }
                if (ribbonClearance(a, b, 0.305) || ribbonPaving(a, b, 0.352)) {
                  conflicts++
                  warn('terrace', i, j, a, b)
                }
                if (abs(w) < 47 && (garden(a, b, 0.25) || entrance(a, b, 0.337))) {
                  approaches++
                  warn('path', i, j, a, b)
                }
              }
          }
      }
}
console.log({
  tests,
  positive,
  denied,
  missing,
  sidewalks,
  approaches,
  buildings,
  conflicts,
  lowest,
  highest,
  road,
  verge,
  ms: totalTime,
  markers,
})
assert(positive > 150000 && denied > 50000 && missing > 50000)
assert(highest < 1 && lowest > 0)
assert.equal(sidewalks + approaches + buildings + conflicts, 0)
