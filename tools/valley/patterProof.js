import { Patter } from '../../src/valley/patter.js'
import { rainEar, overhang } from '../../src/valley/eaves.js'
import { shoreline as origin } from '../../src/works/bounds.js'
import assert from 'node:assert/strict'

const cabin = { mode: 'drive', driveCam: 0, heading: 0 }
const p = { mode: 'walk', rainLevel: 1, roadWater: 0.924, x: 0, y: 12, z: -25816, yaw: 0, v: 0 }
function stateAt(x, y, z) {
  return { x: origin.x + x, y: origin.y + y, z: origin.z + z }
}
const tests = {
  lane: { street: true },
  road: {},
  roof: cabin,
  fast: { ...cabin, v: 27.28 },
  side: { ...cabin, yaw: -Math.PI * 0.5, v: 26 },
  annex: { ...stateAt(-16.7, 1.74, 21.75) },
  gallery: { ...stateAt(-9.6, 5.97, 12.6) },
  centre: { ...stateAt(1.6, 1.74, 4) },
  byWindow: { ...stateAt(10, 1.75, 0) },
  outside: { ...stateAt(13.5, 1.75, 0) },
  door: { ...stateAt(4.81, 1.74, 24.84) },
  quay: { ...stateAt(4.73, 1.74, -28.8) },
  cascade: { ...stateAt(8.1, 0.499, -26.687) },
  opposite: { ...stateAt(8.1, 0.499, -26.687), yaw: Math.PI },
  drips: { ...stateAt(7.89, 1.74, -30.92), rainLevel: 0 },
  drizzle: { rainLevel: 0.047, roadWater: 0.121 },
  home: { sheltered: true, roof: [3.71, 12, -25816, 4, 4, 6] },
  dry: { rainLevel: 0, roadWater: 0 },
  powder: { snow: true },
  below: { dive: true },
}
function render(k, sr, block, seconds = 8) {
  const s = new Patter(sr),
    samples = sr * seconds
  const q = rainEar({ ...p, ...tests[k] })
  const out = new Float32Array(samples * 2)
  s.update(q)
  let peak = 0,
    cross = 0,
    l2 = 0,
    r2 = 0,
    hp = 0,
    mid = 0,
    lp = 0,
    last = 0,
    pressure = 0
  const t = performance.now()
  for (let base = 0; base < samples; base += block) {
    const l = out.subarray(base, Math.min(base + block, samples)),
      r = out.subarray(samples + base, samples + base + block)
    s.process(l, r)
  }
  const elapsed = performance.now() - t
  for (let j = 0; j < samples; j++) {
    const a = out[j],
      b = out[j + samples]
    peak = Math.max(peak, Math.abs(a), Math.abs(b))
    cross += a * b
    l2 += a * a
    r2 += b * b
    pressure += a
    hp += (a - last) ** 2
    last = a
    mid += (a - lp) ** 2
    lp += 0.103 * (a - lp)
  }
  s.update(null)
  const tailL = new Float32Array(sr * 2),
    tailR = new Float32Array(sr * 2)
  s.process(tailL, tailR)
  if (k === 'dry' || k === 'below' || k === 'powder') {
    assert(!q.live && peak === 0)
  } else assert(q.live && peak > 0 && Number.isFinite(l2))
  assert(!s.running)
  assert(tailL.subarray(1.55 * sr).every((x) => x === 0))
  assert(tailR.subarray(1.55 * sr).every((x) => x === 0))
  const stats = {
    k,
    sr,
    events: s.stream.reduce((a, b) => a + b.count, 0),
    strainer: s.stream.slice(7).reduce((a, b) => a + b.count, 0),
    peak: +peak.toFixed(4),
    rms: +Math.sqrt(((l2 + r2) * 0.5) / samples).toFixed(5),
    db: +(10 * Math.log10(((l2 + r2) * 0.5) / samples)).toFixed(2),
    pan: +(10 * Math.log10(r2 / l2)).toFixed(2),
    cross: +(cross / Math.sqrt(l2 * r2)).toFixed(2),
    bright: +Math.sqrt(hp / l2).toFixed(3),
    dc: Math.round((1e6 * pressure) / samples),
    millis: +(elapsed / seconds).toFixed(2),
  }
  return { stats, out, q }
}
const entries = Object.keys(tests)
const stats = entries.map((k) => render(k, 48000, 128, 16).stats)
console.table(stats)
for (const rate of [8000, 12000, 22050, 32000, 44100, 48000, 88200, 96000, 192000]) {
  for (const k of ['lane', 'fast', 'outside', 'quay', 'road', 'cascade']) {
    const a = render(k, rate, 128, 3),
      b = render(k, rate, 417, 3)
    assert.deepEqual(a.out, b.out)
    assert(a.stats.peak < 0.427)
  }
}

