import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/vistaUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    acceptDownloads: true,
  })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 820))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=0')
  await page.waitForFunction(() => window.ready)
  const gesture = await page.context().newCDPSession(page)
  const tap = (selector) => page.locator('#' + selector).tap()
  const ready = async () => {
    await page.waitForFunction(
      () =>
        document.querySelector('#studio').dataset.ready === 'true' &&
        document.querySelector('#studio').open &&
        !document.querySelector('#takePhoto').disabled,
    )
    assert(!errors.length, errors.join('\n'))
  }
  const take = async (label) => {
    await ready()
    const state = await page.evaluate(() => {
      const get = (id) => document.getElementById(id)
      const box = (id) => get(id).getBoundingClientRect()
      const tools = box('cameraTools'),
        stage = box('studioStage'),
        preview = box('contactPrint')
      let overflow = 0
      for (const id of [
        'studio',
        'studioStage',
        'cameraTools',
        'takePhoto',
        'returnWorld',
        'studioTitle',
        'cameraGuide',
        'contactPrint',
      ]) {
        const b = box(id)
        overflow = Math.max(overflow, -b.x, -b.y, b.right - innerWidth, b.bottom - innerHeight)
      }
      const touchable = ['takePhoto', 'returnWorld'].every((id) => {
        const r = box(id)
        return get(id).contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      })
      const toolsOverflow = get('cameraTools').scrollWidth - get('cameraTools').clientWidth
      const headerOverflow = get('studioHeader').scrollWidth - get('studioHeader').clientWidth
      const m = get('contactPrint').getContext('2d')
      return {
        overflow,
        toolsOverflow,
        headerOverflow,
        touchable,
        frame: [preview.width, preview.height],
        lens: get('focalOut').textContent,
        before: get('filmCounter').textContent,
        t: check.p.now,
        where: [check.p.x, check.p.y, check.p.z],
        shift: check.camera.rotation.y,
        focus: get('focusOut').textContent,
      }
    })
    console.log(label, JSON.stringify(state))
    await page.screenshot({ path: out + '/' + label + '.jpg', quality: 92 })
    assert(state.overflow <= 0.73 && state.toolsOverflow < 3 && state.headerOverflow < 1 && state.touchable)
    return state
  }
  await page.keyboard.press('t')
  await tap('composePhoto')
  const start = await take('phone')
  let b = await page.locator('#contactPrint').boundingBox()
  const cx = b.x + b.width / 2,
    cy = b.y + b.height / 2
  const touch = (type, points) => gesture.send('Input.dispatchTouchEvent', { type, touchPoints: points })
  for (let [type, d] of [
    ['touchStart', 32],
    ['touchMove', 76],
    ['touchEnd', 0],
  ])
    await touch(
      type,
      d
        ? [
            { x: cx - d, y: cy, id: 1 },
            { x: cx + d, y: cy, id: 2 },
          ]
        : [],
    )
  const zoom = await take('pinch')
  assert(parseInt(zoom.lens) > 1.5 * parseInt(start.lens))
  await touch('touchStart', [{ x: cx, y: cy, id: 1 }])
  await touch('touchMove', [{ x: cx + 62, y: cy - 18, id: 1 }])
  await touch('touchEnd', [])
  const pan = await take('drag')
  assert(Math.abs(pan.shift - zoom.shift) > 0.018)
  await page.touchscreen.tap(cx, cy + 31)
  await ready()
  await tap('studioReset')
  const reset = await take('restored')
  assert.equal(reset.lens, start.lens)
  await page.locator('#filmFormat').selectOption({ index: 5 })
  await page.locator('#filmSize').selectOption('1280')
  await tap('filmGrid')
  await take('vertical')
  const file = page.waitForEvent('download')
  await tap('takePhoto')
  const download = await file
  await download.saveAs(out + '/saved.jpg')
  assert(download.suggestedFilename().includes('720x1280'))
  await ready()
  for (let [width, height] of [
    [844, 390],
    [640, 355],
    [506, 308],
    [320, 590],
    [375, 667],
    [360, 720],
    [744, 1024],
    [1024, 720],
    [620, 488],
    [544, 321],
    [340, 412],
    [279, 595],
    [333, 571],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height])
    await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok))))
    const next = await take('portrait' + width + 'x' + height)
    assert.deepEqual(next.where, start.where)
    assert.equal(next.t, start.t)
  }
  await tap('returnWorld')
  await page.waitForFunction(() => !document.querySelector('#studio').open)
  assert(!errors.length, errors.join('\n'))
  console.log('OK')
} finally {
  await browser.close()
}
