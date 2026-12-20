// Exercise the actual Web Audio graph offline. Listener heading follows
// the fetch camera during chase shots and the player on a walk.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { build } from 'esbuild'
import { piece, rate } from '../../src/hounds/foley.js'
import assert from 'node:assert/strict'
const library = [
  'bark',
  'jingle',
  'step',
  'bounce',
  'toss',
  'flit',
  'rub',
  'crunch',
  'catch',
  'tap',
  'pant',
  'praise',
  'snap',
]
const signals = []
for (let id = 0; id < 3; id++) {
  for (let effect of library) {
    const v = piece(effect, id)
    const power = Math.sqrt(v.reduce((s, x) => s + x * x, 0) / v.length)
    assert.ok(v.every(Number.isFinite) && v.length > rate * 0.021 && v.length < rate)
    assert.ok(power > 0.007 && power < 0.55)
    assert.ok(Math.abs(v[0]) < 0.001 && Math.abs(v.at(-1)) < 0.002)
    assert.deepEqual(v, piece(effect, id))
    signals.push([effect, id, v.length, power])
  }
}
const bundle = await build({
  entryPoints: ['src/hounds/foley.js'],
  bundle: true,
  write: false,
  globalName: 'AudioLab',
  format: 'iife',
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const report = await page.evaluate(async (library) => {
    const sr = 48000
    const render = new OfflineAudioContext(2, sr * 17, sr)
    let voices = 0,
      offset = 0,
      unused = 0,
      assigned = 0,
      finished = 0
    const proxy = {
      createBuffer(...args) {
        assigned++
        return render.createBuffer(...args)
      },
      createBufferSource() {
        voices++
        const node = render.createBufferSource()
        node.addEventListener('ended', () => finished++)
        const start = node.start.bind(node)
        node.start = () => start(offset)
        return node
      },
      createGain: () => render.createGain(),
      createStereoPanner: () => render.createStereoPanner(),
    }
    const player = AudioLab.playfield(proxy, render.destination)
    const ear = { x: 55, y: 1.24, z: 75 }
    const bark = (delta, listener = 0, what = 'bark', id = 0) => {
      const events = [{ id, what, x: ear.x + delta, y: ear.y, z: ear.z, t: 1, strength: 1 }]
      player({ yaw: 0, pastime: { fetch: { events, listener } } }, offset, ear)
      unused += events.length
    }
    for (let [time, x, angle] of [
      [0, 2],
      [0.6, -2],
      [1.2, 2, Math.PI],
      [1.8, 2, Math.PI / 2],
      [2.4, 16],
      [3, 19],
    ]) {
      offset = time
      bark(x, angle)
    }
    for (let i = 0; i < library.length; i++) {
      offset = 3.6 + i * 0.89
      bark(1, 0.48, library[i], i % 3)
    }
    const steps = {
      x: ear.x + 1,
      y: 0.057,
      z: ear.z - 1,
      shape: 1,
      phase: 0.692,
      speed: 0.71,
      gape: 0.1,
      lower: 0,
    }
    for (let k = 0; k < 12; k++) {
      offset = 15.3 + k * 0.113
      steps.phase += 0.178
      player({ yaw: 0, canine: steps }, offset, ear)
    }
    const mix = await render.startRendering()
    const channels = [mix.getChannelData(0), mix.getChannelData(1)]
    function level(start, span = 0.57) {
      return channels.map((a) => {
        const from = Math.floor(sr * start)
        let s = 0
        for (let i = from; i < from + span * sr; i++) s += a[i] * a[i]
        return Math.sqrt(s / (span * sr))
      })
    }
    const peaks = channels.map((a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0))
    const tests = Array.from({ length: 6 }, (_, i) => level(i * 0.6))
    const replays = library.map((_, i) => level(3.6 + i * 0.89, 0.867))
    const foot = level(15.3, 1.6)
    return { voices, unused, assigned, finished, peaks, tests, replays, foot }
  }, library)
  const { voices, unused, assigned, tests: t, peaks, foot, replays } = report
  assert.equal(unused, 0)
  assert.ok(voices > assigned && assigned === library.length + 1)
  assert.ok(peaks.every((p) => p > 0.055 && p < 0.912))
  assert.ok(t[0][1] > 2 * t[0][0] && t[1][0] > 2 * t[1][1])
  assert.ok(t[2][0] > 2 * t[2][1] && Math.abs(t[3][1] - t[3][0]) < 0.00001)
  assert.ok(t[4][1] > 0 && t[4][1] < t[0][1] * 0.2)
  assert.deepEqual(t[5], [0, 0])
  assert.ok(replays.every((a) => a[0] > 0.0001 && a[1] > 0.0001))
  assert.ok(foot[1] > foot[0] && foot[0] > 0.0001)
  console.log(JSON.stringify({ signals: signals.length, ...report }, null, 2))
} finally {
  await browser.close()
}
