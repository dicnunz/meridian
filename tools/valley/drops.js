// Render on the browser audio thread at three rates, then exercise two
// realtime hosts including the buffer scheduler without a secure context.
import { oneFile } from '../isolated.js'
import { launchOptions } from '../chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
const options = { bundle: true, write: false, minify: true, target: 'es2020' }
const worklet = await build({ ...options, entryPoints: ['src/valley/squall.js'] })
const unit = await build({
  ...options,
  stdin: {
    contents: `import {rainEar,patter} from './src/valley/eaves.js';Object.assign(window,{rainEar,patter})`,
    resolveDir: process.cwd(),
  },
  banner: { js: 'const SQUALL_SOURCE=' + JSON.stringify(worklet.outputFiles[0].text) + ';' },
})
async function render(sr) {
  const ctx = new OfflineAudioContext(2, sr * 14, sr)
  const fx = window.patter(ctx, ctx.destination)
  const p = { mode: 'walk', x: 0, y: 1.75, z: 0, yaw: 0, street: true, rainLevel: 1, roadWater: 0.96, v: 0 }
  const change = (n) => {
    if (n === 2) Object.assign(p, { mode: 'drive', driveCam: 0, heading: 0, yaw: Math.PI / 2, v: 26 })
    if (n === 4) p.yaw *= -1
    if (n === 6) Object.assign(p, { x: 40.6, y: 4.7, z: -25827, mode: 'walk', yaw: 0 })
    if (n === 7) p.x = 49.2
    if (n === 8) Object.assign(p, { x: 46.9, z: -25862, rainLevel: 0 })
    if (n === 10) p.roadWater = 0
    fx(window.rainEar(p))
  }
  change(0)
  await fx.ready
  const waits = []
  for (let n = 1; n <= 11; n++) {
    waits.push(
      ctx.suspend(n).then(() => {
        change(n)
        return ctx.resume()
      }),
    )
  }
  const then = performance.now()
  const b = await ctx.startRendering()
  await Promise.all(waits)
  const a = b.getChannelData(0),
    r = b.getChannelData(1)
  let peak = 0,
    amp = 0,
    width = 0,
    tail = 0
  const level = [],
    balance = []
  for (let j = 0; j < 14; j++) {
    let u = 0,
      v = 0
    for (let i = Math.floor((j + 0.236) * sr); i < sr * (j + 1); i++) {
      peak = Math.max(peak, Math.abs(a[i]), Math.abs(r[i]))
      u += a[i] * a[i]
      v += r[i] * r[i]
      width += (a[i] - r[i]) ** 2
      if (j > 11) tail = Math.max(tail, Math.abs(a[i]), Math.abs(r[i]))
    }
    level.push(+(10 * Math.log10((u + v) / (sr * 1.528) + 1e-13)).toFixed(2))
    balance.push(+(10 * Math.log10((v + 1e-13) / (u + 1e-13))).toFixed(2))
    amp += u + v
  }
  return {
    ...fx.report(),
    sr,
    peak,
    width: width / amp,
    tail,
    level,
    balance,
    ms: Math.round(performance.now() - then),
  }
}
async function listen() {
  const ctx = new AudioContext()
  await ctx.resume()
  const analyzer = ctx.createAnalyser()
  analyzer.fftSize = 4096
  analyzer.connect(ctx.destination)
  const f = new Float32Array(analyzer.fftSize)
  const fx = window.patter(ctx, analyzer)
  const p = {
    mode: 'walk',
    x: 0,
    y: 1.75,
    z: 0,
    yaw: 0,
    street: true,
    rainLevel: 0.96,
    roadWater: 0.82,
    v: 0,
  }
  fx(window.rainEar(p))
  await fx.ready
  const t = ctx.currentTime
  let frames = 0,
    span = 0,
    max = 0,
    tail = 0,
    min = 1
  await new Promise((resolve) => {
    function frame() {
      const time = ctx.currentTime - t
      if (time > 1.2) Object.assign(p, { mode: 'drive', driveCam: 0, heading: 1.23, yaw: 0.12, v: 19 })
      if (time > 2.5) p.dive = true
      fx(window.rainEar(p))
      analyzer.getFloatTimeDomainData(f)
      const v = Math.sqrt(f.reduce((a, x) => a + x * x, 0) / f.length)
      if (time > 0.33 && time < 2.42) {
        frames++
        max = Math.max(v, max)
        min = Math.min(v, min)
        span += v
      }
      if (time > 4.1) tail = Math.max(v, tail)
      if (time < 4.54) requestAnimationFrame(frame)
      else resolve()
    }
    frame()
  })
  const result = { frames, mean: span / frames, max, min, tail, ...fx.report() }
  await ctx.close()
  return result
}
const settings = launchOptions()
settings.args = settings.args.filter((a) => a !== '--no-sandbox')
const browser = await chromium.launch(settings)
const ledger = []
try {
  for (const scheme of ['https', 'http', 'local', 'secure']) {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    const body = '<!doctype html><html><body><button>Play</button></body></html>'
    if (scheme === 'local') {
      const test = 'qa/lab/patter-host.html'
      writeFileSync(test, body)
      const { root } = await oneFile(page, test)
      await page.goto(root)
    } else {
      await page.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body }))
      await page.goto((scheme === 'secure' ? 'https' : scheme) + '://rain.invalid')
    }
    await page.addScriptTag({ content: unit.outputFiles[0].text })
    const rt = scheme !== 'https'
    if (rt) await page.getByRole('button').click()
    for (const rate of rt ? [48000] : [44100, 48000, 96000]) {
      const result = rt ? await page.evaluate(listen) : await page.evaluate(render, rate)
      console.log(scheme, JSON.stringify(result))
      ledger.push({ scheme, ...result })
      assert.deepEqual(errors, [])
      assert(result.live && !result.active)
      // The local one-file server's strict script-src forbids Worklet
      // blob imports. It must retain the same rules as the full game.
      if (scheme === 'local' && result.error)
        assert(result.error === 'AbortError' && result.buffered?.started > 53 && !result.buffered.playing)
      else assert(!result.error)
      if (rt) {
        assert(result.tail < 1e-7)
        assert(result.frames > 25 && result.mean > 0.004 && result.max < 0.133)
        if (scheme === 'secure') assert(result.supported && !result.buffered)
        if (scheme === 'http')
          assert(!result.supported && result.buffered?.started > 53 && !result.buffered.playing)
      } else {
        assert(result.supported && !result.buffered)
        assert(result.peak > 0.077 && result.peak < 0.412 && result.width > 0.44)
        assert(result.tail === 0)
        assert(result.level[6] < result.level[7] - 2)
        assert(result.level[7] < result.level[2] - 2)
        assert(Math.min(...result.level.slice(8, 10)) > -91)
        assert(result.balance[3] < -1 && result.balance[5] > 1)
      }
    }
    await page.close()
  }
} finally {
  await browser.close()
  writeFileSync('qa/lab/patter-host.json', JSON.stringify(ledger, null, 2))
}
