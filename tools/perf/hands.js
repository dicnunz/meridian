// Replay sub-frame changes through the same movement sampler used by
// walking, steering, flying, touch buttons and the virtual thumb stick.
// Compare the integral with an independently timed reference.
import assert from 'node:assert/strict'
import { movementInput } from '../../src/movementInput.js'
import { turnAxis } from '../../src/controls.js'
let seed = 571441
const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
let checks = 0,
  largest = 0,
  integral = 0,
  prior = 0
function fixture() {
  const keys = new Set(),
    stick = { x: 0, y: 0 }
  const control = movementInput(keys, stick)
  function press(code, t) {
    keys.add(code)
    control.press(code, t)
  }
  function lift(code, t) {
    control.lift(code, t)
  }
  return { keys, stick, control, press, lift }
}
const close = (a, b, tolerance = 1e-9) => {
  assert.ok(Math.abs(a - b) <= tolerance, JSON.stringify({ a, b, tolerance }))
  checks++
}
for (const ms of [8.33, 11.11, 16.67, 25, 33.33, 48, 50, 76, 100, 170, 223, 270]) {
  const { keys, stick, control, press, lift } = fixture()
  let current = 0,
    old = 0
  for (let i = 0; i < 2500; i++) {
    const on = random() * ms,
      off = on + random() * (ms - on),
      end = ms + 10000
    const x = 0.1 + 0.9 * random(),
      y = 0.3 - 0.8 * random()
    press('ArrowLeft', 10000 + on)
    press('KeyD', 10000 + on)
    control.point(x, y, 10000 + on)
    lift('ArrowLeft', 10000 + off)
    lift('KeyD', 10000 + off)
    control.point(0, 0, 10000 + off)
    let duration = 0,
      axis = 0,
      total = 0
    control.advance(end, ms * 0.001, (dt) => {
      assert.ok(dt > 0 && dt <= 0.015001)
      assert.equal(keys.has('ArrowLeft'), keys.has('KeyD'))
      if (keys.has('KeyD')) duration += dt * 1000
      axis += stick.x * dt * 1000
      total += dt
    })
    close(axis, duration * x)
    close(total, ms / 1000)
    assert.ok(duration > 0)
    assert.equal(stick.x, 0)
    assert.equal(stick.y, 0)
    assert.equal(keys.size, 0)
    const error = Math.abs(duration - off + on)
    const baseline = Math.abs((Math.min(8, Math.ceil(ms / 15)) * ms) / Math.ceil(ms / 15) - off + on)
    assert.ok(error <= 15.001, JSON.stringify({ ms, on, off, duration }))
    largest = Math.max(error, largest)
    current += error
    old += baseline
    checks += 7
  }
  console.log(ms, 'ms tap error | ms', +(current / 2500).toFixed(3), 'older', +(old / 2500).toFixed(3))
  if (ms > 40) assert(current < 0.41 * old)
  integral += current
  prior += old
}
// A slow camera pan has its own easing. The area under its velocity
// curve must still match the commanded angle after settling.
for (const ms of [8, 13, 17, 24, 41, 59, 85, 140, 223, 270]) {
  for (const tau of [0, 0.042, 0.118]) {
    const rotation = turnAxis()
    for (let i = 0; i < 200; i++) {
      const { keys, control, press, lift } = fixture()
      const on = random() * ms,
        off = on + ms * (2 + random() * 4),
        end = off + 3000
      let angle = 0
      for (let t = 0; t < end; t += ms) {
        if (on >= t && on < t + ms) press('ArrowRight', on)
        if (off >= t && off < t + ms) lift('ArrowRight', off)
        control.advance(t + ms, ms / 1000, (dt) => {
          angle += rotation(+keys.has('ArrowRight'), dt, tau)
        })
      }
      close(angle, (off - on) / 1000, ms <= 30 ? ms / 1000 + 0.0001 : 0.006)
      assert.ok(!keys.has('ArrowRight'))
    }
  }
}
for (const code of [
  'ControlLeft',
  'ShiftLeft',
  'ShiftRight',
  'ControlRight',
  'Space',
  'KeyQ',
  'KeyE',
  'KeyS',
  'KeyW',
  'KeyD',
  'KeyA',
  'ArrowLeft',
  'ArrowRight',
  'ArrowDown',
  'ArrowUp',
]) {
  const { keys, stick, control, press, lift } = fixture()
  press(code, 600)
  control.point(0.8, 0.4, 610)
  control.advance(620, 0.013, () => assert.ok(keys.has(code)))
  control.advance(710, 0.09, () => assert.ok(keys.has(code)))
  lift(code, 787)
  control.point(0, 0, 787)
  let pressure = 0,
    grip = 0
  control.advance(902, 0.192, (dt) => {
    if (keys.has(code)) pressure += dt
    grip += dt * stick.x
  })
  close(pressure, 0.077, 0.008)
  close(grip, pressure * 0.8)
  press(code, 942)
  control.point(-0.6, 0.6, 960)
  keys.clear()
  control.clear()
  stick.x = stick.y = 0
  control.advance(970, 0.03, () => {
    assert.ok(!keys.has(code))
    assert.equal(stick.x, 0)
  })
  press(code, 990)
  lift(code, 1060)
  press(code, 1082)
  control.advance(1100, 0.13, () => {})
  assert.ok(keys.has(code))
  lift(code, 1105)
  control.advance(1111, 0.011, () => {})
  assert.ok(!keys.has(code))
  press(code, 1150)
  keys.clear() // an external mode swap
  control.advance(1180, 0.06, () => assert.ok(!keys.has(code)))
  control.clear()
  press(code, 1210)
  let called = 0
  control.advance(1320, 0.14, () => {
    called++
    control.clear()
    keys.clear()
  })
  assert.equal(called, 10)
  assert.equal(keys.size, 0)
  checks += 9
}
const { control, stick } = fixture()
for (let i = 1; i < 50000; i++) control.point(Math.sin(i), Math.cos(i), (120 * i) / 50000)
control.advance(120, 0.12, (dt) => assert.ok(dt <= 0.015))
close(stick.x, Math.sin(49999))
close(stick.y, Math.cos(49999))
console.log(checks, 'checks. Worst timing error', largest, 'ms. Total error ratio', integral / prior)
