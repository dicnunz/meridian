import { adaptation, movementClock, presentationScale, restPreview } from '../src/quality.js'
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

// Sustained 30-45 fps at the top setting, smooth at the next. An
// isolated missed frame should have no effect. Avoid a repeating cycle
// of resize, slow frames, resize and recovery when driving for a minute.
for (const busy of [0.024, 0.031, 1 / 30, 1 / 28]) {
  const view = adaptation()
  let last = 1,
    transitions = 0,
    misses = 0
  for (let i = 0; i < 3600; i++) {
    const dt = last === 1 ? busy : 1 / 60
    if (dt > 0.021) misses++
    const current = view(dt, true, 1920 * 1080).scale
    if (current !== last) transitions++
    last = current
  }
  assert(transitions <= 16, 'Swapped render targets too often ' + transitions)
  assert(misses < 220, 'Budget response too slow ' + misses)
}
{
  const view = adaptation()
  for (let i = 0; i < 2220; i++) assert.equal(view(i % 23 === 8 ? 0.072 : 1 / 60, true, 1228000).scale, 1)
  let settled
  for (let i = 0; i < 2000; i++) settled = view(1 / 30, true, 1228000)
  assert(settled.scale >= 0.6 && settled.scale < 1)
}
console.log('Repeated vs isolated missed refreshes, 30 Hz floor, one minute at a quality threshold passed.')

const clock = movementClock()
for (const hz of [30, 60, 75, 90, 120, 144]) {
  for (let f = 0; f < 190; f++) assert.equal(clock(1 / hz), 1 / hz)
  assert(clock(2.5) < 0.078)
  assert(clock(0.26) < 0.078)
}
let qslow
for (let f = 0; f < 50; f++) qslow = clock(0.135)
assert.equal(qslow, 0.135)
for (let f = 0; f < 50; f++) assert.equal(clock(1 / 60), 1 / 60)
assert(clock(2.4) < 0.05)
console.log('Motion advances at display time with bounded progress through stalls.')

for (const px of [960 * 540, 1920 * 1080, 3840 * 2160]) {
  const start = adaptation(true)
  const view = start(0.016, false, px)
  assert(view.slow && view.resting && view.scale === 1)
  assert(start(11, false, px).resting)
  for (let i = 0; i < 500; i++) assert(start(0.016, false, px, true).slow)
  const moving = start(0.016, true, px, true)
  assert(moving.slow && !moving.resting && moving.scale <= 0.4)
  let next
  for (let i = 0; i < 680; i++) next = start(0.016, true, px)
  assert(!next.slow && next.scale === 1)
}
console.log('Software entry starts sharp, moves immediately in budget, returns to native on recovery.')

{
  const raw = [0.13, 0.28, 0.4, 0.44, 0.55, 0.599, 0.6, 0.7, 0.85, 1, 1.5]
  for (const [w, h] of [
    [360, 768],
    [932, 430],
    [960, 540],
    [1365, 768],
    [2560, 1600],
    [2160, 3840],
    [5120, 2160],
  ]) {
    for (const resolution of raw) {
      const output = presentationScale(w, h, resolution)
      if (resolution >= 0.6) assert.equal(output, resolution)
      else {
        assert(output >= resolution && output <= Math.min(1, resolution * 2))
        assert(output === resolution || w * h * output * output <= 1560000.01)
      }
    }
  }
  console.log('Bounded presentation footprint in portrait, landscape, wide and high-DPI windows.')
}

{
  let frames = 0
  for (const hz of [30, 60, 90, 120])
    for (const heavy of [18, 24, 28, 33, 39, 100, 220]) {
      const f = adaptation(),
        pixels = 1920 * 1080
      let a,
        low = 0,
        travel = 0,
        changes = 0,
        missed = 0
      for (let i = 0; i < 120; i++) a = f(1 / 60, true, pixels)
      for (let i = 0; i < 5400; i++) {
        const ms = a.travel || a.scale < 0.6 ? 1000 / hz : Math.max(heavy, 1000 / hz)
        const b = f(ms / 1000, true, pixels)
        changes += a.scale !== b.scale || a.travel !== b.travel
        missed += ms > 21
        low += b.scale < 0.7
        travel += !!b.travel
        if (b.travel) assert.equal(b.scale, 0.7)
        if (i % 120 === 0)
          assert.equal(f(2, true, pixels, true).scale, b.scale, 'Held image affected budget')
        a = b
        frames++
      }
      const id = JSON.stringify({ hz, heavy, changes, missed, low, travel })
      assert(changes < 22, id)
      if (hz === 30) {
        if (heavy <= 33) {
          assert(travel > 0 && travel <= 48 && low === 0, id)
          assert(!a.travel && a.scale === 0.7, id)
        }
      } else if (heavy === 18) assert(!changes && !missed && !travel && !low, id)
      else if (heavy <= 33) assert(travel > 5200 && missed < 200 && !low, id)
      else assert(low > 5150 && missed < 250, id)
    }
  assert.equal(presentationScale(1280, 720, 0.7, true), 1)
  assert.equal(presentationScale(1280, 720, 0.7, false), 0.7)
  assert.equal(presentationScale(3840, 2160, 0.7, true), 0.7)
  console.log(
    frames +
      ' display samples including 30 Hz lock, renderer trials, missed refreshes and repeated expensive promotions.',
  )
}

{
  let steps = 0
  for (const [width, height] of [
    [320, 560],
    [982, 540],
    [1920, 1080],
    [2560, 1440],
    [3840, 2160],
    [5120, 2880],
  ]) {
    const pixels = width * height
    for (const fps of [3, 10, 25, 60, 144]) {
      const preview = restPreview()
      const rest = { scale: 1, resting: true, slow: true }
      const walk = { scale: Math.min(0.4, Math.sqrt(110000 / pixels)), resting: false, slow: true }
      // No startup delay. Slow but nonmoving frames can never arm one.
      assert.equal(preview(0, pixels, rest, false, true), 0)
      assert.equal(preview(100, pixels, walk, false, true), 0)
      assert.equal(preview(800, pixels, rest, false, true), 0)
      assert.equal(preview(880, pixels, walk, true, true), 0)
      assert.equal(preview(960, pixels, walk, false, true), 0)
      const active = preview(2000, pixels, rest, false, true)
      assert(active > walk.scale && active <= 0.7 && active * active * pixels < 455001)
      for (let i = 0; i <= fps * 7; i++) {
        const t = 2000 + (1000 * i) / fps
        assert.equal(preview(t, pixels, rest, false, true), t < 6200 ? active : 0)
        steps++
      }
      for (const disabled of ['scope', 'normal', 'strong', 'repeat']) {
        assert.equal(preview(10000, pixels, walk, true, true), 0)
        assert.equal(preview(10100, pixels, rest, false, true), active)
        if (disabled === 'scope') assert.equal(preview(11200, pixels, rest, false, false), 0)
        if (disabled === 'normal')
          assert.equal(preview(11200, pixels, { ...rest, slow: false }, false, true), 0)
        if (disabled === 'strong')
          assert.equal(preview(11200, pixels, { ...walk, scale: 0.7 }, true, true), 0)
        if (disabled === 'repeat') assert.equal(preview(11200, pixels, walk, true, true), 0)
        assert.equal(preview(14900, pixels, rest, false, true), disabled === 'repeat' ? active : 0)
      }
    }
  }
  console.log(
    steps + ' preview deadlines across six viewports, with startup, optics, recovery and renewed input.',
  )
}
