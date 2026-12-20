import { launchOptions } from './tools/chromium.js'
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    offline: true,
  })
  page.setDefaultTimeout(420000)
  const failures = []
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 500))
  })
  page.on('request', (r) => {
    if (!r.url().startsWith('data:')) failures.push('Unexpected network request ' + r.url().slice(0, 100))
  })
  page.on('pageerror', (e) => failures.push(String(e)))
  await page.setContent(readFileSync((process.env.MERIDIAN_BUILD || 'dist') + '/index.html', 'utf8'))
  await page.waitForFunction(() => window.ready)
  const session = await page.context().newCDPSession(page)
  const tap = async (id) => page.locator(id).tap()
  const shot = async (name) =>
    page.screenshot({
      path: (process.env.MERIDIAN_SCREENSHOTS || '/tmp') + '/' + name + '.jpg',
      quality: 92,
    })
  await shot('offline')
  const initial = await page.locator('#coords').innerText()
  const box = await page.locator('#stick').boundingBox()
  const start = { x: box.x + 49, y: box.y + 49 }
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
  await session.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    // Follow the road downhill, clear of the fence immediately to the right.
    touchPoints: [{ x: start.x - 12, y: start.y - 34 }],
  })
  await page.waitForFunction((v) => document.getElementById('coords').textContent !== v, initial)
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await tap('#helpBtn')
  await tap('#tour')
  await page.waitForFunction(() => document.getElementById('shot').textContent === 'First light')
  await shot('tourbar')
  await tap('#take')
  await page.waitForFunction(() => document.getElementById('walk').classList.contains('active'))
  await tap('#drive')
  await page.waitForFunction(() => !document.getElementById('cockpit').hidden)
  await shot('mobilecar')
  assert(await page.locator('#speed').isVisible())
  await tap('#cockpit')
  await page.waitForFunction(() => !document.body.classList.contains('incar'))
  await tap('#cockpit')
  await tap('#cockpit')
  await page.waitForFunction(() => !document.body.classList.contains('incar'))
  await shot('mobilechase')
  await tap('#cockpit')
  await page.waitForFunction(() => document.body.classList.contains('incar'))
  await tap('#atlasBtn')
  await page.locator('#destinations button').nth(8).tap()
  await tap('#travel')
  await page.waitForFunction(() => document.getElementById('place').textContent === 'Marigold Downs')
  await page.setViewportSize({ width: 844, height: 390 })
  await shot('landscape')
  await tap('#tune')
  await page.selectOption('#quality', '.4')
  await page.locator('#settings [data-close]').tap()
  await tap('#walk')
  assert.deepEqual(failures, [])
  console.log(
    'Network isolated HTML, touch movement, tour takeover, dashboard, travel and rotation verified',
  )
} finally {
  await browser.close()
}
