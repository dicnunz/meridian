// Traverse the in-world newspaper and bookshop with real hotkeys and
// touch events. Measure all title and content rectangles after layout.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { leads, library, news } from '../src/bell/market/library.js'
const [root = 'dist', out = 'qa/reader'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const report = { errors: [], events: [], failures: [], views: 0 }
try {
  const page = await browser.newPage({ viewport: { width: 1334, height: 784 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    report.errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      report.errors.push(m.text().slice(-840))
      console.log(report.errors.at(-1))
    }
  })
  const file = await oneFile(page, root + '/index.html')
  await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const press = (k) => page.keyboard.press(k)
  const tap = (id) => page.locator('#' + id).tap({ timeout: 16400 })
  const snap = async (name) => {
    await page.waitForTimeout(213)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  }
  const view = async (spot) => {
    const e = await page.evaluate((q) => {
      const { p, landAt, frame, settings, renderer } = check
      if (q) landAt(q.x, q.z, q.yaw, q.pitch)
      settings.scale = '.549'
      frame(performance.now(), undefined, p.now + 0.14)
      const gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      return {
        action: document.getElementById('elevator').hidden
          ? ''
          : document.getElementById('liftlabel').innerText,
        location: document.getElementById('place').innerText,
        pin: document.getElementById('bearing').innerText,
        gl: gl.getError(),
        menu: document.getElementById('menu').open,
      }
    }, spot)
    report.events.push(e)
    console.log(e)
    assert.equal(e.gl, 0)
    assert.equal(report.errors.length, 0)
    return e
  }
  let guide = await view(leads.paper)
  assert.equal(guide.action, 'Read the Arc')
  await snap('desk')
  await press('x')
  const sizes = [
    [1334, 784],
    [390, 844],
    [318, 511],
    [830, 376],
    [768, 1024],
    [1920, 1080],
    [1231, 436],
    [616, 667],
    [650, 341],
    [366, 320],
    [286, 421],
  ]
  const pages = async (data, name) => {
    for (let [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      const flags = await page.evaluate((n) => {
        const $ = (id) => document.getElementById(id)
        const flags = []
        for (let i = 0; i < n; i++) {
          const menu = $('menu'),
            cover = $('readImage'),
            reader = $('reading')
          const err = []
          for (let id of [
            'edition',
            'readTitle',
            'readCopy',
            'readPin',
            'reading',
            'readingTop',
            'readShop',
            'readFoot',
            'menu',
          ]) {
            const el = $(id)
            if (el.scrollWidth > el.clientWidth + 2) err.push([id, el.scrollWidth, el.clientWidth])
          }
          const size = cover.getBoundingClientRect()
          const title = $('readTitle').getBoundingClientRect()
          const by = $('readBy').getBoundingClientRect()
          const copy = $('readCopy').getBoundingClientRect()
          if (size.right > title.x + 6 || title.bottom > by.y + 1 || by.bottom > copy.y + 1)
            err.push(['overlap', size.right, title.x, title.bottom, by.y, by.bottom, copy.y])
          if (reader.hidden || !menu.open || size.width < 44 || size.height < 56) err.push('cover')
          const ctx = cover.getContext('2d')
          if (!ctx.getImageData(129, 129, 1, 1).data[3]) err.push('art')
          if (err.length) flags.push({ w: innerWidth, h: innerHeight, page: $('readTitle').innerText, err })
          $('readNext').click()
        }
        return flags
      }, data.length)
      report.failures.push(...flags)
      report.views += data.length
      if ([1334, 390, 830, 318].includes(width)) await snap(name + width)
    }
    await page.setViewportSize({ width: 1334, height: 784 })
    for (let row of data) {
      assert.equal(await page.locator('#readTitle').innerText(), row.title)
      await press('ArrowRight')
    }
    await tap('readPrev')
    assert.equal(await page.locator('#readTitle').innerText(), data.at(-1).title)
    await tap('readNext')
  }
  await pages(news, 'paper')
  await tap('readPin')
  let bearing = await view()
  assert(!bearing.menu && bearing.pin.includes(leads.platform.name))
  let open = await view(leads.book)
  assert.equal(open.action, 'Browse books')
  await tap('elevator')
  await pages(library, 'book')
  await press('ArrowLeft')
  await press('Escape')
  assert(!(await page.locator('#menu').isVisible()))
  await press('x')
  assert.equal(await page.locator('#readTitle').innerText(), library.at(-1).title)
  await tap('readPin')
  let b = await view()
  assert(!b.menu && b.pin.includes(leads.sonata.name))
  let fountain = await view(leads.fountain)
  assert.equal(fountain.action, 'Wind fountain')
  await press('x')
  assert.equal((await view()).action, 'Close valve')
  await tap('elevator')
  assert.equal(report.errors.length, 0)
  console.log(report.views, 'page sizes,', report.failures.length, 'failed')
  assert.equal(report.failures.length, 0)
} finally {
  writeFileSync(out + '/results.json', JSON.stringify(report, null, 2))
  await browser.close()
}
