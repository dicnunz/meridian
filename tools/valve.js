import assert from 'node:assert/strict'
import { bell } from '../src/bell/survey.js'
import { valve } from '../src/bell/waterworks.js'
import { actuation, byWheel, turnWheel } from '../src/bell/pressure.js'
const p = { x: bell.x + valve.x - 1.27, y: bell.top + 1.72, z: bell.z + valve.z, mode: 'walk' }
assert(byWheel(p))
for (let field of [
  { mode: 'drive' },
  { mode: 'rail' },
  { deck: {} },
  { streetcar: {} },
  { x: bell.x + valve.x + 7.16 },
  { y: p.y + 6.24 },
])
  assert(!byWheel({ ...p, ...field }))
assert.equal(actuation(0).valve, 0)
assert(turnWheel(5))
let previous = actuation(4.98)
let peak = 0
for (let k = 0; k < 4800; k++) {
  const now = 5 + k / 100
  const sample = actuation(now)
  assert(sample.angle >= previous.angle - 1e-6)
  assert(sample.angle - previous.angle < 0.00317)
  assert(Math.abs(sample.pressure - previous.pressure) < 0.009)
  assert(sample.valve >= 0 && sample.valve <= 1)
  peak = Math.max(peak, sample.pressure)
  previous = sample
}
assert.equal(peak, 1)
assert.equal(previous.valve, 0)
assert.equal(previous.pressure, 0)
assert(turnWheel(57))
assert(Math.abs(previous.angle - actuation(57).angle) < 1e-6)
assert(!turnWheel(66))
assert(!actuation(67).active)
assert(actuation(67).pressure > 0)
assert.equal(actuation(70).pressure, 0)
assert(turnWheel(71))
assert(!turnWheel(71.01))
assert.equal(actuation(77).pressure, 0)
console.log('Wheel, height, accessible side, 4800 continuity checks, shutoff and restart passed')
