import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { setHeightMap, X, Z, urban } from '../src/land.js'
import { streetSign } from '../src/directory.js'
const root = process.argv[2] || 'dist',
  dest = process.argv[3] || 'qa/guides'
fs.mkdirSync(dest, { recursive: true })
setHeightMap(fs.readFileSync(process.argv[4] || '/tmp/heights'))
let sample
for (let i = -4; i < 6 && !sample; i++)
  for (let j = -16; j < 11 && !sample; j++) {
    if (urban(i, j) && streetSign(i, j, 1).y > 6) sample = [i, j, 1]
  }
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ hasTouch: true })
  const errors = []
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1100))
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  async function snap(key) {
    await page.screenshot({ path: dest + '/' + key + '.jpg', quality: 94, timeout: 90000 })
  }
  for (const [n, c] of [
    [-15, 19, 1, 1024, 656],
    [26, 3, 1, 960, 600],
    [-15, 19, -1, 390, 844],
    [26, 3, -1, 844, 390],
    [...sample, 728, 430],
  ].entries()) {
    const [i, j, s, width, height] = c
    const sign = streetSign(i, j, s)
    await page.setViewportSize({ width, height })
    const result = await page.evaluate(
      ({ s, sign, n }) => {
        const { p, landAt, settings, frame } = check
        landAt(sign.x, sign.z + 2.07 * s, sign.angle, -0.113)
        Object.assign(settings, {
          hour: n % 2 ? 19.99 : 15.3,
          weather: n % 2 ? 3 : 0,
          scale: '1',
          fov: n === 3 ? 72 : 62,
        })
        frame(performance.now(), undefined, 12 + n)
        const e = document.querySelector('#elevator')
        return [p.x - sign.x, p.z - sign.z, p.y - sign.y, e.hidden, e.textContent.trim()]
      },
      { s, sign, n },
    )
    console.log(c, result)
    assert(!errors.length, errors.join('\n'))
    await snap('guide' + n)
    assert(!result[3] && result[4].includes('Local map'))
    if (n < 2) await page.keyboard.press('x')
    else await page.locator('#elevator').tap()
    assert(await page.locator('#atlas').isVisible())
    await snap('local' + n)
    assert.equal(await page.locator('#zoomIn').isDisabled(), sign.focus.zoom >= 128)
    assert(!errors.length, errors.join('\n'))
    await page.keyboard.press('Escape')
    await page.keyboard.press('m')
    assert(await page.locator('#zoomOut').isDisabled())
    await page.keyboard.press('Escape')
  }
  console.log(
    'City and district guides open at local scale. Keyboard, touch, close and global atlas verified.',
  )
} finally {
  await browser.close()
}
