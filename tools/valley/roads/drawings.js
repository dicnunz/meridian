// Generate the first-stage alignments. The final graph is drawn over this
// temporary table, so removing one link can't perturb every other street.
import { initialise } from './basins.js'
import { junctions, size } from './junctions.js'
import { section } from './pins.js'
import { fit } from './course.js'
import { shift } from '../../../src/land.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

initialise()
const { lookup, index, totals } = junctions()
const track = new Float64Array(size * 128)
let count = 0,
  unlocked = 0,
  worst = 0,
  changes = 0
for (let axis = 0; axis <= 1; axis++)
  for (let lane = -32; lane < 32; lane++) {
    const p = section(lookup, axis, lane)
    changes += fit(p)
    count += p.seams.length
    const { centre: c, spacing, locked, u } = p
    for (let j = 0; j < size; j++) {
      const d = c[j] - (axis ? shift(u(j)) : 0)
      if (locked[j] === 2) assert.equal(d, 0)
      if (!locked[j]) unlocked++
      const slope = (c[axis ? j + 1 : (j + 1) & 4095] - c[j]) / spacing
      worst = Math.max(worst, Math.abs(slope))
      assert(Number.isFinite(d) && Math.abs(d) < 318, [axis, lane, j, d].join(', '))
      track[(axis * 64 + lane + 32) * size + j] = d
    }
  }
assert(worst < 0.58)
mkdirSync('qa/works/tmp', { recursive: true })
mkdirSync('qa/lab', { recursive: true })
writeFileSync('qa/works/tmp/control-points.bin', Buffer.from(track.buffer))
writeFileSync('qa/lab/saddles.json', JSON.stringify([...index.values()]))
console.log({ totals, count, changes, unlocked, worst })
