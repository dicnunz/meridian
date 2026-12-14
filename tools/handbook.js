import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [root = 'dist', out = 'qa/book'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 704 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('pageerror', (e) => {
    console.log(String(e))
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 483))
      errors.push(m.text().slice(0, 483))
    }
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const shot = async (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
  await page.tap('#helpBtn')
  await shot('home')
  assert.equal(await page.textContent('#fieldMode'), 'On foot')
  const sizes = [
    [1280, 720],
    [1037, 605],
    [917, 474],
    [783, 430],
    [768, 1024],
    [725, 423],
    [667, 338],
    [453, 766],
    [391, 852],
    [359, 680],
    [320, 576],
    [286, 580],
  ]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const result = await page.evaluate(() => {
      const menu = document.getElementById('menu')
      const help = document.getElementById('help')
      const slips = []
      const items = help.querySelectorAll('button, summary, p, .line, kbd')
      const range = (element) => {
        const b = element.getBoundingClientRect()
        return b.left >= -0.3 && b.right <= innerWidth + 0.3
      }
      const subjects = [...help.querySelectorAll('details')]
      for (let i = -1; i < subjects.length; i++) {
        for (let item of subjects) item.open = false
        if (i >= 0) subjects[i].open = true
        if (!range(menu) || menu.scrollWidth > menu.clientWidth + 1)
          slips.push(['menu', menu.scrollWidth - menu.clientWidth, i])
        for (let item of items) {
          if (!item.getClientRects().length) continue
          if (!range(item) || item.scrollWidth > item.clientWidth + 2)
            slips.push([
              i,
              item.tagName,
              item.textContent.slice(0, 25),
              item.scrollWidth - item.clientWidth,
            ])
        }
      }
      for (let item of subjects) item.open = false
      menu.scrollTop = 0
      return { slips, width: menu.clientWidth, height: menu.clientHeight, full: menu.scrollHeight }
    })
    console.log(width, height, JSON.stringify(result))
    if (result.slips.length) errors.push(result.slips)
    if ([1280, 783, 391, 320].includes(width)) await shot('guide' + width)
  }
  await page.setViewportSize({ width: 1131, height: 770 })
  const dests = await page.evaluate(() => {
    let list = []
    const id = (name) => document.getElementById(name)
    for (let group of document.querySelectorAll('.guidePins')) {
      group.dataset.stops.split(' ').forEach((site, index) => {
        group.parentElement.open = true
        const goal = group.children[index]
        goal.click()
        const selected = id('destinations').querySelector('.chosen')
        if (
          !selected ||
          !id('selected').innerText.includes(check.places[site].name) ||
          selected !== id('destinations').children[+site]
        )
          throw Error(goal.innerText + ' not chosen')
        list.push([site, goal.innerText])
        id('menu').close()
        id('helpBtn').click()
      })
    }
    return list
  })
  console.log('Destinations', JSON.stringify(dests))
  await page.locator('#help summary').filter({ hasText: 'Balloon' }).tap()
  await shot('balloon')
  await page.tap('[aria-label="Show Haven Balloon on map"]')
  await shot('map')
  await page.tap('#travel')
  await page.evaluate(() => {
    check.settings.scale = '.44'
    check.frame(performance.now())
  })
  await page.keyboard.press('x')
  await page.evaluate(() => check.frame(performance.now()))
  await page.tap('#helpBtn')
  assert.equal(await page.textContent('#fieldMode'), 'Observation balloon')
  await shot('winch')
  await page.tap('#guideMap')
  assert(await page.isVisible('#atlas'))
  await page.keyboard.press('Escape')
  await page.keyboard.press('v')
  await page.evaluate(() => check.frame(performance.now()))
  await page.keyboard.press('Slash')
  await shot('drive')
  assert.equal(await page.textContent('#fieldMode'), 'Driving')
  console.log('Done', dests.length, 'map links', errors.length, 'errors')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
