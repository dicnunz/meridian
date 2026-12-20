import { launchOptions } from './tools/chromium.js'
import { chromium } from 'playwright'
import { pathToFileURL } from 'node:url'
import { mkdirSync, createReadStream } from 'node:fs'
import assert from 'node:assert/strict'
const target = process.env.MERIDIAN_SCREENSHOTS || '/tmp'
mkdirSync(target, { recursive: true })
const source = (process.env.MERIDIAN_BUILD || 'dist') + '/index.html'
// Browsers with file access can also run this with --file for a real
// Finder-style launch. Keep that optional on managed devices.
const useFile = process.argv.includes('--file')
const file = pathToFileURL(source).href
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
  let opened = 0
  const localObjects = new Set()
  page.on('request', (r) => {
    if (r.url() === file && r.isNavigationRequest()) opened++
    // Blobs contain the embedded workshop workers. They do not issue
    // network fetches. Still reject every additional URL with a host.
    else if (r.url().startsWith('blob:null/')) localObjects.add(r.url())
    else if (!r.url().startsWith('data:'))
      failures.push('Unexpected network request ' + r.url().slice(0, 100))
  })
  page.on('pageerror', (e) => failures.push(String(e)))
  // Stream into a network-isolated document. Using a single 116 MiB
  // DevTools message here can exceed transport limits in Chromium.
  if (useFile) await page.goto(file, { waitUntil: 'commit' })
  else {
    await page.evaluate(() => {
      document.open()
    })
    const html = createReadStream(source, { encoding: 'utf8', highWaterMark: 1024 * 1024 })
    for await (const part of html) await page.evaluate((s) => document.write(s), part)
    await page.evaluate(() => document.close())
  }
  const country = page.locator('[data-start="farm"]')
  await country.tap()
  assert.equal(await country.getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => window.ready)
  const session = await page.context().newCDPSession(page)
  const tap = async (id) => page.locator(id).tap()
  const shot = async (name) =>
    page.screenshot({
      path: target + '/' + name + '.jpg',
      quality: 92,
    })
  assert.equal(opened, Number(useFile))
  console.log('Ready offline')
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
  await tap('#tourPlay')
  await shot('tourbar')
  await tap('#tourbox')
  await page.waitForFunction(() => document.getElementById('chapters').open)
  await shot('touchselection')
  await page.locator('#chapterList button').first().tap()
  await tap('#take')
  await page.waitForFunction(() => document.getElementById('walk').classList.contains('active'))
  console.log('Touch and tour complete')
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
  for (const worker of page.workers())
    assert(worker.url().startsWith('blob:null/') || worker.url().startsWith('data:'))
  console.log(localObjects.size, 'distinct local blob URLs')
  assert.deepEqual(failures, [])
  console.log(
    'Network isolated HTML, touch movement, tour takeover, dashboard, travel and rotation verified',
  )
} finally {
  await browser.close()
}
