import assert from 'node:assert/strict'
import { Metal } from '../../src/motors/crumple.js'
import { Driveline } from '../../src/motors/voices.js'
import { sensors } from '../../src/motors/onboard.js'
const { abs, max, min, log10 } = Math
let peak = 0,
  attempts = 0,
  quiet = Infinity,
  loud = 0
for (const rate of [22050, 32000, 44100, 48000, 88200, 96000]) {
  for (const pan of [-0.67, 0, 0.67])
    for (const cabin of [false, true]) {
      let lastGap = Infinity,
        slow = 0
      for (const speed of [1.3, 3, 8, 16.3, 25, 36]) {
        const u = new Metal(rate)
        const l = new Float32Array(rate * 0.43),
          r = new Float32Array(l.length)
        u.reflector({ speed, pan }, cabin)
        assert(!u.strikes && u.len === 6)
        const gap = u.modes[3].start
        assert(gap < lastGap)
        assert(abs(gap / rate - min(0.126, 0.371 / speed)) < 1 / rate)
        lastGap = gap
        for (let j = 0; j < l.length; j += 128) u.render(l, r, j, min(l.length, j + 128))
        assert.equal(u.len, 0)
        let left = 0,
          right = 0
        for (let j = 0; j < l.length; j++) {
          peak = max(peak, abs(l[j]), abs(r[j]))
          left += l[j] ** 2
          right += r[j] ** 2
        }
        // The valance transfers part of its lower mode across the chassis.
        const balance = (right - left) / (right + left)
        if (pan === 0) assert.equal(balance, 0)
        else assert(balance / pan >= 0.75 && balance / pan <= 1.01)
        const level = (left + right) / l.length
        assert(level > 0.000006 && level < 0.00045)
        if (speed === 1.3) slow = level
        if (speed > 20) assert(level > slow * 2.5)
        quiet = min(quiet, level)
        loud = max(loud, level)
        attempts++
      }
      for (const yaw of [0, Math.PI / 2]) {
        const read = sensors()
        const p = {
          mode: 'drive',
          dynamics: { gear: 0, rpm: 1500 },
          heading: 0,
          model: 5,
          v: 12,
          now: 1,
          driveCam: cabin ? 0 : 3,
          yaw,
        }
        read(p, 1, false)
        p.markerTap = { at: 1, speed: 12, side: pan, forward: 2.3 }
        const v = read(p, 1, false)
        assert(abs(v.brush.pan - (yaw ? -0.78 : 0.669 * pan)) < 0.001)
        const driver = new Driveline(rate)
        driver.update(v)
        assert.equal(driver.metal.len, 6)
        driver.update(read(p, 1, false))
        assert.equal(driver.metal.len, 6)
        assert.equal(driver.metal.strikes, 0)
      }
    }
}
assert(peak < 0.38)
console.log({ attempts, peak, quiet: 10 * log10(quiet), loud: 10 * log10(loud) })
