// Cross-check every actual image with the movement clock, including
// the step on board, a close pass with a moving sailboat and the arc
// from the seated camera to a view astern.
import { readFileSync } from 'node:fs'
import { framesOnRoadOrWater } from './reelCheck.js'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { fleetNear } from '../../src/valley/keel/traffic.js'
import { shoreline } from '../../src/works/bounds.js'
const name = process.argv[2] || 'wake'
assert(/^[\w-]+$/.test(name))
const folder = join('qa/works/tmp', name)
const load = (k) => JSON.parse(readFileSync(join(folder, k + '.json')))
const { plan, steps, fps, rate } = load('take')
const { stride, contacts, summary } = load('walk')
const { hypot, round } = Math
const dry = process.argv.includes('--motion')
assert.equal(plan.kind, 'runabout')
assert.equal(stride.length, round(rate * plan.seconds))
assert.equal(summary.miss, 0)
assert(summary.distance > 208 && summary.peak > 24 && summary.steps > 4)
assert.deepEqual(
  summary.edges.map((v) => v[1]),
  ['Board skiff', 'Seated', 'C'],
)
assert(contacts.length >= 4 && contacts.length === summary.contacts)
let index = 0,
  soon = Infinity,
  at
for (const s of stride) {
  assert(s.slice(0, 6).every(Number.isFinite))
  const t = ++index / rate
  if (t > plan.board + 0.01) assert(s[10] && Number.isFinite(s[11]))
  const x = s[0] + shoreline.x,
    z = s[1] + shoreline.z
  fleetNear(x, z, t + plan.start, 73, (o) => {
    if (!o.raised) return
    const d = hypot(x - o.x, z - o.z)
    if (d < soon) {
      soon = d
      at = t
    }
  })
}
assert(soon > 8 && soon < 16)
console.log({
  steps: summary.steps,
  aboard: summary.distance,
  events: summary.edges,
  peak: summary.peak,
  closest: soon,
  at,
})
if (dry) process.exit()
framesOnRoadOrWater({ folder, load, plan, fps, rate, steps, summary, stride })
