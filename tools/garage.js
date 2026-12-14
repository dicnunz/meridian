import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root = process.argv[2] || 'dist',
  dest = process.argv[3] || 'qa/garage'
fs.mkdirSync(dest, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ hasTouch: true })
  const errors = []
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1200))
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
  const previews = new Set()
  for (const [index, [width, height]] of [
    [1110, 686],
    [390, 844],
    [844, 390],
    [818, 560],
    [360, 640],
    [700, 326],
    [1280, 720],
    [923, 655],
  ].entries()) {
    await page.setViewportSize({ width, height })
    if (index % 2) {
      await page.tap('#tune')
      await page.tap('#garageBtn')
    } else await page.keyboard.press('y')
    await page.selectOption('#model', String(index))
    await page.selectOption('#paint', String(index * 2))
    await page.waitForFunction(() => document.querySelector('#rotateHint').textContent === 'Drag to rotate')
    const preview = () =>
      page.evaluate(async () => {
        await new Promise((r) => requestAnimationFrame(r))
        return document.querySelector('#turntable').toDataURL('image/jpeg', 0.94).length
      })
    const one = await preview()
    previews.add(one)
    await snap('garage' + index)
    assert.equal(
      await page.evaluate(
        () =>
          document.querySelector('#menu').scrollWidth <= document.querySelector('#menu').clientWidth + 1,
      ),
      true,
    )
    const canvas = page.locator('#turntable')
    const box = await canvas.boundingBox()
    if (index === 0 || index === 7) {
      await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.4)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * 0.35, box.y + box.height * 0.56)
      await page.mouse.up()
    } else {
      await canvas.focus()
      await page.keyboard.press('ArrowRight')
    }
    const two = await preview()
    assert.notEqual(one, two)
    await page.tap('#colours button:nth-child(' + (index * 2 + 2) + ')')
    const three = await preview()
    assert.notEqual(two, three)
    if (index === 0 || index === 7) await snap('spin' + index)
    await page.tap('#chooseCar')
    const state = await page.evaluate(() => {
      const { p } = check
      return [p.mode, p.model, p.paint, p.driveCam]
    })
    console.log(state, width, height, one, two, three)
    assert.deepEqual(state, ['drive', index, index * 2 + 1, 3])
    if ([1, 5, 7].includes(index)) {
      await page.evaluate(() => {
        check.settings.scale = '1'
        check.frame(performance.now(), undefined, 3)
      })
      await snap('road' + index)
    }
    if (index === 7) {
      await page.keyboard.press('c')
      await page.keyboard.press('c')
      await page.evaluate(() => check.frame(performance.now(), undefined, 3))
      await snap('hood')
    }
  }
  assert.equal(previews.size, 8)
  await page.keyboard.press('y')
  await page.selectOption('#model', '1')
  await page.selectOption('#paint', '0')
  await page.keyboard.press('Escape')
  assert.deepEqual(
    await page.evaluate(() => [check.p.model, check.p.paint, document.querySelector('#menu').open]),
    [7, 15, false],
  )
  assert.deepEqual(errors, [])
  console.log('Garage preview, rotation, paint, 8 models, keyboard, touch and cancelling verified')
} finally {
  await browser.close()
}
