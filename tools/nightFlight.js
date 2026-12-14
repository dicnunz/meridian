import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/nightFlight'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 1230, height: 788 },
    hasTouch: true,
    acceptDownloads: true,
  })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1240))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=1')
  await page.waitForFunction(() => window.ready)
  const key = (k) => page.keyboard.press(k)
  const frame = async (hour, weather, style = 'auto', testMode = true) =>
    page.evaluate(
      ({ hour, weather, style, testMode }) => {
        const { frame, settings, p, landAt, renderer } = check
        const $ = (x) => document.getElementById(x)
        const dest = $('instruments')
        dest.value = style
        dest.dispatchEvent(new Event('change'))
        if (testMode) {
          landAt((29 * Math.PI * 30000) / 64, -1562.5, 2.3871, -0.433, 870)
          p.vy = -53.775
        }
        Object.assign(settings, { hour, weather, scale: innerWidth >= 840 ? '.92' : '.63' })
        frame(performance.now(), undefined, 1545)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const f = $('horizon')
        const px = f.getContext('2d').getImageData(0, 0, f.width, f.height)
        const shown = !f.hidden && !!f.offsetWidth
        let issues = []
        if (shown) {
          const a = f.getBoundingClientRect()
          for (const name of [
            'place',
            'speed',
            'walk',
            'atlasBtn',
            'audio',
            'bearing',
            'compass',
            'stick',
            'up',
            'down',
            'fast',
          ]) {
            const node = $(name)
            if (!node) continue
            const b = node.getBoundingClientRect()
            if (!b.width || !b.height) continue
            if (
              Math.min(a.right, b.right) > Math.max(a.left, b.left) &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top)
            )
              issues.push(name)
          }
        }
        for (const btn of ['fast', 'down', 'up']) {
          const b = $(btn).getBoundingClientRect()
          for (const tag of ['cruise', 'atlasBtn', 'helpBtn', 'speed']) {
            const a = $(tag).getBoundingClientRect()
            if (
              Math.min(a.right, b.right) > Math.max(a.left, b.left) + 1 &&
              Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 1
            )
              issues.push(btn + ' covers ' + tag)
          }
        }
        const heading = $('sector').textContent
        return {
          shown,
          issues,
          heading,
          gl: gl.getError(),
          pixels: px.data.reduce((a, b, i) => a + (i % 4 === 3 && b > 0), 0),
        }
      },
      { hour, weather, style, testMode },
    )
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  const night = await frame(19.7, 4)
  console.log('Mist at night', night)
  assert(night.shown && night.pixels > 1000 && night.heading.includes('above'))
  await snap('night')
  const bytes = await page.evaluate(() => document.getElementById('game').toDataURL('image/jpeg', 0.96))
  const download = page.waitForEvent('download')
  await key('p')
  const saved = await download
  await saved.saveAs(out + '/clean.jpg')
  assert(fs.readFileSync(out + '/clean.jpg').equals(Buffer.from(bytes.split(',')[1], 'base64')))
  await key('h')
  assert(!(await page.locator('#horizon').isVisible()))
  await key('h')
  assert(await page.locator('#horizon').isVisible())
  const noon = await frame(12.5, 0)
  assert(!noon.shown && !noon.heading.includes('above'))
  const always = await frame(12.5, 0, 'on')
  assert(always.shown)
  await snap('always')
  const off = await frame(22.1, 3, 'off')
  assert(!off.shown)
  const problems = []
  for (const [width, height] of [
    [1242, 781],
    [782, 432],
    [320, 568],
    [360, 740],
    [393, 852],
    [853, 393],
    [620, 534],
    [1024, 768],
    [568, 320],
    [1180, 458],
    [344, 474],
    [320, 491],
    [375, 541],
    [480, 320],
    [320, 444],
    [1560, 320],
    [1920, 403],
    [551, 394],
    [1084, 540],
  ]) {
    await page.setViewportSize({ width, height })
    const result = await frame(15.64, 3)
    console.log(width, height, result)
    if (result.issues.length || result.gl || result.shown !== height > 441)
      problems.push([width, height, result])
    await snap('air-' + width + '-' + height)
  }
  await key('g')
  const walk = await frame(22, 5, 'on', false)
  assert(!walk.shown && !walk.heading.includes('above'))
  assert.deepEqual(errors, [])
  assert.deepEqual(problems, [])
  console.log('All visibility settings, H, clean JPEG and 19 viewports passed.')
} finally {
  await browser.close()
}
