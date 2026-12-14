import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const browser = await chromium.launch(launchOptions())
const [input = 'dist', output = 'chart'] = process.argv.slice(2)
const out = 'qa/' + output
mkdirSync(out, { recursive: true })
let errors = []
try {
  const page = await browser.newPage({ viewport: { width: 918, height: 589 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: input + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  await page.click('#atlasBtn')
  const start = await page.evaluate(() => [check.p.x, check.p.z])
  assert(await page.isDisabled('#recall'))
  await page.tap('#save')
  await page.click('#save')
  assert.equal(await page.locator('#saveName option').count(), 1)
  const images = await page.evaluate(async () => {
    const pins = [...document.querySelectorAll('#destinations img')]
    await Promise.all(pins.map((v) => v.decode()))
    return [pins.length, pins.filter((v) => v.naturalWidth === 192 && v.naturalHeight === 108).length]
  })
  assert.deepEqual(images, [34, 34])
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  for (let [width, height] of [
    [918, 589],
    [1440, 860],
    [808, 512],
    [844, 390],
    [1024, 768],
    [740, 1080],
    [390, 844],
    [360, 684],
    [320, 570],
    [568, 320],
    [512, 301],
    [360, 492],
    [320, 450],
    [640, 380],
    [1280, 720],
  ]) {
    await page.setViewportSize({ width, height })
    let results = await page.evaluate(() => {
      let b = (id) => document.getElementById(id)
      let rect = (id) => b(id).getBoundingClientRect()
      let bottom = rect('saveName').bottom
      return [
        rect('map').width.toFixed(),
        rect('map').height.toFixed(),
        Math.floor(rect('destinations').height),
        Math.ceil(bottom),
        Math.ceil(rect('menu').bottom),
        b('atlas').scrollHeight - b('atlas').clientHeight,
        b('atlas').scrollWidth - b('atlas').clientWidth,
      ]
    })
    const cropped = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '#destinations button, #destinations button div, #destinations button small',
        ),
      ]
        .filter((item) => item.scrollWidth > item.clientWidth + 1)
        .map((item) => item.textContent),
    )
    console.log(width, height, ...results, 'clipped', JSON.stringify(cropped))
    assert.deepEqual(cropped, [])
    await snap('map-' + width)
    if (errors.length) break
    assert(results[2] >= 51)
    assert(results[6] < 3)
    if (height > 449 || width > 499) assert(results[3] <= results[4] + 1 && results[5] < 3)
  }
  assert.deepEqual(errors, [])
  const buttons = page.locator('#destinations button')
  await buttons.nth(1).click()
  await page.click('#findChoice')
  await snap('port16')
  await page.click('#zoomIn')
  await page.click('#zoomIn')
  await page.click('#zoomIn')
  assert(await page.isDisabled('#zoomIn'))
  await snap('port128')
  await page.click('#locate')
  await snap('farm128')
  await page.click('#zoomAll')
  await buttons.nth(12).click()
  assert((await page.textContent('#selected')).includes('Juniper Falls'))
  await snap('falls1')
  await page.click('#findChoice')
  while (!(await page.isDisabled('#zoomIn'))) await page.click('#zoomIn')
  await snap('falls128')
  await page.click('#travel')
  assert(
    await page.evaluate(
      () =>
        Math.abs(check.p.x - 467.57) < 0.016 &&
        check.p.mode === 'walk' &&
        Math.abs(check.p.y - 6.95) < 0.098,
    ),
  )
  await page.click('#atlasBtn')
  await page.click('#save')
  assert.equal(await page.locator('#saveName option').count(), 2)
  await page.click('#zoomAll')
  const box = await page.locator('#map').boundingBox()
  const x = box.x + box.width * 0.5,
    y = box.y + box.height * 0.5
  await page.mouse.move(x, y)
  await page.mouse.wheel(0, -256)
  await page.waitForFunction(() => !document.getElementById('zoomOut').disabled)
  await page.mouse.down()
  await page.mouse.move(x - 194, y + 95, { steps: 9 })
  await page.mouse.up()
  await snap('drag')
  await page.locator('#map').focus()
  await page.keyboard.press('Home')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Enter')
  assert((await page.textContent('#selected')).includes('Custom drop'))
  await page.click('#travel')
  assert.equal(await page.evaluate(() => check.p.mode), 'fly')
  await page.click('#atlasBtn')
  await page.setViewportSize({ width: 390, height: 844 })
  const box2 = await page.locator('#map').boundingBox()
  const session = await page.context().newCDPSession(page)
  let cx = box2.x + box2.width / 2,
    cy = box2.y + box2.height / 2
  for (let [type, d] of [
    ['touchStart', 22],
    ['touchMove', 67],
    ['touchEnd', 0],
  ]) {
    await session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: d
        ? [
            { x: cx - d, y: cy, id: 1 },
            { x: cx + d, y: cy, id: 2 },
          ]
        : [],
    })
  }
  assert(!(await page.isDisabled('#zoomOut')))
  await snap('pinch')
  await buttons.nth(9).tap()
  await snap('scroll')
  await page.tap('#travel')
  assert.equal(await page.evaluate(() => check.p.deck?.id), 'helios')
  await page.tap('#atlasBtn')
  await page.tap('#save')
  assert.equal(await page.locator('#saveName option').count(), 3)
  const labels = await page.locator('#saveName option').allTextContents()
  console.log('Saved destinations', labels)
  assert(
    labels[0].includes('Helios Walk') &&
      labels[1].includes('Juniper Falls') &&
      labels[2].includes('Haven Ridge'),
  )
  await page.selectOption('#saveName', '1')
  await snap('bookmarks')
  assert.equal(await page.textContent('#recall'), 'Recall 02')
  await page.tap('#recall')
  assert(await page.evaluate(() => Math.abs(check.p.x - 467.57) < 0.016 && check.p.mode === 'walk'))
  await page.click('#atlasBtn')
  await page.selectOption('#saveName', '2')
  await page.click('#recall')
  assert.deepEqual(await page.evaluate(() => [check.p.x, check.p.z]), start)
  await page.click('#atlasBtn')
  await page.selectOption('#saveName', '0')
  await page.click('#recall')
  assert.equal(await page.evaluate(() => check.p.deck?.id), 'helios')
  console.log('Save, duplicate detection, select and recall passed for surface and elevated positions')
  assert.deepEqual(errors, [])
  console.log('Map zoom, locate, drag, keyboard, pinch and travel passed')
} finally {
  await browser.close()
}
