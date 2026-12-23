// Audit the actual town list. Measure the closest end of each bed to
// each shop, house, access route and crossing on both sides of the seam.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, shift, ground, roadGap } from '../../../src/land.js'
import { distance } from '../../../src/roads/tiles.js'
import { C } from '../../../src/roads/frame.js'
import { streets } from '../../../src/roads/state.js'
import { nursery } from '../../../src/counties/boulevard.js'
import { lots, apart } from '../../../src/counties/lots.js'
import { suburbs, roadEdges } from '../../../src/counties/form.js'
import { parade } from '../../../src/downtown/parade.js'
import { subdivision } from '../../../src/ribbon/town.js'
import { gardens } from '../../../src/counties/woodlots.js'

const { abs, min, max, hypot } = Math
setHeightMap(surveyImage().rgba)
const least = {},
  issues = {},
  examples = []
let count = 0,
  beds = 0,
  trees = 0,
  small = 0,
  big = 0,
  total = 0,
  longest = 0,
  banks = 0,
  flowers = 0,
  seam = 0
const heights = [0, 0, 0, 0]
function report(kind, gap, plan, obj) {
  least[kind] = min(least[kind] ?? Infinity, gap)
  if (!(gap >= -0.021)) {
    issues[kind] = (issues[kind] || 0) + 1
    if (issues[kind] < 3)
      examples.push([plan.i, plan.j, kind, +gap.toFixed(3), +obj.x.toFixed(2), +obj.z.toFixed(2)])
  }
}
for (const t of streets().nodes)
  if (t?.flags & 1) {
    const { i, j } = t,
      p = suburbs(i, j)
    if (!p) continue
    count++
    const open = nursery(p)
    const start = performance.now()
    const { fringe, beds: plots } = gardens(p, { forest: open.forest, stock: open.stock })
    const elapsed = performance.now() - start
    total += elapsed
    longest = max(longest, elapsed)
    assert.deepEqual(fringe, open.fringe)
    assert.deepEqual(plots, open.beds)
    const items = [...lots(p).plots, ...parade(i, j).plots, ...(subdivision(i, j)?.plots || [])]
    const homes = items
    beds += plots.length
    trees += fringe.length
    small = min(small || Infinity, plots.length)
    big = max(big, plots.length)
    const check = (point, m) => {
      const { x, z } = point
      const u = x - p.x - shift(z),
        v = z - p.z
      // Query the actual nearest carriageway, including the bends after the last intersection.
      report(m + ' pavement', distance(streets(), x, z, 36) - 10.922, p, point)
      report(m + ' road', roadGap(x, z) - 7.337, p, point)
      report(m + ' ring', roadEdges(p, u, v) - 3.57, p, point)
      report(m + ' bank', ground(x, z) - 3.21, p, point)
    }
    const property = (b, m) => {
      for (const o of homes) {
        if (abs(b.x - o.x) > 41 || abs(b.z - o.z) > 41) continue
        const d = apart(b, o)
        report(m + ' dwelling', d, p, b)
      }
    }
    for (let b of plots) {
      if (b.bank) banks++
      if (b.bloom) flowers++
      property(b, 'bed')
      for (const k of [-0.5, -0.25, 0, 0.25, 0.5]) {
        const u = k * b.w
        for (const v of [-(b.d * 0.5 + 0.3), b.d * 0.5])
          check({ x: b.x + b.a * u + b.b * v, z: b.z - b.b * u + b.a * v }, 'bed')
      }
    }
    for (const [x, z, h, type] of fringe) {
      heights[type]++
      const b = { x, z, w: 0.24, d: 0.24, a: 1, b: 0 }
      property(b, 'tree')
      check(b, 'tree')
      for (const o of plots)
        if (abs(x - o.x) < 7 && abs(z - o.z) < 7) report('hedge trunk', apart(o, b), p, b)
    }
    if (i === -32) {
      const duplicate = nursery(suburbs(32, j))
      if (duplicate.fringe.length !== fringe.length || duplicate.beds.length !== plots.length) {
        report('seam length', -1, p, p)
        continue
      }
      const test = (a, b) => {
        seam++
        report('duplicate', 0.0001 - hypot(a[0] + C - b[0], a[1] - b[1]), p, p)
      }
      fringe.forEach((o, k) => test(o, duplicate.fringe[k]))
      plots.forEach((o, k) => test([o.x, o.z], [duplicate.beds[k].x, duplicate.beds[k].z]))
    }
  }
console.log(
  JSON.stringify(
    {
      count,
      beds,
      trees,
      small,
      big,
      banks,
      flowers,
      seam,
      heights,
      ms: { longest, mean: total / count },
      least,
      issues,
      examples,
    },
    null,
    1,
  ),
)
assert(count >= 200 && beds > 1000 && trees > 5000 && seam > 100)
assert.deepEqual(issues, {})
