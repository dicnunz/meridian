import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { Batch } from '../src/batch.js'
import { grade } from '../src/borough/grade.js'
import { readDeeds } from '../src/borough/titles.js'
import { cityShell } from '../src/borough/builders.js'
import { skin } from '../src/borough/bond.js'
import { parallel, interior, rectangle, scaledRing } from '../src/borough/surveyor.js'
import { contains, dist, step, dot } from '../src/borough/axis.js'
import * as models from '../src/borough/utility.js'
import { bell } from '../src/bell/survey.js'
setHeightMap(readFileSync(process.argv[2]))
const { deeds, utilities } = cityShell()[0][0].userData
const all = readDeeds(deeds)
for (let block of all.blocks) skin(block)
const stock = new Map(all.stock.map((b) => [b.id, b]))
const used = new Set(),
  views = []
let total = 0
for (let [key, list] of Object.entries(utilities)) {
  const tiers = []
  let bounds
  for (let t of [2, 1, 0]) {
    const b = new Batch(true)
    models[key](b, t)
    const g = b.build()
    for (let attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite), key)
    if (t === 2) {
      g.computeBoundingBox()
      bounds = g.boundingBox
    }
    tiers.push(b.i.length / 3)
  }
  console.log(key, list.length, tiers)
  for (let row of list) {
    assert(row.length === 12 && row.every(Number.isFinite))
    const [x, y, z, turn, sx, sy, sz, code, r, s, t, id] = row
    const b = stock.get(id)
    assert(b)
    assert(b.type !== 'tower')
    assert(contains(b.ring, [x, z]), [key, id, x, z])
    assert(y >= b.top - 0.14 && y <= b.top + 4.621, [key, id, b.top, y])
    assert(code === (key === 'banks' ? -3 : 0))
    assert(sx > 0 && sz > 0 && sy > 0)
    // Measure asymmetric projections, e.g. the ridgeward half
    // of a dormer roof and the ladder up to the lift machinery.
    const shell = b.paint.shell
    const deck =
      shell === 'hip'
        ? parallel(b.ring, -0.384)
        : shell === 'mansard'
          ? scaledRing(b.ring, b.c, 0.767)
          : b.type === 'wedge'
            ? scaledRing(b.ring, b.c, 0.88)
            : b.ring
    const { min, max } = bounds
    const along = [Math.cos(turn), -Math.sin(turn)]
    const middle = step([x, z], along, (min.x + max.x) * 0.5 * sx, (min.z + max.z) * 0.5 * sz)
    const limit = rectangle(middle, (max.x - min.x) * sx, (max.z - min.z) * sz, along)
    for (let p of limit) assert(interior(deck, p, 0.047), [id, key, shell])
    if (key === 'banks') {
      assert(s > 0.16 && s < 1.21, s)
      const offset = dot(along, b.facade.along)
      if (shell === 'mill' && b.ring.length === 4) assert(offset > 0.999)
      else if (shell === 'hip' && b.ring.length === 4) {
        const towards = dot(b.facade.out, [x - b.c[0], z - b.c[1]])
        assert(towards * offset < 0)
      }
    }
    used.add(id)
    total++
  }
  const candidates = list.slice().sort((a, b) => dist([a[0], a[2]], [0, 0]) - dist([b[0], b[2]], [0, 0]))
  const view = (key, r, distance, up, tip, angle = 0.527) => {
    if (!r) return
    let [x, y, z, a] = r
    let px = x + distance * Math.sin(a + angle),
      pz = z + distance * Math.cos(a + angle)
    let py = y + up
    let yaw = -(a + angle),
      pitch = -Math.atan((up - tip) / distance)
    let at = [bell.x + px, bell.z + pz, yaw, pitch]
    views.push({ name: key, at, alt: py - grade(px, pz), hour: 13.1, fov: 50 })
  }
  if (key === 'garden') view(key, candidates[0], 5.1, 5.314, 1.181, -0.43)
  else if (key === 'cistern') view(key, candidates[0], 10.2, 7.1, 3.81)
  else if (key === 'liftRoom') view(key, candidates[1], 6.27, 3.111, 1.726)
  else if (key === 'banks') {
    view(key, candidates[2], 5.46, 4.317, 0.836)
    view(
      'slopes',
      candidates.find((e) => stock.get(e[11]).paint.shell === 'mill'),
      10.496,
      7.038,
      0.919,
    )
    view(
      'slates',
      candidates.find((e) => stock.get(e[11]).paint.home),
      8.146,
      6.89,
      0.337,
    )
  } else
    view(
      key,
      candidates[0],
      key === 'fan' ? 3.11 : 5.487,
      key === 'fan' ? 2.41 : 4.57,
      key === 'flue' ? 2.114 : 0.842,
    )
}
assert(total > 4500 && used.size > 1740)
console.log({ total, equipped: used.size, buildings: stock.size })
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify({ views }, null, 2) + '\n')
