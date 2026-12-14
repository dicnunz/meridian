import assert from 'node:assert/strict'
import { chassis, gearbox, revs, accelerate } from '../src/powertrain.js'
let count = 0
const specs = []
for (let model = 0; model < 8; model++) {
  let dry = 0
  for (const dt of [1 / 120, 1 / 60, 0.014, 0.032])
    for (const weather of [0, 1, 2])
      for (const slope of [0, -0.11, 0.14]) {
        const p = { model, v: 0, rainLevel: Math.min(1, weather), snow: weather === 2 }
        const cap = chassis[model][0],
          range = new Set()
        function test(throttle, boost = false, brake = false) {
          const next = accelerate(p, throttle, boost, brake, slope, dt)
          assert(Math.abs(next - p.v) <= dt * 24)
          assert(next >= -13 && next <= cap)
          p.v = next
          const rpm = revs(p)
          assert(rpm > 500 && rpm < 8400)
          range.add(gearbox(p))
          count++
        }
        let time = 0
        while (p.v * 3.6 < 100 && time < 27) {
          test(1, true)
          time += dt
        }
        assert(time < 27)
        if (!slope && !weather && dt === 1 / 120) {
          dry = time
          specs.push([model, Math.round(100 * time) / 100, Math.round(3.6 * cap)])
        }
        if (!slope && weather) assert(time > dry)
        while (p.v < cap && time < 61) {
          test(1, true)
          time += dt
        }
        if (weather < 2 && !slope) {
          assert.equal(p.v, cap)
          assert.equal(range.size, 6)
        }
        for (let i = 0; i < 8 / dt; i++) test(1)
        assert(p.v <= 39)
        for (let i = 0; i < 7 / dt; i++) test(0, false, true)
        assert.equal(p.v, 0)
        for (let i = 0; i < 7 / dt; i++) test(-1)
        assert(p.v < -7)
        for (let i = 0; i < 30 / dt; i++) test(0)
        assert.equal(p.v, 0)
      }
}
console.log(count, 'physics steps. Flat road, grade, rain, snow, boost, brake and reverse', specs)
