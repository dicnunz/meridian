// Test the live renderer gate with controllable GPU completion times.
// No timers, no real GL context. Every poll must have a zero timeout.
import assert from 'node:assert/strict'
import { frameQueue } from '../../src/frameQueue.js'

let frames = 0
function trial(software = false, forced = false) {
  let t = 0,
    last = 0,
    sent = 0,
    count = 0,
    skips = 0
  let active = null,
    broken = null
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 16,
    WAIT_FAILED: 3,
    TIMEOUT_EXPIRED: 2,
    isContextLost: () => broken === 'lost',
    fenceSync(type, flags) {
      assert.equal(type, 16)
      assert.equal(flags, 0)
      assert.equal(active, null)
      if (broken === 'absent') return null
      count++
      return (active = { t, ready: Infinity })
    },
    clientWaitSync(f, flags, ns) {
      assert.equal(f, active)
      assert.equal(flags, 0)
      assert.equal(ns, 0)
      return broken === 'wait' ? 3 : t + 1e-7 < active.ready ? 2 : 0
    },
    deleteSync(f) {
      assert.equal(active, f)
      assert(!gl.isContextLost())
      active = null
    },
  }
  const queue = frameQueue(gl, software, forced)
  function tick(step, gpu, playing = true, error = null) {
    frames++
    broken = error
    if (error === 'lost') active = null
    t += step
    if (queue.ready(t)) {
      sent++
      queue.sent(t, (t - last) / 1000, playing)
      last = t
      if (active) active.ready = t + gpu
      return true
    }
    skips++
    return false
  }
  return { tick, read: () => ({ sent, count, skips, active: !!active }) }
}
for (const ms of [4.17, 6.87, 8.33, 11.11, 13.97, 16.67, 25, 33.33, 40, 50]) {
  const q = trial()
  for (let i = 0; i < 7200; i++) assert(q.tick(i % 33 === 21 ? 78 : ms, ms * 0.93))
  assert.deepEqual(q.read(), { sent: 7200, count: 0, skips: 0, active: false })
}
{
  const q = trial()
  // Pause and tab changes must not create a sequence of late frames.
  for (let i = 0; i < 150; i++) q.tick(212, 500, false)
  for (let i = 0; i < 50; i++) q.tick(93, 277)
  assert.equal(q.read().count, 16)
  assert.equal(q.read().skips, 32)
  for (let i = 0; i < 100; i++) q.tick(16, 9)
  const before = q.read()
  for (let i = 0; i < 50; i++) q.tick(16, 11)
  assert.equal(q.read().count, before.count)
  assert.equal(q.read().skips, before.skips)
}
for (const hz of [30, 48, 60, 90, 120, 144, 240]) {
  const at = 1000 / hz
  for (const gpu of [63, 81, 157, 200, 425, 674]) {
    const q = trial(true)
    let samples = 0
    for (let i = 0; i < 281; i++) if (q.tick(at, gpu)) samples++
    const expected = 1 + Math.floor(280 / Math.ceil(gpu / at - 1e-8))
    assert(Math.abs(samples - expected) <= 1, JSON.stringify({ samples, expected, hz, gpu }))
    const slow = q.read()
    assert.equal(slow.count, samples)
    assert.equal(slow.skips, 281 - samples)
    const steady = trial(true)
    for (let i = 0; i < 45; i++) steady.tick(at, at * 0.65)
    assert.equal(steady.read().count, 5)
    assert.equal(steady.read().skips, 0)
  }
}
{
  const q = trial(true)
  assert(q.tick(16, 7390))
  assert(!q.tick(6890, 25))
  assert(q.tick(531, 26))
  assert(q.read().active)
}
for (const mode of ['wait', 'absent', 'lost', 'frozen']) {
  const q = trial(true)
  if (mode === 'absent') {
    assert(q.tick(16, 10, true, mode))
  } else {
    assert(q.tick(16, 1e9))
    if (mode === 'frozen') {
      assert(!q.tick(500, 1e9))
      assert(!q.tick(5200, 1e9))
      assert(q.tick(400, 1e9))
    } else assert(q.tick(23, 10, true, mode))
  }
  for (let i = 0; i < 242; i++) assert(q.tick(80, 380))
  assert(!q.read().active)
}
console.log(
  frames,
  'refresh ticks. Smooth displays, queue saturation, recovery, pauses, reset and timeouts all passed.',
)
