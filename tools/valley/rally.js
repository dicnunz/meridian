// Instrument the exact same drivetrain processor on a repeatable
// launch, two hard turns, a wet verge, reverse and glancing impacts.
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
import { Driveline } from '../../src/motors/voices.js'
import { dynamics, impulse } from '../../src/motors/dynamics.js'
import { ride } from '../../src/motors/ride.js'
import { sensors } from '../../src/motors/onboard.js'
import { fleet } from '../../src/motors/tuning.js'
const { abs, log10, round, max, min } = Math
const sr = +process.argv[2] || 48000
const dir = process.argv[3] || 'qa/works/tmp/rally'
mkdirSync(dir, { recursive: true })
const output = []
const duration = 23
const seconds = duration * 8
const at = performance.now()
for (let model = 0; model < 8; model++) {
  const p = { model, mode: 'drive', driveCam: 0, heading: 0, yaw: 0, v: 0, trip: 0, y: 4 }
  const input = sensors()
  const car = new Driveline(sr)
  const raw = new Float32Array(sr * 2 * duration)
  const l = new Float32Array(128)
  const r = new Float32Array(128)
  const log = []
  let step = 0,
    cut = 0,
    shifts = 0,
    flips = 0,
    clashes = 0,
    closing = 0,
    shake = 0
  let k = 0,
    peak = 0,
    steep = 0,
    offset = 0,
    sl = 0,
    sr2 = 0,
    pl = 0
  let previous = 0
  for (let j = 0; j < duration * sr; j += 128) {
    if (j >= (step * sr) / 60) {
      let t = step / 60
      p.now = t
      p.driveCam = t >= 6 && t < 10 ? 3 : 0
      const right = t > 6.6 && t < 7.2 ? 0.94 : t >= 7.2 && t < 7.6 ? -1 : 0
      const brake = t >= 8.27 && t < 12.74
      const gas = t > 0.87 && t < 7.56 ? 1 : t > 12.9 && t < 14.42 ? -1 : t > 15 && t < 16.5 ? 1 : 0
      p.rainLevel = t > 10.5 && t < 15 ? 1 : 0
      // Give the rear quarter a sharp, lateral strike to force a skid
      // beyond the grip limit, even in the most stable platforms.
      if (step === 441) impulse(p, -14 * fleet[model].mass, 0, 1079)
      let w = dynamics(p, 1 / 60, gas, right, brake, true, 0, t > 7.7 && t < 9.4 ? 0.891 : 0)
      ride(p, w, 1 / 60, fleet[model].softness)
      if (step === 16.5 * 60 || step === 17.5 * 60 || step === 19 * 60) {
        const energy = step === 16.5 * 60 ? 3 : step === 17.5 * 60 ? 9 : 24
        p.rub = { energy, slide: 18, side: step === 16.5 * 60 ? 0.88 : -1.19, at: t }
        p.v = 0
      }
      if (t >= 20.5) p.mode = 'walk'
      const u = input(p, t, p.rainLevel > 0)
      if (u) {
        if (u.gearChange) shifts++
        if (u.close) closing++
        if (u.contact) clashes++
        if (u.reverseWiper) flips++
        cut = max(cut, u.cut)
        shake = max(shake, u.stress)
        car.update(u)
      }
      step++
    }
    l.fill(0)
    r.fill(0)
    car.process(l, r)
    for (let i = 0; i < 128 && j + i < duration * sr; i++) {
      raw[k++] = l[i]
      raw[k++] = r[i]
      peak = max(peak, abs(l[i]), abs(r[i]))
      pl = max(pl, abs(l[i]), abs(r[i]))
      sl += l[i] * l[i]
      sr2 += r[i] * r[i]
      offset += l[i] + r[i]
      steep = max(steep, abs(l[i] - previous))
      previous = l[i]
      if ((j + i + 1) % sr === 0) {
        log.push(
          [
            10 * log10(((sl + sr2) * 0.5) / sr + 1e-15),
            20 * log10(pl + 1e-12),
            10 * log10((sl + 1e-14) / (sr2 + 1e-14)),
            p.v,
            p.dynamics.rpm,
          ].map((v) => +v.toFixed(2)),
        )
        sl = sr2 = pl = 0
      }
    }
  }
  const dc = offset / k
  assert(!car.running && k === raw.length && abs(dc) < 0.0007 && peak < 0.59)
  assert(
    cut > 0.9 && clashes === 3 && shifts >= 4 && flips >= 8 && closing === 2 && shake > 0.65,
    JSON.stringify({ cut, clashes, shifts, flips, closing, shake }),
  )
  assert(log.at(-1)[0] < -112)
  console.log(
    model,
    log.map((x) => round(x[0])).join(' '),
    peak.toFixed(3),
    dc.toFixed(5),
    steep.toFixed(2),
  )
  writeFileSync(dir + '/' + model + '.f32', Buffer.from(raw.buffer))
  output.push({ model, sr, peak, steep, dc, shifts, flips, clashes, closing, cut, shake, log })
}
console.log('Rendered', seconds, 's,', round(performance.now() - at), 'ms,', sr)
writeFileSync(dir + '/rally.json', JSON.stringify(output, null, 2))
