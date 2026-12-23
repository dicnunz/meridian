// Verify phase and stereo power on a launch from the waterworks.
// Run with SURVEY=... when reusing a cached surveyImage().rgba.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { surveyImage } from '../encode.js'
import { launch, sail } from '../../src/sailing.js'
import { sensors } from '../../src/motors/onboard.js'
import { Driveline } from '../../src/motors/voices.js'
import { marineID } from '../../src/valley/audio/propeller.js'
import { engineSizes } from '../../src/motors/combustion.js'
const { abs, PI, max, min, log10, sin, sqrt } = Math
const hz = 120,
  dt = 1 / hz
const total = 22
setHeightMap(process.env.SURVEY ? fs.readFileSync(process.env.SURVEY) : surveyImage().rgba)
const p = { x: -128, y: 2, z: -25981, yaw: 0, now: 31, mode: 'walk', storm: 0.46, roll: 0, pitch: 0, v: 0 }
const watch = sensors()
launch(p, true)
assert.equal(p.mode, 'boat')
const states = []
for (let i = 0; i < hz * total; i++) {
  const t = i * dt
  p.now = t + 31
  if (t < 20) {
    const f = t < 2 ? 0 : t < 13 ? 1 : t < 16 ? 0 : -1
    const s = t >= 7 && t < 11 ? 0.41 * sin(t * 1.643) : 0
    sail(p, dt, f, s, t >= 6, t >= 14 && t < 16)
    p.boat.view = t >= 8 && t < 10
    p.yaw = p.heading + (t >= 4 && t < 6 ? (sin((t - 4) * PI) * PI) / 2 : 0)
  } else p.mode = 'walk'
  const u = watch(p, p.now, true)
  if (u) assert(!u.close && u.marine && u.id === marineID && u.enabled === t < 20)
  states.push(u)
}
console.log(
  'Wake',
  states
    .filter((_, i) => i % hz === 0 && i < 20 * hz)
    .map((u) => u.speed.toFixed(1))
    .join(' '),
)
assert(states[12 * hz].speed > 23 && states[19 * hz].speed > 2 && states[19 * hz].stern)
assert.equal(states[20 * hz].enabled, false)
assert.equal(states[total * hz - 1], null)
assert.equal(engineSizes[marineID], 6)
const bow = states.slice(7 * hz, 13 * hz).map((u) => u.spray)
console.log('Water release', min(...bow), max(...bow))
assert(max(...bow) > 0.36 && min(...bow) < 0.19)
const out = 'qa/works/tmp/propeller'
const report = []
for (const sr of [32000, 44100, 48000, 96000]) {
  const c = new Driveline(sr)
  const raw = new Float32Array(total * sr * 2)
  const stats = Array.from({ length: total }, () => ({
    sum: 0,
    peak: 0,
    maxStep: 0,
    left: 0,
    right: 0,
    diff: 0,
  }))
  const before = performance.now()
  let loaded = -1,
    top = 0,
    stern = 0
  for (let i = 0; i < total * sr; i += 128) {
    const mark = Math.floor((i * hz) / sr)
    const u = states[mark]
    if (mark !== loaded && u) c.update({ ...u })
    loaded = mark
    const l = new Float32Array(128),
      r = new Float32Array(128)
    c.process(l, r)
    if (i >= sr * 10 && i <= sr * 12) top = max(top, c.screw.rpm)
    if (i >= sr * 17 && i <= sr * 19) stern = min(stern, c.screw.rpm)
    for (let j = 0; j < 128 && i + j < total * sr; j++) {
      const k = 2 * (i + j)
      raw[k] = l[j]
      raw[k + 1] = r[j]
      const a = stats[Math.floor((i + j) / sr)]
      a.peak = max(a.peak, abs(l[j]), abs(r[j]))
      a.sum += l[j] * l[j] + r[j] * r[j]
      a.left += l[j] * l[j]
      a.right += r[j] * r[j]
      a.diff += (l[j] - r[j]) ** 2
      if (k) a.maxStep = max(a.maxStep, abs(raw[k - 2] - l[j]), abs(raw[k - 1] - r[j]))
    }
  }
  const ms = performance.now() - before
  const db = stats.map((a) => Math.round(10 * log10(a.sum / (sr * 2) + 1e-14) * 10) / 10)
  const peak = max(...stats.map((a) => a.peak)),
    step = max(...stats.map((a) => a.maxStep))
  const bias = stats.map((a) => a.left / (a.right + 1e-11))
  console.log(
    sr,
    'samples/s',
    db.join(' '),
    'peak',
    peak,
    'step',
    step,
    'top',
    top,
    'stern',
    stern,
    'L/R',
    bias[4],
    bias[5],
    'cost ms',
    ms.toFixed(),
  )
  report.push({ sr, db, peak, step, ms, top, stern, bias, stats })
  if (sr === 48000 && process.argv.includes('--listen')) {
    fs.mkdirSync(out, { recursive: true })
    fs.writeFileSync(out + '/launch.f32', new Uint8Array(raw.buffer))
  }
  assert(db[1] < -26 && db[1] > -60 && db[12] > db[1] + 5 && db[12] < -13)
  assert(peak < 0.49 && step < 0.253 && bias[4] < 0.88 && bias[5] > 1.16)
  assert(!c.running && stats[21].peak === 0 && top > 5100 && stern < -1900)
  // A full path must be reversible without reinitializing audio.
  const read = sensors()
  for (const mode of ['drive', 'boat', 'drive', 'boat', 'walk']) {
    p.mode = mode
    p.model = 1
    p.driveCam = 0
    p.v = 0
    p.dynamics = { gear: 0, rpm: 819 }
    const u = read(p, p.now, false)
    assert(u && u.id === (mode === 'drive' ? 1 : marineID) && u.enabled === (mode !== 'walk'))
    c.update(u)
    const l = new Float32Array(4096),
      r = new Float32Array(4096)
    c.process(l, r)
    assert(l.every(isFinite) && r.every(isFinite))
  }
}
for (let j = 0; j < 20; j++) {
  const d = report.map((r) => r.db[j])
  assert(max(...d) - min(...d) < 3.9)
}
fs.writeFileSync('qa/lab/propeller.json', JSON.stringify(report))
