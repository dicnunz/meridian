// Check both crossing ramps, shared curve joints and the triangles
// which the worker will actually ship, including float32 roundoff.
import { surveyImage } from '../../encode.js'
import { X, Z, ground, setHeightMap, roadGap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { corners, corner } from '../../../src/downtown/corners.js'
import { pavingBed } from '../../../src/counties/flagstones.js'
import { tileWidth } from '../../../src/counties/dress.js'
import { precut } from '../../../src/counties/sight.js'
import assert from 'node:assert/strict'
const { abs, min } = Math
setHeightMap(surveyImage().rgba)
const towns = streets().nodes.filter((t) => t?.flags & 1)
let arcs = 0,
  sections = 0,
  faces = 0,
  points = 0,
  ramp = 0,
  least = 99,
  minArea = 10,
  misfit = 0,
  fold = 0
const errors = []
function warn(...m) {
  if (errors.length < 3) errors.push(m)
}
for (const { i, j } of towns) {
  const town = { i, j, x: i * X, z: j * Z },
    chart = corners(town, tileWidth)
  assert.equal(corners(town, tileWidth), chart)
  const B = { origin() {}, quad() {} }
  for (const group of chart.values())
    for (const row of group) {
      const S = { origin() {}, quad() {} }
      corner(B, row)
      corner(S, row)
      if (!S.stones) continue
      arcs++
      const bed = pavingBed(S.stones),
        geom = bed.attributes.position.array,
        id = bed.index.array,
        uv = S.stones.survey
      const memo = new Map()
      assert.equal(geom.length, id.length * 2)
      faces += id.length / 6
      for (let k = 0; k < geom.length / 3; k++) {
        const x = geom[k * 3],
          y = geom[k * 3 + 1],
          z = geom[k * 3 + 2]
        const key = uv[k * 4] + uv[k * 4 + 1] * 32768
        const last = memo.get(key)
        if (last) {
          points++
          const [a, b, c] = last
          if (abs(a - x) + abs(b - y) + abs(c - z) > 0.001) {
            misfit++
            warn('crack', i, j, key, last, [x, y, z])
          }
        } else memo.set(key, [x, y, z])
        if (uv[k * 4 + 2] === 0) {
          const gap = roadGap(x, z)
          least = min(least, gap)
          if (gap < 4.38) warn('lane', i, j, key, gap)
          if (uv[k * 4] === 7850 || uv[k * 4 + 1] === 7850) {
            const delta = y - ground(x, z)
            if (abs(delta - 0.022) > 0.003) warn('ramp', i, j, delta)
            ramp++
          }
        }
      }
      for (let k = 0; k < id.length; k += 3) {
        const l = id[k] * 3,
          a = id[k + 1] * 3,
          b = id[k + 2] * 3
        const dx = geom[a] - geom[l],
          dz = geom[a + 2] - geom[l + 2],
          sx = geom[b] - geom[l],
          sz = geom[b + 2] - geom[l + 2]
        const det = sx * dz - dx * sz
        minArea = min(minArea, det * 0.5)
        if (!(det > 0)) {
          fold++
          warn('winding', i, j, l, det, [row.u, row.v])
        }
      }
      bed.dispose()
    }
  if (B.stones) {
    const bed = pavingBed(B.stones)
    precut(bed, 9.8)
    if (bed.userData.sight) {
      const table = bed.userData.sight.data
      assert.equal(table.at(-1), bed.index.count)
      sections += table.length / 7
    }
    bed.dispose()
  }
}
console.log(
  JSON.stringify({ arcs, faces, ramp, sections, points, least, minArea, misfit, fold, errors }, null, 2),
)
assert.deepEqual(errors, [])
