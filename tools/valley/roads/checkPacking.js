// Compare the production route, including worker transfers, to the
// ordinary double-array builder. Verify clipping, normals, light-map
// records, collision, UV precision, shader selectors and face order.
import { dressTile } from '../../../src/counties/dress.js'
import { setHeightMap } from '../../../src/land.js'
import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
import { sections } from '../../../src/cluster.js'
import { loadCargo, unloadCargo } from '../../../src/cargo.js'
import { Batch } from '../../../src/batch.js'
import { hamlet } from '../../../src/mill/plan.js'
import assert from 'node:assert/strict'
const { abs, max } = Math
setHeightMap(surveyImage().rgba)
streets()
const list = [
  [14, -29],
  [25, 2],
  [-19, 26],
  [-32, -30],
  [-3, 21],
  [9, -21],
  [-16, -5],
  [-2, 5],
  [-5, 7],
  [17, -14],
]
for (let i = 0; i < 32 && list.length < 12; i++)
  for (let j = -4; j <= 5; j++) if (hamlet(i, j)) list.push([i, j])
let tiles = 0,
  faces = 0,
  total = 0,
  packed = 0,
  worst = 0,
  tint = 0,
  groups = 0,
  extremes = 0,
  near = 0,
  tex = 0,
  glyph = 0
for (const [i, j] of list) {
  const off = hamlet(i, j)?.offset || 0
  for (let step = 0; step < 16; step++) {
    const a = off
        ? Math.floor(off / 76) + (step % 2) - (step > 2 ? 1 : 0)
        : [0, -3, 1, 4, -1, 2, 6, -6, 7, -8, 9, -10, 5, -6, -1, 0][step],
      b = off ? Math.floor(step / 2) - 3 : [-1, 2, 3, -2, 0, -3, 5, 1, -4, 3, -2, -1, 0, -1, 5, -6][step]
    for (let level = 0; level < 2; level++) {
      const old = loadCargo(dressTile(i, j, a, b, level, Batch))
      const job = loadCargo(dressTile(i, j, a, b, level))
      const reference = unloadCargo(old.shipment)
      const data = structuredClone(job.shipment, { transfer: job.transfer })
      const result = unloadCargo(data)
      total += old.bytes
      packed += job.bytes
      assert.equal(reference.length, result.length)
      if (result.length) tiles++
      for (let k = 0; k < result.length; k++) {
        const [base, , type] = reference[k]
        const [g, , kind] = result[k]
        assert.equal(type, kind)
        assert.deepEqual(base.index.array, g.index.array)
        assert.deepEqual(base.boundingSphere, g.boundingSphere)
        const { sight, ...meta } = g.userData
        assert.deepEqual(base.userData, meta)
        const span = level ? 3.9 : 9.8
        const compare = sections(base, span)
        const read = sections(g, span)
        assert.deepEqual(compare, read)
        groups += compare.length
        if (sight) extremes += sight.data.length / 7
        faces += g.index.count / 6
        assert.deepEqual(Object.keys(base.attributes).sort(), Object.keys(g.attributes).sort())
        for (const [id, attribute] of Object.entries(g.attributes)) {
          const prev = base.attributes[id]
          const s = attribute.array,
            r = prev.array
          if (!globalThis.Float16Array || !(s instanceof Float16Array)) {
            assert.deepEqual(r, s)
            continue
          }
          assert.equal(s.length, r.length)
          if (id === 'uv') {
            for (let u = 0; u < s.length; u++) {
              const error = abs(s[u] - r[u])
              if (!(error <= max(0.00000006, abs(r[u]) * 0.000489)))
                throw new Error([id, u, s[u], r[u], error].join(' '))
              worst = max(worst, error)
              if (abs(r[u]) <= 1) near = max(near, error)
              const m = g.attributes.tint.array[4 * (u >> 1) + 3]
              if (m >= 915 && m <= 918) glyph = max(glyph, error * 2048)
              tex++
            }
          } else {
            assert.equal(id, 'tint')
            for (let u = 0; u < s.length; u++) {
              const error = abs(s[u] - r[u])
              if (u % 4 === 3 && error > 0) throw new Error(['material', u, s[u], r[u], error].join(' '))
              tint = max(tint, error)
            }
          }
        }
      }
    }
  }
}
assert(tiles > 40 && extremes > 300)
assert(tint < 0.0005 && near <= 0.000245 && glyph <= 0.501)
console.log({ tiles, faces, groups, extremes, total, packed, tex, worst, tint, near, glyph })