const summary = Object.fromEntries(stats.map((q) => [q.k, q]))
assert(summary.lane.bright > summary.roof.bright * 2.1)
assert(summary.side.pan > 2.4)
assert(summary.fast.events > 1.52 * summary.roof.events)
assert(summary.byWindow.db > summary.centre.db + 5)
assert(summary.door.db > summary.centre.db + 8)
assert(summary.drizzle.db < summary.lane.db - 10)
const tailEvents = summary.drips.events - summary.drips.strainer
assert(tailEvents >= 41 && tailEvents < 200)
assert(summary.drips.strainer > 34 && summary.drips.strainer < 566)
assert(summary.cascade.strainer > 2330 && summary.cascade.pan > 1)
assert(summary.opposite.pan < -1 && summary.cascade.strainer === summary.opposite.strainer)
assert(!summary.centre.strainer && !summary.roof.strainer && !summary.lane.strainer)
assert(stats.every((x) => x.peak < 0.37 && Math.abs(x.dc) < 15 && x.millis < 177))
let roofPairs = 0,
  localPairs = 0
for (let i = 0; i < 4096; i++) {
  const a = i * 2.39996323,
    b = i * 0.391638
  const c = Math.cos(a),
    s = Math.sin(a),
    v = Math.cos(b),
    w = Math.sin(b)
  const roof = [0, 0, 0, 2.63, 5.74, 2.986, c, s]
  const ear = { x: c * 2.613 + 0.142 * s, z: -s * 2.613 + 0.142 * c }
  const x = overhang(roof, ear, v, w),
    y = overhang(roof, ear, -v, -w)
  assert(x.near > 0.991 && x.pan === -y.pan)
  assert(Math.abs(x.pan - (Math.cos(a + b) * 0.017) / Math.hypot(0.18, 1, 0.017)) < 1e-12)
  roofPairs++
}
for (let i = 0; i < 4096; i++) {
  const x = 0.003 + i * 0.748564
  const y = 0.29 + i * 3.741321
  const state = {
    ...p,
    ...stateAt(Math.sin(x * 0.319) * 24, 1.72 + 4.37 * (i % 3 === 0), Math.cos(y * 0.716) * 38.831),
    yaw: x,
  }
  const a = rainEar(state, state, 37.41),
    b = rainEar({ ...state, yaw: x + Math.PI }, state, 37.41)
  assert(a.sites.every(Number.isFinite) && b.sites.every(Number.isFinite))
  assert(a.live && b.live && a.air >= 0 && b.air >= 0)
  for (let j = 0; j < a.sites.length; j++) {
    const u = a.sites[j],
      v = b.sites[j]
    assert(Math.abs(u - (j % 4 === 2 ? -v : v)) < 0.00001)
    localPairs++
  }
}
console.log({ roofPairs, localPairs })
// A moving observer can leave the thunderstorm, cross the seam and turn
// around in the seconds between the visible discharge and the report.
import { pressureWaves } from '../../src/thunder.js'
import { relativeToEye } from '../../src/tempest.js'
import { C, wrap } from '../../src/land.js'
let arrivals = 0,
  tolerance = 0
for (const hz of [18, 29.97, 48, 60, 144]) {
  for (let k = 0; k < 191; k++) {
    const check = pressureWaves()
    const source = {
      x: wrap(C * 0.5 + 2113 * Math.sin(k * 0.1713)),
      y: 0,
      z: 1726 * Math.cos(k * 0.137),
      dx: 0,
      dz: 0,
    }
    const start = arrivals
    const v = 44 * Math.sin(k) * Math.cos(k * 0.071)
    const now = { z: 187, y: 74 }
    for (let i = 0; i <= hz * 13; i++) {
      const t = i / hz
      now.x = wrap(C * 0.5 - 77 + t * v)
      now.yaw = Math.sin(t * 0.73 - k) * 2.711
      now.now = t
      const [x, y, z] = relativeToEye(source, now, 179)
      const d = Math.hypot(x, y, z)
      const pan = Math.sin(Math.atan2(x, -z) - now.yaw)
      now.thunder = t < 0.1 ? { source, distance: d, delay: d / 343, age: t, pan } : null
      check(now, true, (w) => {
        assert.equal(w.source, source)
        assert(Math.abs(w.pan - pan) < 1e-8)
        assert(Math.abs(w.distance - d) < 1e-6)
        const e = w.age - w.delay
        assert(e >= 0 && e <= 1.14 / hz)
        tolerance = Math.max(tolerance, e)
        arrivals++
      })
    }
    assert.equal(arrivals - start, 1)
  }
}
console.log({ arrivals, tolerance })
