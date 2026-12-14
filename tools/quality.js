import { adaptation } from '../src/quality.js'
import assert from 'node:assert/strict'
const q = adaptation()
let r
const frame = (dt, moving = true, t = 1) => {
  for (let i = 0; i < t; i++) r = q(dt, moving, 1920 * 1080)
  return r
}
assert.equal(frame(0.016, true, 70).scale, 1)
assert.equal(frame(0.06).scale, 1)
assert.equal(frame(0.016).scale, 1)
assert(frame(0.059, true, 24).scale < 0.6)
frame(0.4)
assert(frame(0.4).slow)
assert(frame(0.08, true, 34).scale < 0.3)
assert(frame(0.08, false, 12).resting)
assert.equal(r.scale, 1)
assert(frame(0.096).scale < 0.3)
assert.equal(frame(0.016, true, 500).scale, 1)
assert(!r.slow)
let changes = 0,
  prior = 1
for (let i = 0; i < 1200; i++) {
  let v = frame(0.024 + (i % 5) * 0.004)
  if (v.scale !== prior) changes++
  prior = v.scale
}
assert(changes < 3)
console.log('Adaptive, slow, sharp still, recovery and threshold-stability tests passed.')

// Expensive initialization is a one-off, including when the first frame
// follows the loading screen by several seconds.
for (let pixels of [1024 * 768, 1920 * 1080, 3840 * 2160]) {
  const view = adaptation()
  assert.equal(view(0.016, false, pixels).scale, 1)
  const ready = view(2.61, false, pixels)
  assert(!ready.slow && ready.resting && ready.scale === 1)
  for (let i = 0; i < 12; i++) assert.equal(view(0.018, false, pixels).scale, 1)
  assert.equal(view(0.018, true, pixels).scale, 1)
  assert.equal(view(0.917, true, pixels).scale, 1)
  for (let i = 0; i < 55; i++) assert.equal(view(0.019, true, pixels).scale, 1)
  let busy = view(0.51, true, pixels)
  busy = view(0.71, true, pixels)
  assert(busy.scale <= 0.4 && busy.slow)
  for (let i = 0; i < 6; i++) busy = view(0.18, false, pixels)
  assert.equal(busy.scale, 1)
  assert(busy.resting && busy.slow)
  for (let i = 0; i < 600; i++) busy = view(0.005, false, pixels, true)
  assert(busy.slow)
  assert(view(0.008, true, pixels, true).scale <= 0.4)
  for (let i = 0; i < 490; i++) busy = view(0.016, true, pixels)
  assert.equal(busy.scale, 1)
  assert(!busy.slow)
}
console.log('Cold start, streaming stall, held frame and recovery checks passed at three viewport sizes.')
