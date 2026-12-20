// Quick input-only pass using the same studio and lens as the renderer.
// A high-speed swipe followed by an immediate tap can suppress Chrome's
// synthesized mouse click, even when the pointer lands on a control.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [root = 'dist', out = 'qa/gestures'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions(['--disable-webgl', '--disable-gpu']))
const issues = []
fs.mkdirSync(out, { recursive: true })
try {
  const doc = fs.readFileSync(root + '/index.html', 'utf8')
  const styles = doc.split('<style>')[1].split('</style>')[0]
  const body = fs.readFileSync('src/studio.html', 'utf8')
  const css = fs.readFileSync('src/viewfinder.css', 'utf8')
  const code = await build({
    entryPoints: ['src/photosphere.js'],
    bundle: true,
    write: false,
    globalName: 'feature',
    define: { SPHERE_PAGE: '"__PHOTOGRAPH__"' },
  })
  const page = await browser.newPage({
    hasTouch: true,
    viewport: { width: 390, height: 816 },
    acceptDownloads: true,
  })
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => issues.push(e.message))
  await page.setContent(
    '<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
      styles +
      '\n' +
      css +
      '</style></head><body><div id="place">Here</div>' +
      body +
      '</body></html>',
  )
  await page.addScriptTag({ content: code.outputFiles[0].text })
  await page.evaluate(() => {
    const draw = document.createElement('canvas')
    draw.width = draw.height = 640
    const q = draw.getContext('2d')
    const grad = q.createLinearGradient(0, 0, 640, 640)
    grad.addColorStop(0, '#ff3710')
    grad.addColorStop(1, '#237a36')
    q.fillStyle = grad
    q.fillRect(0, 0, 640, 640)
    document.getElementById('studio').showModal()
    const open = feature.sphereStudio(
      () => draw,
      () => {},
    )
    open({ yaw: 0.5, pitch: 0 }, draw)
    window.events = []
    for (const e of ['pointerdown', 'pointerup', 'click', 'touchstart', 'touchend']) {
      document.addEventListener(
        e,
        (ev) => {
          if (ev.target.id === 'wideSpin') events.push([ev.type, ev.cancelable, ev.defaultPrevented])
        },
        true,
      )
    }
  })
  await page.selectOption('#wideSize', '2048')
  await page.tap('#wideStart')
  await page.waitForSelector('#wideLook canvas[data-sharp=yes]')
  const cdp = await page.context().newCDPSession(page)
  for (let i = 0; i < 9; i++) {
    const b = await page.locator('#wideLook').boundingBox()
    for (let step = 0; step < 14; step++) {
      const k = i % 2 === 1 ? 12 - step : step
      await cdp.send('Input.dispatchTouchEvent', {
        type: step === 0 ? 'touchStart' : step === 13 ? 'touchEnd' : 'touchMove',
        touchPoints:
          step === 13 ? [] : [{ x: b.x + 0.79 * b.width - k * b.width * 0.05, y: b.y + 0.44 * b.height }],
      })
    }
    await page.waitForSelector('#wideLook canvas[data-sharp=yes]')
    if (i % 2 === 0) await page.screenshot({ path: out + '/swing' + i + '.jpg' })
    const hit = async (expected) => {
      await page.tap('#wideSpin')
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
      const value = await page.getAttribute('#wideSpin', 'aria-pressed')
      const events = await page.evaluate(() => window.events.splice(0))
      if (value !== expected) {
        issues.push([i, expected, value, events])
        await page.click('#wideSpin')
      }
    }
    await hit('true')
    await hit('false')
    await page.waitForSelector('#wideLook canvas[data-sharp=yes]')
  }
  const dl = page.waitForEvent('download')
  await page.tap('#wideJPG')
  await (await dl).saveAs(out + '/proof.jpg')
  console.log(
    '9 flings, 18 button presses and one export.',
    issues.length,
    'failures.',
    JSON.stringify(issues.slice(0, 2)),
  )
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
