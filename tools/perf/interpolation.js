import { strict as assert } from 'node:assert'
import { trafficControl } from '../../src/borough/dispatch.js'
import { frameAt, cityRoutes } from '../../src/borough/routes.js'
import { survey } from '../../src/borough/axis.js'
const flow = trafficControl(cityRoutes(), 1)
flow.reset(1)
const scratch = { p: [0, 0], v: [0, 0], s: 0 }
let checks = 0,
  peak = 0,
  choices = 0,
  rears = 0
function verify(a, b) {
  assert.equal(b, scratch)
  assert.equal(a.s, b.s)
  assert.equal(a.p[0], b.p[0])
  assert.equal(a.p[1], b.p[1])
  const d = Math.hypot(a.v[0] - b.v[0], a.v[1] - b.v[1])
  peak = Math.max(peak, d)
  assert(d < 2e-14)
  checks++
}
for (let i = 0; i < 146; i++) {
  flow.simulate(i * 0.1)
  for (const d of flow.drivers) {
    verify(frameAt(d), frameAt(d, d.s, scratch))
    if (i % 12 !== 0) continue
    const n = d.run.length
    for (const s of [-0.476, 0, n - 1, n, n + 0.1, n + d.choice.bend.line.length + 0.231])
      verify(frameAt(d, s), frameAt(d, s, scratch))
    if (d.last) rears++
    choices++
  }
}
const line = survey([
  [0, 0],
  [2, 0],
  [2, 0],
  [0, 0],
  [-1, -1],
])
for (let s = -1; s < 7; s += 0.003) verify(line.frame(s), line.frame(s, scratch))
assert(choices > 500)
assert(rears > 1)
console.log({ drivers: flow.drivers.length, choices, rears, checks, peak })
