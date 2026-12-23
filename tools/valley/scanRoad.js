// Verify that actual controls produced the yard departure. Check the
// driver, door and gas first so short motion tests need no GL context.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { framesOnRoadOrWater } from './reelCheck.js'
const name = process.argv[2] || 'departure'
assert(/^[\w-]+$/.test(name))
const folder = join('qa/works/tmp', name)
const load = (k) => JSON.parse(readFileSync(join(folder, k + '.json')))
const { plan, steps, fps, rate } = load('take')
const { stride, summary, contacts } = load('walk')
const { abs, hypot, max } = Math
assert.equal(plan.kind, 'turnout')
assert.equal(rate * plan.seconds, stride.length)
assert.equal(contacts.length, 0)
assert.deepEqual(
  summary.edges.map((a) => a.slice(1)),
  [
    ['KeyE', 0, true],
    ['KeyC', 3, false],
    ['KeyC', 0, false],
  ],
)
const entry = summary.edges[0][0]
let meters = 0,
  peak = 0,
  gear = 0,
  pass = 0,
  angle = 0,
  coast = 0,
  rpm = 0
for (let i = 0; i < stride.length; i++) {
  const s = stride[i],
    c = s[10]
  assert(s.slice(0, 9).every(Number.isFinite))
  if (i < entry) {
    assert(!c)
    continue
  }
  assert(c && c.model === 5)
  if (c.carStep) {
    assert(!pass && c.carStep.elapsed > angle)
    assert(c.carStep.u >= 0 && c.carStep.u <= 1)
    angle = c.carStep.elapsed
  } else {
    if (!pass) pass = i
    assert(c.dynamics && Number.isFinite(c.dynamics.rpm))
    gear = max(gear, c.dynamics.gear)
    rpm = max(rpm, c.dynamics.rpm)
    peak = max(peak, s[7])
  }
  if (i > entry) {
    const prior = stride[i - 1]
    const gap = hypot(s[0] - prior[0], s[1] - prior[1])
    assert(gap < 0.157)
    meters += gap
    if (gap > 0.001) coast = i
  }
}
assert(pass > entry + rate && pass < entry + 3 * rate && angle > 0.985)
assert(peak > 14 && gear >= 1 && rpm > 4000)
assert(abs(peak - summary.peak) < 0.003 && abs(meters - summary.distance) < 0.002)
assert(meters > 100 && coast < stride.length - rate * 0.38 && abs(summary.finalSpeed) < 0.009)
assert(summary.brake > rate && summary.throttle > rate)
const [x, z] = stride.at(-1)
assert(hypot(x + 63.163, z - 78.062) < 1.1)
console.log({ meters, peak, rpm, gear, pass, brakes: summary.brake, events: summary.edges, coast })
if (!process.argv.includes('--motion'))
  framesOnRoadOrWater({ folder, load, plan, fps, rate, steps, summary, stride })
