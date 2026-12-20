// Reopen each downloaded single-view panorama on its own, without WebGL.
import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions(['--disable-webgl']))
const errors = []
try {
  for (const root of process.argv.slice(2)) {
    const files = fs
      .readdirSync(root)
      .filter((f) => /^capture\d+\.html$/.test(f))
      .sort()
    assert(files.length > 0)
    for (const filename of files) {
      const path = root + '/' + filename
      const data = JSON.parse(
        fs
          .readFileSync(path, 'utf8')
          .split('<script id="memory" type="application/json">')[1]
          .split('</script>')[0],
      )
      const page = await browser.newPage({
        hasTouch: true,
        viewport: { width: 1128, height: 722 },
        acceptDownloads: true,
      })
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 500))
      })
      page.setDefaultTimeout(16000)
      const site = await oneFile(page, path)
      await page.goto(site.root)
      const name = (f) => root + '/' + filename.replace('.html', '-' + f + '.jpg')
      const check = async (o) => {
        await page.waitForSelector('#box[data-sharp=yes]')
        const result = await page.evaluate(() => {
          const el = document.getElementById('box')
          const ctx = el.getContext('2d')
          const px = ctx.getImageData(0, 0, el.width, el.height).data
          let energy = 0,
            l = 0,
            n = 0
          for (let i = 0; i < px.length; i += 404) {
            energy += px[i + 1] ** 2
            l += px[i + 1]
            n++
          }
          const spill = Array.from(document.querySelectorAll('button'))
            .map((b) => b.getBoundingClientRect())
            .filter(
              (b) =>
                b.width &&
                (b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5 || b.x < -0.5 || b.y < -0.5),
            )
          return [
            parseInt(document.getElementById('angle').textContent),
            Math.sqrt(energy / n - (l / n) ** 2),
            spill.length,
            document.querySelector('h1').textContent,
          ]
        })
        assert.equal(result[2], 0, String(result))
        assert.equal(result[3], data.place)
        assert(result[1] > 5)
        if (o) await page.screenshot({ path: name(o), quality: 95 })
        return result[0]
      }
      const heading = await check('viewer')
      assert.equal(heading, ((Math.round((data.yaw * 180) / Math.PI) % 360) + 360) % 360)
      await page.tap('#pan')
      await page.waitForFunction(
        (h) => parseInt(document.getElementById('angle').textContent) !== h,
        heading,
      )
      await page.tap('#pan')
      await page.tap('#home')
      await page.waitForFunction(
        (h) => parseInt(document.getElementById('angle').textContent) === h,
        heading,
      )
      await page.keyboard.press('h')
      await page.waitForSelector('nav', { state: 'hidden' })
      await page.keyboard.press('ArrowLeft')
      await page.waitForFunction(
        (h) => parseInt(document.getElementById('angle').textContent) !== h,
        heading,
      )
      await page.keyboard.press('Escape')
      await page.waitForSelector('nav')
      for (const [width, height] of [
        [375, 820],
        [768, 1024],
        [720, 320],
        [286, 549],
        [390, 844],
      ]) {
        await page.setViewportSize({ width, height })
        await page.tap('#near')
        await page.tap('#far')
        await check(width === 390 ? 'touch' : '')
      }
      const item = page.waitForEvent('download')
      await page.tap('#print')
      const saved = await item
      await saved.saveAs(name('photo'))
      assert(fs.statSync(name('photo')).size > 18000)
      assert.deepEqual(site.requests, [site.root])
      assert.deepEqual(errors, [])
      await page.close()
      console.log(filename, heading, data.place, saved.suggestedFilename())
    }
  }
} finally {
  await browser.close()
}
