// Verify edge-of-town planting against measured physical pavements.
// The last commercial buildings extend a full half-block beyond the
// old clearing line. Test face, window corners and the foot of the walk.
import assert from 'node:assert/strict'
import { setHeightMap, X, Z, shift, crop, developed, urban } from '../../../src/land.js'
import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
import { center, clearBoroughs, facePoint } from '../../../src/downtown/blocks.js'
import { hamlet } from '../../../src/mill/plan.js'
import { millPlots } from '../../../src/mill/plots.js'
import { suburbs } from '../../../src/counties/form.js'
import { lots, point } from '../../../src/counties/lots.js'
setHeightMap(surveyImage().rgba)
streets()
const { abs, max, round } = Math
const by = {}
const outside = []
function check(k, p, id) {
  const { x, z } = p
  const a = (by[k] ??= { count: 0, open: 0, grain: 0, active: 0, u: 0, v: 0 })
  a.count++
  const u = x - shift(z),
    dx = abs(u - X * round(u / X)),
    dz = abs(z - Z * round(z / Z))
  a.u = max(a.u, dx)
  a.v = max(a.v, dz)
  const open = !developed(x, z),
    wheat = crop(x, z)
  if (open) a.open++
  if (wheat) a.grain++
  if (open && wheat) a.active++
  if ((open || wheat) && outside.length < 12)
    outside.push([k, id, +x.toFixed(1), +z.toFixed(1), open, wheat])
}
for (let j = -31; j <= 31; j++) {
  for (let i = -32; i < 32; i++) {
    if (urban(i, j)) {
      for (const t of center(i, j).blocks) {
        const k = max(abs(t.u), abs(t.v)) === 6 ? 'outer' : 'town'
        for (const wall of t.faces) {
          for (const p of wall.shops) {
            for (const u of [-0.46, 0, 0.46]) {
              check(k, facePoint(p, p.w * u, p.lip + 0.187), p.number)
              const reach = wall.main
                ? 23.941 - t.w * 0.5 + wall.s * (shift(p.z - wall.b * u * p.w) - shift(t.b))
                : 19.946 - t.d * 0.5
              check(k, facePoint(p, p.w * u, reach), p.number)
            }
          }
        }
      }
    }
    const a = suburbs(i, j) || hamlet(i, j)
    if (!a) continue
    for (const b of (a.mill ? millPlots(a) : lots(a)).plots) {
      if (!b.tenant) continue
      for (const u of [-0.463, 0, 0.463]) {
        for (const z of [0.161, 1.822])
          check((a.mill ? 'mill' : 'sub') + b.kind, point(b, u * b.w, b.d * 0.5 + z), b.tenant.name)
      }
    }
  }
  clearBoroughs()
}
console.table(by)
console.log(outside)
assert(by.outer.count > 10000)
assert(by.outer.grain === 0 && by.outer.open === 0)
assert(by.town.grain === 0 && by.town.open === 0)
assert(!crop(-4881.94, 32644.6))
assert(developed(-4881.94, 32644.6))
for (let a of Object.values(by)) assert(!a.active)
