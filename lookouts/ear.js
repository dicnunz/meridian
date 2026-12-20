// Exercise the actual Web Audio graph, with and without a half-turn
// between the ear and a fixed source. Inspect all loops before mixing.
import { chromium } from 'playwright'
import { launchOptions } from '../tools/chromium.js'
import { locations } from './locations.js'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
const [out = 'qa/listening'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--disable-gpu', '--disable-webgl']))
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  for (const name of ['record', 'listening']) {
    await page.addScriptTag({ path: 'lookouts/' + name + '.js' })
  }
  const document = []
  for (const loc of locations) {
    const result = await page.evaluate(async (entry) => {
      const t = performance.now()
      const layers = fieldRecordings(entry.slug)
      const time = performance.now() - t
      const detail = layers.map((layer) => {
        const v = layer.samples
        let peak = 0,
          energy = 0
        for (let i = 0; i < v.length; i++) {
          if (!Number.isFinite(v[i])) throw Error('Non-finite sample')
          peak = Math.max(peak, Math.abs(v[i]))
          energy += v[i] * v[i]
        }
        return {
          samples: v.length,
          peak,
          rms: Math.sqrt(energy / v.length),
          boundary: Math.abs(v[0] - v[v.length - 1]),
        }
      })
      const render = async (tracks, yaw, pitch, seconds) => {
        const ctx = new OfflineAudioContext(2, 24000 * seconds, 24000)
        siteMix(ctx, ctx.destination, tracks, yaw, pitch, 0)
        const out = await ctx.startRendering()
        const l = out.getChannelData(0),
          r = out.getChannelData(1)
        let ll = 0,
          rr = 0,
          lr = 0,
          peak = 0
        for (let i = 0; i < l.length; i++) {
          ll += l[i] * l[i]
          rr += r[i] * r[i]
          lr += l[i] * r[i]
          peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
        }
        const db = (energy) => 10 * Math.log10(energy / l.length)
        return {
          left: db(ll),
          right: db(rr),
          rms: db(0.5 * (ll + rr)),
          peak,
          correlation: lr / Math.sqrt(ll * rr),
        }
      }
      const first = layers[0]
      const ahead = await render(layers, entry.yaw ?? 0.4, entry.pitch ?? 0, 33)
      const turn = await render(layers, (entry.yaw ?? 0.4) + Math.PI, -0.125, 33)
      const zenith = await render(layers, 0, Math.PI / 2, 12)
      const left = await render([first], first.azimuth + Math.PI / 2, 0, 3)
      const right = await render([first], first.azimuth - Math.PI / 2, 0, 3)
      return { name: entry.name, sourceMs: time, tracks: detail, ahead, turn, zenith, left, right }
    }, loc)
    document.push(result)
    const { name, sourceMs, tracks, ahead, left, right } = result
    console.log(
      name,
      Math.round(sourceMs) + ' ms',
      tracks.length + ' clips',
      ahead.rms.toFixed(1) + ' dBFS',
      ahead.peak.toFixed(3) + ' peak',
      ahead.correlation.toFixed(3) + ' correlation',
      (left.left - left.right).toFixed(1) + ' dB left',
      (right.right - right.left).toFixed(1) + ' dB right',
    )
    fs.writeFileSync(out + '/report.json', JSON.stringify(document, null, 2))
  }
  assert.deepEqual(errors, [])
  for (const { tracks, ahead, turn, zenith, left, right } of document) {
    for (const screen of [ahead, turn, zenith]) {
      assert(screen.peak < 0.52 && screen.rms > -38 && screen.rms < -21)
    }
    assert(ahead.peak < 0.61 && ahead.rms > -46 && ahead.rms < -21 && Math.abs(ahead.correlation) < 0.985)
    assert(left.left > left.right + 2.5 && right.right > right.left + 2.5)
    assert(Math.abs(left.left - right.right) < 0.002 && Math.abs(right.left - left.right) < 0.002)
    assert(tracks.every((v) => v.rms > 0.00025 && v.peak <= 0.17))
  }
  assert.equal(document.length, locations.length)
  console.log(document.length, 'stereo mixes passed.')
} finally {
  await browser.close()
}
