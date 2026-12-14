// Isolate the water feature in a deterministic stereo room response.
// All times are scheduled against a native Web Audio offline clock.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const out = process.argv[2] || 'qa/soundfield'
mkdirSync(out, { recursive: true })
const mod = await build({
  stdin: {
    contents:
      "import {exchangeAcoustics} from './src/bell/acoustics.js';import {turnWheel} from './src/bell/pressure.js';import {bell} from './src/bell/survey.js';import {bank} from './src/bell/song/instruments.js';window.listen={exchangeAcoustics,turnWheel,bell,bank}",
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  minify: true,
  platform: 'browser',
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  await page.evaluate(
    (data) => (window.harpData = data),
    readFileSync('assets/harp.mp3').toString('base64'),
  )
  await page.addScriptTag({ content: mod.outputFiles[0].text })
  const meters = await page.evaluate(async () => {
    const { exchangeAcoustics, turnWheel, bell } = window.listen
    const rate = 44100,
      ctx = new OfflineAudioContext(2, 16 * rate, rate)
    const feet = ctx.createGain(),
      master = ctx.createGain()
    master.gain.value = 0.56
    feet.connect(master)
    master.connect(ctx.destination)
    const buffer = ctx.createBuffer(2, 4 * rate, rate)
    let v = 7734
    const r = () => {
      v = (Math.imul(v, 1664525) + 1013904223) | 0
      return (v >>> 0) / 4294967296
    }
    for (let k = 0; k < 2; k++) {
      const a = buffer.getChannelData(k)
      for (let j = 0; j < a.length; j++) a[j] = 2 * r() - 1
    }
    function noise(freq, q, type, dest = master) {
      const n = ctx.createBufferSource(),
        b = ctx.createBiquadFilter(),
        g = ctx.createGain()
      b.frequency.value = freq
      b.type = type
      b.Q.value = q
      n.buffer = buffer
      n.loop = true
      g.gain.value = 0
      n.connect(b).connect(g).connect(dest)
      n.start(0, r() * 3)
      return { n, b, g }
    }
    function oscillator(freq, level, type = 'sine', dest = master) {
      const o = ctx.createOscillator(),
        g = ctx.createGain()
      o.type = type
      o.frequency.value = freq
      g.gain.value = level
      o.connect(g).connect(dest)
      o.start()
      return { o, g }
    }
    const keys = await window.listen.bank(ctx)
    if (!keys || Math.abs(keys.duration - 76) > 0.12) throw Error('missing piano samples')
    const area = exchangeAcoustics(ctx, master, feet, noise, oscillator)
    const snack = { kind: 6, since: 2.22, biteAt: 3.141 }
    for (let i = 0; i < 16 * 30; i++) {
      const t = i / 30
      const p = {
        now: t,
        x: bell.x + 4.031,
        y: bell.top + 1.72,
        z: bell.z - 0.47 - (i > 348 ? 122 : 0),
        yaw: t < 3 ? 0 : t < 6 ? Math.PI : Math.PI * 0.5,
      }
      if (t >= snack.since && t < 5.1) p.tasting = snack
      if (i === 180) turnWheel(t)
      area(p, t, 0, 1)
    }
    let buf = await ctx.startRendering()
    function meter(start, end) {
      return [0, 1].map((c) => {
        const data = buf.getChannelData(c)
        let sum = 0,
          peak = 0
        for (let j = start * rate; j < end * rate; j++) {
          const value = data[j]
          peak = Math.max(peak, Math.abs(value))
          sum += value * value
        }
        return { rms: Math.sqrt(sum / (end - start) / rate), peak }
      })
    }
    return {
      right: meter(1, 3),
      left: meter(4, 6),
      open: meter(6, 10),
      away: meter(14, 16),
      all: meter(0, 16),
    }
  })
  console.log(meters)
  writeFileSync(out + '/levels.json', JSON.stringify(meters, null, 2))
  assert(meters.right[1].rms > meters.right[0].rms * 1.47)
  assert(meters.left[0].rms > meters.left[1].rms * 1.47)
  for (const k of [0, 1]) {
    assert(meters.all[k].peak < 0.851)
    assert(meters.open[k].rms > 0.008)
    assert(meters.away[k].rms < meters.open[k].rms * 0.025)
  }
} finally {
  await browser.close()
}
