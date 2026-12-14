// Load the complete file in a browser where WebGL is unavailable.
// An actionable message should remain visible in place of a stalled load.
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'

const [build = 'dist', out = 'qa/compatibility'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions(['--disable-webgl']))
const errors = []
const cases = []
fs.mkdirSync(out, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 620 } })
  page.setDefaultTimeout(180000)
  const game = await oneFile(page, build + '/index.html')
  page.on('pageerror', (err) => errors.push(err.message.slice(0, 500)))
  await page.goto(game.root, { waitUntil: 'domcontentloaded' })
  await page.waitForFunction(() => document.getElementById('loadmsg').textContent.includes('WebGL 2'))
  for (const [width, height] of [
    [1000, 620],
    [320, 550],
    [360, 690],
    [655, 306],
    [892, 455],
  ]) {
    await page.setViewportSize({ width, height })
    const status = await page.evaluate(() => {
      const el = document.getElementById('loadmsg')
      const box = el.getBoundingClientRect()
      const style = getComputedStyle(el)
      return {
        message: el.textContent,
        visible:
          box.width > 0 && box.height > 0 && style.display !== 'none' && style.visibility === 'visible',
        left: box.left,
        top: box.top,
        right: box.right,
        bottom: box.bottom,
        overflow: el.scrollWidth - el.clientWidth,
      }
    })
    cases.push({ width, height, ...status })
    console.log(width, height, status)
    await page.screenshot({ path: out + '/' + width + '.jpg', quality: 92 })
  }
  fs.writeFileSync(out + '/results.json', JSON.stringify({ errors, cases }, null, 2))
  assert.equal(game.requests.length, 1)
  assert(errors.length > 0 && errors.every((e) => /WebGL|context/i.test(e)))
  for (const test of cases) {
    assert(test.visible && test.message.includes('hardware acceleration'))
    assert(
      test.left >= -1 && test.top >= 0 && test.right <= test.width + 1 && test.bottom <= test.height + 1,
    )
    assert(test.overflow <= 1)
  }
  console.log('WebGL unavailable. The recovery message fits all five viewports.')
} finally {
  await browser.close()
}
