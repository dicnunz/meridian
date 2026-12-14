import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root = process.argv[2] || 'dist',
  out = process.argv[3] || 'qa/arrival'
fs.mkdirSync(out, { recursive: true })
// Isolate the loading screen so that timing never affects the captures.
const html = fs.readFileSync(root + '/index.html', 'utf8').split('<script>/*')[0]
const pageHTML = html.replaceAll('<i data-i="logo"></i>', () => {
  const code = fs.readFileSync('src/ui.js', 'utf8')
  const symbol = code.match(/logo:\s*'(.+?)'/)
  return '<svg viewBox="0 0 40 40" aria-hidden="true">' + symbol[1] + '</svg>'
})
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ offline: true })
  await page.setContent(pageHTML)
  for (const [width, height] of [
    [1240, 728],
    [390, 844],
    [844, 390],
    [320, 539],
    [690, 330],
    [918, 914],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.getElementById('approach').decode())
    const status = await page.evaluate(() =>
      [...document.querySelectorAll('#loadmsg,.loadLogo,.welcome')].every((el) => {
        const r = el.getBoundingClientRect()
        return r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1
      }),
    )
    assert(status)
    await page.screenshot({ path: out + '/' + width + '.jpg', quality: 94 })
  }
  console.log('Startup status and controls fit all six viewports')
} finally {
  await browser.close()
}
