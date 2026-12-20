// Observe the ordinary page, without the still renderer or simulation hooks.
// The timer counts animation frames in which the application submitted indexed
// geometry. This is a browser workload sample, not a physical display benchmark.
import { strict as assert } from 'node:assert'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { presentationScale } from '../src/quality.js'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
const [root = 'dist', folder = 'qa/live'] = process.argv.slice(2)
fs.mkdirSync(folder, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  results = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(360000)
  const local = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.addInitScript(() => {
    const api = WebGL2RenderingContext.prototype
    const original = api.drawElements
    let calls = 0,
      samples = []
    api.drawElements = function (...args) {
      if (this.canvas.id === 'game') calls++
      return Reflect.apply(original, this, args)
    }
    function cycle() {
      if (calls) {
        const canvas = document.getElementById('game')
        samples.push({ t: performance.now(), calls, w: canvas.width, h: canvas.height })
      }
      calls = 0
      requestAnimationFrame(cycle)
    }
    requestAnimationFrame(cycle)
    window.sampleWindow = async () => {
      samples = []
      const begin = performance.now()
      await new Promise((resolve, reject) => {
        function measure() {
          const elapsed = performance.now() - begin
          if (samples.length >= 10 && elapsed > 5400) resolve()
          else if (elapsed > 120000) reject(Error('Fewer than ten draws in sample'))
          else requestAnimationFrame(measure)
        }
        requestAnimationFrame(measure)
      })
      const $ = (id) => document.getElementById(id)
      const gl = $('game').getContext('webgl2')
      return {
        samples: samples.map((s) => ({ ...s, t: +(s.t - begin).toFixed(2) })),
        mode: $('place').textContent.includes('Observation balloon')
          ? 'balloon'
          : ['walk', 'drive', 'rail', 'fly'].find((id) => $(id).classList.contains('active')),
        place: $('place').textContent,
        alt: $('alt').textContent,
        quality: $('quality').value,
        weather: $('weather').value,
        hour: $('time').textContent,
        audio: $('sound').checked,
        error: gl.getError(),
        lost: gl.isContextLost(),
        unpaused: !window.check,
      }
    }
  })
  const go = Date.now()
  await page.goto(local.root, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const startupMs = Date.now() - go
  const renderer = await page.evaluate(() => {
    const gl = document.getElementById('game').getContext('webgl2')
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    return debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  const report = {
    game: createHash('sha256')
      .update(fs.readFileSync(root + '/index.html'))
      .digest('hex'),
    renderer,
    viewport: [1280, 720],
    startupMs,
    errors,
    results,
  }
  const save = () => fs.writeFileSync(folder + '/results.json', JSON.stringify(report, null, 2))
  console.log('Startup', renderer, startupMs)
  save()
  const press = (key) => page.keyboard.press(key)
  const waitMode = (mode) =>
    mode === 'balloon'
      ? page.waitForFunction(() =>
          document.getElementById('place').textContent.includes('Observation balloon'),
        )
      : page.locator('#' + mode + '.active').waitFor()
  const measured = async (label, mode, keys = []) => {
    await waitMode(mode)
    const begin = Date.now()
    for (const k of keys) await page.keyboard.down(k)
    const state = await page.evaluate(() => window.sampleWindow())
    for (const k of keys.slice().reverse()) await page.keyboard.up(k)
    const { samples } = state
    const intervals = samples.slice(1).map((s, i) => s.t - samples[i].t)
    const ordered = intervals.slice().sort((a, b) => a - b)
    const p = (q) => +ordered[Math.floor(q * ordered.length)].toFixed(1)
    const elapsed = samples.at(-1).t - samples[0].t
    const record = {
      label,
      keys,
      ...state,
      totalMs: Date.now() - begin,
      drawCount: samples.length,
      observedHz: +((1000 * intervals.length) / elapsed).toFixed(2),
      medianMs: p(0.5),
      p90Ms: p(0.9),
      slowestMs: p(0.999),
      firstDrawMs: samples[0].t,
      widths: [...new Set(samples.map((s) => s.w))],
    }
    results.push(record)
    save()
    console.log(
      label,
      state.place,
      state.mode,
      record.observedHz + ' submitted/s',
      record.drawCount,
      'draws',
      record.widths,
    )
    assert.deepEqual(errors, [])
    assert(state.unpaused && state.mode === mode && !state.error && !state.lost && state.audio)
    assert(intervals.length >= 9 && elapsed > 0)
    await page.screenshot({ path: folder + '/' + label + '.jpg', quality: 95 })
    return record
  }
  const visit = async (number) => {
    await press('m')
    await page
      .locator('#destinations > *')
      .nth(number - 1)
      .click()
    await page.locator('#travel').click()
    await page.locator('#map').waitFor({ state: 'hidden' })
  }
  const adjust = async (quality, weather = 0, time = 15.5) => {
    await press('t')
    await page.locator('#menu').waitFor()
    await page.locator('#quality').selectOption(quality)
    await page.locator('#weather').selectOption({ index: weather })
    await page.locator('#tod').fill(String(time))
    await press('Escape')
    await page.locator('#menu').waitFor({ state: 'hidden' })
  }
  await press('b')
  const auto = await measured('01-court-adaptive', 'walk', ['w'])
  assert.equal(auto.quality, 'auto')
  for (const [label, value] of [
    ['01b-farm-ultra', '1.5'],
    ['01c-farm-high', '1'],
    ['01d-farm-balanced', '.75'],
    ['01e-farm-smooth', '.55'],
  ]) {
    await adjust(value)
    await visit(1)
    const setting = await measured(label, 'walk', ['w'])
    assert.equal(setting.quality, value)
    // At the two movement settings the final canvas is larger than the
    // internal colour buffer. Check the reconstructed presentation size.
    const scale = presentationScale(1280, 720, Number(value))
    assert(setting.samples.some((s) => s.w === Math.round(1280 * scale) && s.h === Math.round(720 * scale)))
  }
  await adjust('.4')
  await visit(1)
  const low = await measured('02-farm-low', 'walk', ['w'])
  assert.equal(low.quality, '.4')
  assert(low.samples.some((s) => s.w === 1024 && s.h === 576))
  await press('f')
  await measured('03-climb', 'fly', ['Shift', 'e'])
  await measured('04-over-the-lake', 'fly', ['d'])
  await visit(3)
  await press('v')
  await waitMode('drive')
  await press('r')
  await measured('05-drive', 'drive')
  await visit(17)
  await press('n')
  await measured('06-express', 'rail', ['ArrowRight'])
  await visit(2)
  await adjust('.4', 3, 21.47)
  const city = await measured('07-rain', 'walk', ['ArrowLeft'])
  assert.equal(city.weather, 'Rain')
  await visit(40)
  await adjust('.55', 1, 19.05)
  const fair = await measured('07b-fair', 'walk', ['ArrowRight'])
  assert.equal(fair.quality, '.55')
  await visit(41)
  await adjust('auto', 1, 9.5)
  const port = await measured('07c-harbour', 'walk', ['ArrowLeft'])
  assert.equal(port.quality, 'auto')
  await adjust('auto')
  await visit(34)
  await page.waitForFunction(() => document.getElementById('liftlabel').textContent.includes('Balloon'))
  await press('x')
  await page.waitForFunction(() =>
    document.getElementById('place').textContent.includes('Observation balloon'),
  )
  await press('c')
  const balloon = await measured('08-balloon', 'balloon')
  assert(balloon.place.includes('Observation balloon'))
  await press('x')
  await visit(1)
  await waitMode('walk')
  await page.waitForFunction(() => document.getElementById('place').textContent.includes('Haven Ridge'))
  assert.deepEqual(errors, [])
  assert.deepEqual(local.requests, [local.root])
  report.returned = true
  report.requests = local.requests.length
  save()
  assert.equal(results.length, 14)
  console.log('All fourteen production samples complete. Returned to Haven.')
} finally {
  await browser.close()
}
