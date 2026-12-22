import { chromium } from 'playwright'
import { shell } from './shell.js'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const pageCode = await shell()
const dir = 'qa/' + (process.argv[2] || 'marquee')
mkdirSync(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.MERIDIAN_CHROMIUM || '/usr/bin/chromium',
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setContent(pageCode)
  await page.evaluate(() => document.querySelector('#plate').decode())
  await page.evaluate(() => meridianArrival.stage('Preparing light and materials', 7))
  const shot = async (name) =>
    page.screenshot({ path: dir + '/' + name + '.jpg', type: 'jpeg', quality: 94, animations: 'disabled' })
  await shot('loading')
  await page.evaluate(() => meridianArrival.end(() => (window.go = true)))
  for (const [name, width, height] of [
    ['desktop', 1440, 810],
    ['wide', 1640, 576],
    ['mobile', 385, 840],
    ['landscape', 820, 365],
    ['short', 620, 340],
    ['square', 615, 615],
  ]) {
    await page.setViewportSize({ width, height })
    await shot(name)
    const { x, y, width: w, height: h } = await page.locator('#title').boundingBox()
    assert(x > 0 && y > 0 && x + w <= width && y + h <= height)
    console.log(name, x, y, w, h)
  }
  await page.evaluate(
    () => (document.body.style.backgroundImage = 'url(' + document.querySelector('#plate').src + ')'),
  )
  await page.keyboard.press('Enter')
  assert(await page.evaluate(() => window.go))
  await page.setViewportSize({ width: 1140, height: 642 })
  await page.evaluate(() => {
    document.body.style.backgroundSize = 'cover'
    document.querySelector('#pause').showModal()
  })
  await shot('pause')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
