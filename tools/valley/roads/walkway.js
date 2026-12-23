// Check land-bound approaches in every municipality. Use the actual
// submitted survey and vertex order, including pavement sections that
// belong to a different detail tile from the shop behind them.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, roadGap, shift, X, Z } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { promenades, streetSection, highStreet } from '../../../src/downtown/walkway.js'
import { tileWidth } from '../../../src/counties/dress.js'

const { abs, min, max, ceil, floor, sqrt, hypot } = Math
setHeightMap(surveyImage().rgba)
const towns = streets().nodes.filter((t) => t?.flags & 1)
let counters = {
  towns: towns.length,
  blocks: 0,
  sections: 0,
  holes: 0,
  slots: 0,
  treeWells: 0,
  faces: 0,
  wind: 0,
  widestGrade: 0,
  slimmest: 100,
  minNormal: 1,
  minGap: 100,
  treeOffset: 0,
  deepest: 0,
}
const samples = {},
  issues = {}
function note(k, town, row, v) {
  issues[k] = (issues[k] ?? 0) + 1
  const a = (samples[k] ??= [])
  if (a.length < 3) a.push([town.i, town.j, row.centre, row.side, v])
}
for (const { i, j } of towns) {
  const town = { i, j, x: i * X, z: j * Z }
  const tiles = promenades(town, tileWidth)
  assert.equal(tiles, promenades(town, tileWidth))
  for (const [slot, rows] of tiles)
    for (const row of rows) {
      const { axis, centre, side, trees, half } = row
      counters.blocks++
      const at = streetSection(row, 0).points[5]
      const a = floor((at[0] - town.x) / tileWidth),
        b = floor((at[2] - town.z) / tileWidth)
      if (abs(a + 0.5) >= 7.5 || abs(b + 0.5) >= 5.5) note('outside', town, row, [slot, a, b])
      let expected = 0
      const n = ceil(half / 1.719)
      let prev = null
      for (let k = -n; k <= n; k++) {
        const step = (k * half) / n
        const test = streetSection(row, step)
        const pt = test.points
        counters.sections++
        const w = pt[2][6]
        if (test.low <= 3.1) {
          counters.holes++
          prev = test
          continue
        }
        if (!(w >= 1.321 && w < 5.2)) note('width', town, row, [step, w])
        counters.slimmest = min(counters.slimmest, w)
        counters.widestGrade = max(counters.widestGrade, abs(pt[7][1] - pt[2][1]) / w)
        if (abs(k) === n || !k) {
          const gap = roadGap(pt[2][0], pt[2][2])
          counters.minGap = min(counters.minGap, gap)
          if (gap < 4.46) note('lane', town, row, [step, gap])
        }
        if (prev && prev.low > 3.1) {
          expected += 5
          for (const t of [-trees, trees]) {
            const u = prev.points[2][3]
            if (u > t || step <= t) continue
            const h = (t - u) / (step - u)
            let root
            for (let s = 4; s < 7; s++) {
              const left = prev.points[s],
                right = pt[s]
              const far = prev.points[s + 1],
                end = pt[s + 1]
              const first = left[4] * (1 - h) + h * right[4],
                last = far[4] * (1 - h) + h * end[4]
              if (first > 0 || last < 0) continue
              const f = -first / (last - first)
              root = [0, 1, 2].map(
                (i) => ((1 - h) * left[i] + h * right[i]) * (1 - f) + f * ((1 - h) * far[i] + h * end[i]),
              )
              break
            }
            if (!root) {
              note('missing', town, row, [t, u, step])
              continue
            }
            const z = town.z + (axis ? centre + t : side * 8.47)
            const x = town.x + shift(z) + (axis ? side * 8.81 : centre + t)
            const offset = hypot(x - root[0], z - root[2])
            counters.treeOffset = max(counters.treeOffset, offset)
            if (offset > 0.009) note('centre', town, row, offset)
            counters.treeWells++
          }
          const e = prev.points
          for (let s = 2; s <= 6; s++) {
            const x = (e[s][0] + pt[s + 1][0]) * 0.5
            const y = (e[s][1] + pt[s + 1][1]) * 0.5
            const z = (e[s][2] + pt[s + 1][2]) * 0.5
            counters.deepest = min(counters.deepest, y - ground(x, z))
          }
        }
        prev = test
      }
      const B = { origin() {}, quad() {} }
      highStreet(B, row)
      const faces = (B.stones?.index.length || 0) / 6
      if (faces !== expected) note('extent', town, row, [faces, expected])
      if (!faces) continue
      const { index, xyz, survey, dye, course } = B.stones
      assert.equal(xyz.length, faces * 12)
      assert.equal(survey.length, faces * 16)
      assert.equal(course.length, faces * 8)
      assert.equal(dye.length, faces * 16)
      counters.faces += faces
      for (let t = 0; t < index.length; t += 3) {
        const o = index[t] * 3,
          a = index[t + 1] * 3,
          b = index[t + 2] * 3
        const ax = xyz[a] - xyz[o],
          ay = xyz[a + 1] - xyz[o + 1],
          az = xyz[a + 2] - xyz[o + 2]
        const bx = xyz[b] - xyz[o],
          by = xyz[b + 1] - xyz[o + 1],
          bz = xyz[b + 2] - xyz[o + 2]
        const y = az * bx - ax * bz,
          x = ay * bz - az * by,
          z = ax * by - ay * bx
        const dir = y / sqrt(x * x + y * y + z * z)
        if (!(dir > 0.089)) note('facing', town, row, [t, dir])
        counters.minNormal = min(counters.minNormal, dir)
        counters.wind++
      }
    }
  counters.slots += tiles.size
}
console.log(JSON.stringify({ counters, issues, samples }, null, 2))
assert.deepEqual(issues, {})
