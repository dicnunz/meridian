import assert from 'node:assert/strict'
import { frameWindow } from '../../src/frameMeter.js'
let n = 0
const check = (actual, expected) => {
  assert.ok(Math.abs(actual - expected) < 0.000001, actual + ' vs ' + expected)
  n++
}
const log = frameWindow()
for (const hz of [1, 5, 15, 24, 29.97, 30, 45, 50, 59.94, 60, 75, 90, 120, 144, 165, 200, 240, 360, 480]) {
  log.reset()
  assert.equal(log.read(), null)
  let t = 0
  for (let k = 0; k < 3500; k++) {
    t += 1000 / hz
    log.append(t)
    if (k % 2 === 0) log.append(t)
    if (k % 7 === 0) log.append(NaN)
    if (k && k % 13 === 0) {
      const read = log.read()
      check(read.hz, hz)
      check(read.percentile, 1000 / hz)
      assert.equal(read.line.length, Math.min(42, k, Math.ceil(1.95 * hz)))
    }
  }
  // A single stall inside the 1.95-second lookback must be visible in
  // the rate and graph. A long series of them also changes the percentile.
  log.reset()
  for (let i = 0; i < 25; i++) log.append(i * 31)
  log.append(1100)
  const v = log.read()
  check(v.hz, 25000 / 1100)
  check(v.line.at(-1), 356)
  check(v.percentile, 31)
  log.append(1456)
  check(log.read().percentile, 356)
  log.append(8)
  assert.equal(log.read(), null)
  log.append(28)
  check(log.read().hz, 50)
  log.append(2031)
  check(log.read().hz, 1000 / 2003)
}
console.log(n, 'moving windows. Uniform and late frames, rate changes and epoch resets passed.')
