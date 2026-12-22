// Validate every closed-shop entrance, especially the pad on a sloping
// corner, and sample the rendered geometry against its lease dimensions.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { setHeightMap, urban, ground } from '../../../src/land.js'
import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
import { center, clearBoroughs, facePoint, slope } from '../../../src/downtown/blocks.js'
import { choices } from '../../../src/downtown/materials.js'
import { columnBases } from '../../../src/downtown/portico.js'
import { joinery } from '../../../src/downtown/joinery.js'
import { Batch } from '../../../src/batch.js'
setHeightMap(surveyImage().rgba)
streets()
const { abs, max, min, atan2 } = Math
const sample = []
const report = {}
let sites = 0,
  without = 0,
  walkthrough = 0,
  hits = 0,
  errors = 0,
  stroke = 0,
  lowest = Infinity,
  highest = 0
class Test extends Batch {
  quad(a, b, c, d, col, m, u = 1, v = 1, shade = 1) {
    stroke++
    if (!Number.isFinite(col + m + u + v + shade) || !Number.isInteger(m) || col > 0xffffff)
      throw Error('colour')
    for (const q of [a, b, c, d]) {
      if (!Number.isFinite(q[0] + q[1] + q[2])) throw Error('extent')
      if (
        abs(q[0]) > this.piece.w * 0.5 + 0.079 ||
        q[1] < this.gate.sill - 0.339 ||
        q[1] > this.piece.h ||
        q[2] < 0 ||
        q[2] > this.c.glass + 1
      )
        throw Error([
          'span',
          JSON.stringify(q),
          this.gate.x,
          this.piece.w,
          this.gate.sill,
          this.piece.h,
          this.c.glass,
        ])
    }
  }
}
const B = new Test()
const views = new Map()
for (let j = -31; j <= 31; j++) {
  for (let i = -32; i < 32; i++) {
    if (!urban(i, j)) continue
    for (const t of center(i, j).blocks) {
      for (const wall of t.faces) {
        for (const p of wall.shops) {
          const c = choices(t, p)
          if (t.entry) {
            assert(!c.gate)
            walkthrough++
            continue
          }
          const g = c.gate
          if (!g) {
            without++
            continue
          }
          sites++
          const { x, i: k, span, height, paired, design, sill, top, number } = g
          assert(k >= 0 && k < c.count && span > 1 && height >= 2 && sill + height < top)
          assert(abs(x) + span * 0.5 < p.w * 0.5)
          assert(number > 0)
          assert(!p.compact && c.interval > span)
          const r = (report[design] ??= { sites: 0, pair: 0, height: 99, max: 0 })
          r.sites++
          if (paired) r.pair++
          r.height = min(r.height, height)
          r.max = max(r.max, height)
          for (let post of columnBases(p, c))
            if (abs(post - x) < span * 0.5 + 0.261) {
              if (sample.length < 7) sample.push(['post', t.i, t.j, p.number, post - x, span * 0.5])
              hits++
            }
          for (let k = -4; k <= 4; k++)
            for (let depth of [0.169, 0.244]) {
              const u = x + span * 0.125 * k
              const step = sill - slope(p, u, c.glass + depth)
              lowest = min(lowest, step)
              highest = max(highest, step)
              if (step < -0.005 || step > 0.308) {
                if (sample.length < 7) sample.push([p.number, k, step])
                errors++
              }
            }
          if (p.number % 97 === 0) {
            B.c = c
            B.piece = p
            B.gate = g
            joinery(B, p, c, false)
            joinery(B, p, c, true)
          }
          const dist = 3.29,
            aim = (design % 2 > 0 ? 1 : -1) * 0.841
          const walk = facePoint(p, x + aim, c.glass + dist)
          const yaw = -atan2(p.b, p.a) - atan2(aim, dist)
          const old = views.get(design)
          const weight =
            abs(g.sill + 0.113) +
            abs(ground(walk.x, walk.z) - p.y - sill + 0.1) +
            0.24 * abs(p.w - 10.146) +
            0.231 * Number(c.arcade)
          if (!old || weight < old.weight) {
            views.set(design, {
              design,
              weight,
              name: p.tenant.name,
              gate: g,
              addr: [i, j, t.u, t.v],
              view: [
                'door' + design,
                walk.x,
                walk.z,
                yaw,
                -0.087,
                p.y + sill + 1.536,
                p.b > 0.1 ? 16.31 : p.b < -0.1 ? 8.61 : 13.26,
                0,
              ],
            })
          }
        }
      }
    }
  }
  clearBoroughs()
}
console.table(report)
console.log({ sites, without, walkthrough, hits, errors, stroke, lowest, highest, sample })
writeFileSync('qa/lab/highDoors.json', JSON.stringify(Array.from(views.values())))
assert(sites > 45000 && walkthrough > 65000 && views.size === 8)
assert(!errors && !hits)
