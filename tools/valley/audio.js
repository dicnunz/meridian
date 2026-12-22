// Exercise both the browser's real worklet and the non-secure fallback.
// An isolated route is served locally by Playwright, without a network.
import { oneFile } from '../isolated.js'
import { launchOptions } from '../chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const ignition = await build({
  entryPoints: ['src/motors/ignition.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const mix = await build({
  stdin: {
    contents: "import {onboard} from './src/motors/onboard.js';window.ignition=onboard",
    resolveDir: process.cwd(),
  },
  banner: { js: 'const IGNITION_SOURCE=' + JSON.stringify(ignition.outputFiles[0].text) + ';' },
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const report = []
async function evaluate(sr) {
  const ctx = new OfflineAudioContext(2, sr * 10, sr)
  const onset = performance.now()
  const mix = window.ignition(ctx, ctx.destination)
  const p = {
    model: 5,
    v: 0,
    yaw: 0,
    heading: 0,
    mode: 'drive',
    driveCam: 0,
    now: 0,
    dynamics: { rpm: 793, gear: 0, gas: 0, slipFront: 0, brake: 0 },
  }
  mix(p, 0, false)
  await mix.ready
  if (!mix.report().live) return mix.report()
  let stage = 0
  function frame() {
    const t = stage * 0.5
    p.now = t
    p.v = t < 1 ? 0 : t < 4 ? t * 8 : t < 6 ? 12 : 0
    p.dynamics.rpm = t < 1 ? 793 : t < 4 ? 4300 : t < 6 ? 1930 : 793
    p.dynamics.gas = t < 1 ? 0 : t < 4 ? 0.968 : t < 6 ? 0.47 : 0
    p.dynamics.gear = t < 1 ? 0 : t < 4 ? 2 : t < 6 ? 1 : 0
    p.dynamics.slipFront = t >= 3 && t < 4 ? 0.28 : 0
    p.driveCam = t >= 2 && t < 4 ? 3 : 0
    p.rainLevel = t >= 4 && t < 6 ? 1 : 0
    if (t === 5) p.rub = { at: t, energy: 24, force: 31, side: 0.95, forward: 0.49, slide: 18 }
    if (t >= 6) p.mode = 'walk'
    mix(p, t, t >= 4 && t < 6)
    stage++
  }
  frame()
  const suspended = []
  for (let i = 1; i <= 14; i++)
    suspended.push(
      ctx.suspend(i * 0.5).then(() => {
        frame()
        return ctx.resume()
      }),
    )
  const buffer = await ctx.startRendering()
  await Promise.all(suspended)
  const a = buffer.getChannelData(0),
    b = buffer.getChannelData(1)
  const levels = []
  let peak = 0,
    width = 0,
    s = 0
  for (let i = 0; i < a.length; i++) {
    s += a[i] * a[i] + b[i] * b[i]
    peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
    width += (a[i] - b[i]) ** 2
    if ((i + 1) % (sr / 2) === 0) {
      levels.push(+(10 * Math.log10(s / sr + 1e-13)).toFixed(2))
      s = 0
    }
  }
  return {
    ...mix.report(),
    sr,
    stage,
    peak,
    levels,
    width: width / (sr * 10),
    ms: performance.now() - onset,
  }
}
async function realtime() {
  const ctx = new AudioContext()
  await ctx.resume()
  const analyzer = ctx.createAnalyser()
  analyzer.fftSize = 2048
  analyzer.connect(ctx.destination)
  const samples = new Float32Array(2048)
  const mix = window.ignition(ctx, analyzer)
  const p = {
    model: 7,
    v: 0,
    yaw: 0,
    heading: 0,
    mode: 'drive',
    driveCam: 0,
    now: 0,
    dynamics: { rpm: 793, gear: 0, gas: 0.7, slipFront: 0, brake: 0 },
  }
  mix(p, 0, false)
  await mix.ready
  const stats = { frames: 0, min: 1, max: 0, after: 0 }
  const start = ctx.currentTime
  await new Promise((resolve) => {
    function tick() {
      const time = ctx.currentTime - start
      p.now = time
      p.v = time * 11
      p.dynamics.rpm = 812 + 1681 * time
      if (time > 1.4) p.driveCam = 3
      if (time > 1.55 && !p.rub) p.rub = { force: 18, energy: 19, at: time, side: -0.56, slide: 10 }
      if (time > 2.1) p.mode = 'walk'
      mix(p, time, false)
      analyzer.getFloatTimeDomainData(samples)
      const level = Math.sqrt(samples.reduce((s, x) => s + x * x, 0) / samples.length)
      if (time > 0.24 && time < 2) {
        stats.frames++
        stats.min = Math.min(stats.min, level)
        stats.max = Math.max(stats.max, level)
      }
      if (time > 4) stats.after = Math.max(stats.after, level)
      if (time < 4.4) requestAnimationFrame(tick)
      else resolve()
    }
    tick()
  })
  const data = { ...mix.report(), ...stats }
  await ctx.close()
  return data
}
const options = launchOptions()
options.args = options.args.filter((a) => a !== '--no-sandbox')
const browser = await chromium.launch(options)
try {
  for (const scheme of ['https', 'http', 'local']) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    if (scheme === 'local') {
      const test = 'qa/lab/audio-page.html'
      writeFileSync(test, '<!doctype html><html><body><button>Test</button></body></html>')
      const { root } = await oneFile(page, test)
      await page.goto(root)
    } else {
      await page.route('**/*', (r) =>
        r.fulfill({
          status: 200,
          contentType: 'text/html',
          body: '<!doctype html><html lang=en><title>Test</title><button>Test</button></html>',
        }),
      )
      await page.goto(scheme + '://sound.invalid/')
    }
    await page.addScriptTag({ content: mix.outputFiles[0].text })
    for (const rate of scheme === 'https' ? [44100, 48000, 96000] : [48000]) {
      const test = scheme !== 'https'
      if (test) await page.getByRole('button').click()
      const data = test ? await page.evaluate(realtime) : await page.evaluate(evaluate, rate)
      console.log(scheme, rate, JSON.stringify(data))
      report.push(data)
      assert(!errors.length, JSON.stringify(errors))
      if (test) {
        if (scheme === 'http') assert(!data.supported)
        assert(
          data.live &&
            !data.active &&
            data.max > 0.04 &&
            data.min > 0.003 &&
            data.frames > 25 &&
            data.after < 0.000012,
        )
        if (data.buffered) assert(data.buffered.started > 60 && !data.buffered.playing)
        continue
      }
      assert(data.live && !data.error && !data.active && data.stage === 15)
      assert(data.peak > 0.16 && data.peak < 0.58 && data.width > 0.00001)
      assert(data.levels[1] < -28 && data.levels[1] > -45)
      assert(data.levels[3] > data.levels[1] + 6 && Math.max(data.levels[10], data.levels[11]) > -32)
      assert(data.levels.slice(-5).every((x) => x < -110))
    }
    await page.close()
  }
} finally {
  writeFileSync('qa/lab/audio.json', JSON.stringify(report, null, 2))
  await browser.close()
}
