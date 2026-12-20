// Render the two actual arrangements, including the newly played
// material. Check the exported PCM, loop seams and live scheduling.
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { mkdirSync, writeFileSync } from 'node:fs'
import { launchOptions } from '../chromium.js'
const output = process.argv[3]
if (output) mkdirSync(output, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const bundle = await build({
    stdin: {
      contents: "export * from './src/nocturne/voices.js';export * from './src/nocturne/score.js'",
      resolveDir: process.cwd(),
    },
    write: false,
    format: 'iife',
    bundle: true,
    globalName: 'organ',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  await page.exposeFunction('saveSong', (file, base64) => {
    if (output) writeFileSync(output + '/' + file + '.wav', Buffer.from(base64, 'base64'))
  })
  const live = await page.evaluate(async () => {
    const ctx = new AudioContext()
    const meter = ctx.createAnalyser()
    meter.fftSize = 4096
    const u = ctx.createGain()
    u.gain.value = 0
    meter.connect(u).connect(ctx.destination)
    const play = organ.performanceAudio(ctx, meter)
    const samples = new Float32Array(meter.fftSize)
    const records = []
    await ctx.resume()
    let last
    const start = ctx.currentTime
    const collect = async (duration) => {
      await new Promise((resolve) => setTimeout(resolve, duration))
      meter.getFloatTimeDomainData(samples)
      const peak = samples.reduce((m, s) => Math.max(m, Math.abs(s)), 0)
      records.push({ peak, at: ctx.currentTime - start })
    }
    for (let i = 0; i < 2; i++) {
      const session = organ.playRound(i)
      play(session)
      if (last?.play || last?.audioClock) throw Error('Listener did not exit')
      await collect(278)
      session.update()
      session.arm()
      for (let k of [1, 3, 6]) session.strike(k)
      await collect(411)
      if (session.audioClock() < 0.41) throw Error('No live clock')
      session.clear()
      session.demo()
      last = session
    }
    play(null)
    await collect(796)
    if (last.play || last.audioClock) throw Error('Listener did not exit')
    await ctx.close()
    return records
  })
  console.log('Live meters', live)
  assert(live.slice(0, -1).every((r) => r.peak > 0.012 && r.peak < 0.94))
  assert(live.at(-1).peak < 0.00005)
  for (let i = 0; i < 2; i++)
    for (let test of ['theme', 'solo', 'full']) {
      const file = (i ? 'moons' : 'crossing') + '-' + test
      const meter = await page.evaluate(
        async ({ i, file, test }) => {
          const s = organ.playRound(i)
          if (test !== 'theme') {
            s.arm()
            let k = 0
            for (let j = 0; j < (test === 'full' ? 160 : 28); j++) {
              s.strike(((k++ * 3) % 7) + 1)
              if (j % 7 === 1 && test !== 'full') s.strike((k + 4) % 8)
              s.update(s.chart.beat * (test === 'full' ? 0.098 : 0.522))
            }
            s.update(2)
            if (s.armed || s.recording || s.saved < 28) throw Error('No recording')
            if (test === 'full') s.demo()
          }
          const blob = await organ.pressGlass(s)
          if (blob.type !== 'audio/wav') throw Error('Wrong type')
          const raw = await blob.arrayBuffer()
          const data = new DataView(raw)
          const rate = data.getUint32(24, true)
          if (data.getUint16(22, true) !== 2 || rate !== 44100 || data.getUint16(34, true) !== 16)
            throw Error('Encoding')
          const n = (data.byteLength - 44) / 4
          if (n !== Math.round(s.chart.length * rate) || data.getUint32(40, true) !== n * 4)
            throw Error('Length')
          const buf = new Int16Array(raw, 44)
          let peak = 0,
            power = 0,
            stereo = 0,
            edge = 0,
            step = 0,
            diff = 0
          let low = Infinity
          for (let j = 0; j < n; j++) {
            const l = buf[j * 2] / 32768,
              r = buf[j * 2 + 1] / 32768
            const d = Math.abs(l - buf[2 * ((j + n - 1) % n)] / 32768)
            if (!j) edge = d
            step = Math.max(step, d)
            peak = Math.max(peak, Math.abs(l), Math.abs(r))
            power += l * l + r * r
            stereo += (l - r) ** 2
            diff += d * d
          }
          for (let j = 0; j < n; j += 4410) {
            let q = 0
            for (let k = 0; k < 4410; k++) q += (buf[2 * (j + k)] / 32768) ** 2
            low = Math.min(low, Math.sqrt(q / 4410))
          }
          const base64 = await new Promise((resolve) => {
            const reader = new FileReader()
            reader.onload = () => resolve(reader.result.split(',')[1])
            reader.readAsDataURL(blob)
          })
          await window.saveSong(file, base64)
          return {
            n,
            peak,
            rms: Math.sqrt(power / (2 * n)),
            side: Math.sqrt(stereo / n),
            seam: edge,
            step,
            mean: Math.sqrt(diff / n),
            low,
          }
        },
        { i, file, test },
      )
      console.log(file, meter)
      assert(meter.peak > 0.25 && meter.peak < 0.949)
      assert(meter.rms > 0.051 && meter.rms < 0.36)
      assert(meter.low > 0.008)
      assert(meter.side > 0.018)
      assert(meter.seam < 0.061 && meter.step < 0.22)
    }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
