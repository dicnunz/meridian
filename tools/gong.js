import { strict as assert } from 'node:assert'
import { setHeightMap } from '../src/land.js'
import { readFileSync } from 'node:fs'
import { circuit, schedule, fleet, tramAt, headway } from '../src/borough/line.js'
import { ringSheet, crossed, wiperStrike } from '../src/borough/lakeside/strikes.js'
import { carriageVoices } from '../src/borough/lakeside/resonance.js'
import { carPose, worldFromCar } from '../src/borough/lakeside/carriage.js'
import { direction, inEarshot } from '../src/borough/lakeside/soundscape.js'
setHeightMap(readFileSync(process.argv[2]))
const sheet = ringSheet()
const m = new Map()
const n = (kind) => sheet.filter((x) => x.kind === kind)
const joins = n('join')
assert.equal(joins.length, 179 * 4)
assert.equal(n('gong').length, 9)
assert.equal(n('whistle').length, 1)
assert.equal(n('bar').length, 32)
const air = carriageVoices({
  createBuffer(c, count, hz) {
    const u = new Float32Array(count)
    assert.equal(c, 1)
    return { length: count, getChannelData: () => u }
  },
})
let rise = 0,
  falling = 0,
  bytes = 0
const t0 = performance.now()
for (let kind of new Set(['call', 'wipe', ...sheet.map((x) => x.kind)])) {
  const v = air.voice(kind).getChannelData(0)
  bytes += v.byteLength
  const power = (k, n) => Math.sqrt(v.subarray(k, k + n).reduce((p, x) => p + x * x, 0) / n)
  const avg = power(0, v.length)
  assert.ok(v.every(Number.isFinite))
  assert.ok(avg > 0.012 && avg < 0.47)
  assert.ok(Math.abs(v[0]) < 0.001 && Math.abs(v.at(-1)) < 0.001)
  rise += power(0, 511)
  falling += power(v.length - 511, 511)
  m.set(kind, avg.toFixed(4))
}
assert.ok(rise > falling * 2.5)
console.log({ ms: performance.now() - t0, bytes, voices: m })
for (let id = 0; id < fleet; id++) {
  let missed = 0,
    left = 0,
    right = 0,
    joints = 0,
    passes = 0,
    wipes = 0
  for (let fps of [19, 60, 144]) {
    const N = Math.ceil(schedule.period * fps)
    let previous = 0,
      last = 0
    for (let i = 1; i <= N; i++) {
      const t = (i * schedule.period) / N
      const time = t + headway * id
      const e = tramAt(time, id)
      if (wiperStrike(e, t - previous)) wipes++
      crossed(t, t - previous, (note, delay) => {
        if (note !== sheet[last]) missed++
        if (note.kind === 'join') joints++
        last++
        assert(delay >= -1e-7 && delay < 1 / fps + 1e-7)
      })
      previous = t
      if (i % 29 === 1) {
        const f = carPose(e)
        const ear = worldFromCar(f, 0, 2.511, 0)
        assert(inEarshot(ear))
        const a = direction(worldFromCar(f, 1, 2.511, 0), ear, f.heading)
        const b = direction(worldFromCar(f, -1, 2.511, 0), ear, f.heading)
        if (a.side < -0.79) left++
        if (b.side > 0.79) right++
        passes++
      }
    }
    assert.equal(last, sheet.length)
  }
  console.log({ id, missed, left, right, joints, passes, wipes })
  assert.equal(joints, 179 * 4 * 3)
  assert.equal(missed, 0)
  assert.equal(passes, left)
  assert.equal(right, passes)
  assert(Math.abs(wipes - (322 + 6 * id) * 6) <= 3)
}
let repeats = 0
for (let dt of [0, -1, 3, 6, schedule.period]) crossed(3, dt, () => repeats++)
assert.equal(repeats, 0)
console.log({ circuit, strikes: sheet.length, all: sheet.length * 3 * fleet })
