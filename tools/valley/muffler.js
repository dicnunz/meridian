// Timed sample-accurate checks and renders of the crank model used
// in the audio worklet. Every signal is examined before master gain.
import { PowerUnit, engineSizes } from '../../src/motors/combustion.js'
import { fleet } from '../../src/motors/tuning.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const sr = +process.argv[2] || 48000
const out = process.argv[3] || 'qa/works/tmp/dyno'
mkdirSync(out, { recursive: true })
const units = []
const allStart = performance.now()
for (let car = 0; car < 8; car++) {
  const a = new PowerUnit(sr, car)
  const b = fleet[car]
  const stages = [
    [b.idle, 0, 0, false, true],
    [1900, 0.27, 11, false, true],
    [3080, 0.54, 24, false, true],
    [b.limit * 0.95, 1, 48, false, true],
    [b.limit * 0.76, 0.887, 46, false, false],
    [2451, 0, 21, false, false],
    [2631, 0.562, -8, true, true],
    [b.idle, 0, 0, false, true],
  ]
  const n = stages.length * sr
  const l = new Float32Array(n),
    r = new Float32Array(n)
  const levels = [],
    peaks = [],
    dc = [],
    fire = [],
    image = []
  for (let [k, [rpm, gas, speed, reverse, cabin]] of stages.entries()) {
    const inputs = { enabled: true, rpm, gas, cut: 0, speed, reverse, cabin }
    let first = k * sr
    for (let i = first; i < first + sr; i += 128) a.render(l, r, i, Math.min(i + 128, first + sr), inputs)
    let tot = 0,
      peak = 0,
      p = 0,
      c = 0,
      m = 0
    let begin = first + Math.floor(sr * 0.4)
    for (let i = begin; i < first + sr; i++) {
      tot += l[i] * l[i]
      m += l[i]
      peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
      c += (l[i] - r[i]) ** 2
      p++
    }
    assert(Number.isFinite(tot) && peak < 0.49 && tot > 1e-10)
    levels.push(+(10 * Math.log10(tot / p)).toFixed(2))
    peaks.push(+(20 * Math.log10(peak)).toFixed(1))
    dc.push(+(m / p).toFixed(5))
    image.push(+(10 * Math.log10(c / tot)).toFixed(2))
    fire.push(a.count)
  }
  units.push({ id: car, size: engineSizes[car], levels, peaks, dc, fire, image })
  console.log(
    car,
    levels.join(' '),
    'peak',
    Math.max(...peaks).toFixed(1),
    'offset',
    Math.max(...dc.map(Math.abs)),
  )
  writeFileSync(out + '/unit' + car + '.f32', Buffer.from(l.buffer))
  const target = stages.reduce((s, [rpm]) => s + (engineSizes[car] * rpm) / 120, 0)
  assert(Math.abs(a.count / target - 1) < 0.018)
}
console.log('Time (ms)', Math.round(performance.now() - allStart), 'for', 8 * 8, 's, rate', sr)
writeFileSync(out + '/units.json', JSON.stringify(units, null, 2))
