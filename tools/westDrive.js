import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { bell } from '../src/bell/survey.js'
import { setHeightMap, shift, X } from '../src/land.js'
import { followRoad } from '../src/driver.js'
import { motorwaySigns } from '../src/borough/arterial.js'
import { state, serviceClock, phaseDistance } from '../src/borough/timing.js'
setHeightMap(readFileSync(process.argv[2]))
const { abs, min, max, hypot } = Math
let red = 0,
  amber = 0,
  moved = 0,
  waited = 0,
  failed = 0,
  close = 1e5,
  worst = 0,
  total = 0,
  through = 0,
  steps = 0
const failures = [],
  record = (...x) => {
    if (failures.length < 5) failures.push(x)
  }
for (let dir of [-1, 1]) {
  const marks = motorwaySigns().filter((n) => n.axis === 1 && n.lane === -13 && n.dir === dir)
  for (let k = 0; k < Number(process.argv[3] || 24); k++) {
    const step = Number(process.argv[4] || 0.05)
    let start = k * 1.7663
    const p = {
      mode: 'drive',
      now: start,
      v: k % 2 ? 18 : 24,
      cruise: { along: true, dir, index: -13 },
      z: bell.z - dir * 732,
    }
    const score = new Set()
    let worstHere = 0,
      time = 0
    for (let i = 0; i < 266 / step; i++) {
      const t = p.now
      const z = p.z
      p.x = -13 * X + shift(z) - dir * 2.12
      const s = hypot(1, (shift(z + 4) - shift(z - 4)) / 8)
      followRoad(p, false, step)
      p.z += (p.v * dir * step) / s
      p.now += step
      if (p.v < 0.3) {
        waited++
        time += step
      } else time = 0
      steps++
      worstHere = max(worstHere, time)
      for (let m of marks) {
        if (dir * (z - bell.z - m.stop) < 0 && dir * (p.z - bell.z - m.stop) >= 0) {
          const entry = t + (step * (m.stop + bell.z - z)) / (p.z - z)
          const signal = state(m.arm, entry)
          if (!signal) {
            red++
            record('red', dir, k, m.arm.junction.id, entry, p.v)
          } else if (signal === 1) amber++
          score.add(m)
        }
        if (m.rail !== null && dir * (z - bell.z - m.centre) < 0 && dir * (p.z - bell.z - m.centre) >= 0) {
          const diff = abs(
            phaseDistance(serviceClock(t + (step * (m.centre + bell.z - z)) / (p.z - z)), m.rail),
          )
          through++
          close = min(close, diff)
          if (diff < 1.91) record('tram', dir, k, m.arm.junction.id, t, p.v, diff)
        }
      }
      if (dir * (p.z - bell.z) > 710) break
    }
    if (score.size !== marks.length) {
      record('not through', dir, k, score.size, marks.length, p.z - bell.z, worstHere)
      failed++
    }
    moved += score.size
    worst = max(worst, worstHere)
    total++
  }
}
console.log({ total, steps, failed, moved, through, amber, red, close, worst, waited, failures })
assert.equal(failed, 0)
assert(close > 1.91)
assert.equal(red, 0)
