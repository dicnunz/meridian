import fs from 'node:fs'
import { chromium } from 'playwright'
import { launchOptions } from '../tools/chromium.js'
import { oneFile } from '../tools/isolated.js'
import { strict as assert } from 'node:assert'
const [file = 'qa/lapPage/index.html', out = 'qa/lapTest'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--disable-gpu', '--disable-webgl']))
const errors = [],
  issues = []
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, hasTouch: true })
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 180)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 200))
  })
  const local = await oneFile(page, file)
  await page.goto(local.root)
  const k = (s) => page.keyboard.press(s)
  const t = (s) => page.locator('#' + s).tap()
  const photograph = async (tag) => {
    await page.evaluate(() => document.querySelector('#scenery').decode())
    await page.screenshot({ path: out + '/' + tag + '.jpg', quality: 95 })
  }
  const index = () => page.locator('#slider').inputValue()
  await photograph('first')
  await k('u')
  assert.equal(await index(), '33')
  await photograph('opposite')
  await t('night')
  await photograph('evening')
  await k('ArrowLeft')
  assert.equal(await index(), '32')
  await k('t')
  assert.equal(await index(), '34')
  await k('Home')
  await t('prev')
  assert.equal(await index(), '66')
  await t('next')
  assert.equal(await index(), '0')
  await k('End')
  assert.equal(await index(), '66')
  await k('h')
  assert(!(await page.locator('header').isVisible()))
  await page.touchscreen.tap(540, 560)
  assert(await page.locator('header').isVisible())
  await page.locator('#slider').fill('27')
  assert.equal(await index(), '27')
  await t('jump')
  assert.equal(await index(), '59')
  await t('against')
  assert.equal(await index(), '27')
  await t('more')
  assert(await page.locator('dialog').isVisible())
  await photograph('info')
  await k('Escape')
  assert(!(await page.locator('dialog').isVisible()))
  await k('Home')
  const rows = await page.evaluate(async () => {
    let mat = []
    const image = document.getElementById('scenery')
    const canvas = document.createElement('canvas')
    canvas.width = 96
    canvas.height = 54
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    for (const id of ['day', 'night']) {
      document.getElementById(id).click()
      for (let i = 0; i < 67; i++) {
        const slider = document.getElementById('slider')
        slider.value = i
        slider.dispatchEvent(new Event('input', { bubbles: true }))
        await image.decode()
        ctx.drawImage(image, 0, 0, 96, 54)
        const pixels = ctx.getImageData(0, 0, 96, 54).data
        let checksum = 0
        for (let j = 0; j < pixels.length; j += 4)
          checksum =
            (Math.imul(checksum, 37) + pixels[j] + pixels[j + 1] * 257 + pixels[j + 2] * 70001) >>> 0
        mat.push({
          id,
          i,
          checksum,
          title: document.getElementById('title').textContent,
          size: image.naturalWidth + 'x' + image.naturalHeight,
          value: document.getElementById('km').textContent,
        })
      }
    }
    return mat
  })
  console.log(rows.length, 'decoded', new Set(rows.map((r) => r.checksum)).size, 'unique thumbnails')
  assert(rows.every((r) => r.size === '1280x720'))
  assert.equal(rows[66].value, '94.25')
  assert.equal(rows.at(-1).value, '94.25')
  assert.equal(new Set(rows.map((r) => r.checksum)).size, 134)
  const long = rows.filter((r) => r.id === 'day').sort((a, b) => b.title.length - a.title.length)[0]
  await t('day')
  await page.locator('#slider').fill(String(long.i))
  const dims = [
    [320, 480],
    [375, 667],
    [390, 844],
    [430, 932],
    [530, 720],
    [531, 700],
    [569, 320],
    [640, 320],
    [667, 375],
    [760, 580],
    [844, 390],
    [960, 540],
    [768, 1024],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
    [280, 512],
    [390, 280],
  ]
  for (const [width, height] of dims) {
    await page.setViewportSize({ width, height })
    const problems = await page.evaluate(() => {
      const targets = [
        ['.brand', '.switch', '#hide', '#more'],
        ['.legend', '#jump'],
        ['#prev', '#seek', '#next'],
        ['#distance', '#against', '#count'],
      ]
      let bad = []
      for (const selectors of targets) {
        const group = []
        for (const selector of selectors) {
          const r = document.querySelector(selector).getBoundingClientRect()
          if (!r.width || !r.height) continue
          if (r.x < -0.2 || r.y < -0.2 || r.right > innerWidth + 0.2 || r.bottom > innerHeight + 0.2)
            bad.push([selector, 'clip'])
          if (
            group.some(
              (p) =>
                Math.min(p.right, r.right) > Math.max(p.x, r.x) + 0.1 &&
                Math.min(p.bottom, r.bottom) > Math.max(p.y, r.y) + 0.1,
            )
          )
            bad.push([selector, 'overlap'])
          group.push(r)
        }
      }
      if (
        document.querySelector('header').getBoundingClientRect().bottom >
        document.querySelector('main').getBoundingClientRect().top
      )
        bad.push(['header', 'main'])
      return bad
    })
    if (problems.length) issues.push({ width, height, problems })
    await photograph(width + 'x' + height)
  }
  await page.setViewportSize({ width: 375, height: 667 })
  await t('night')
  await k('Home')
  await photograph('phone')
  await t('more')
  await photograph('phone-info')
  await t('close')
  const begin = await index()
  const session = await page.context().newCDPSession(page)
  for (const [type, points] of [
    ['touchStart', [[311, 325]]],
    ['touchMove', [[124, 330]]],
    ['touchEnd', []],
  ]) {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y]) => ({ x, y })),
    })
  }
  assert.notEqual(await index(), begin)
  fs.writeFileSync(
    out + '/report.json',
    JSON.stringify({ rows, errors, issues, dims, requests: local.requests.length }, null, 2),
  )
  console.log('layouts', dims.length, 'errors', errors, 'issues', JSON.stringify(issues))
  assert.deepEqual(local.requests, [local.root])
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
