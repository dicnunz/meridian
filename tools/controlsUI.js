import { strict as assert } from 'node:assert'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
const [root = 'dist', out = 'qa/controlsUI'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 630 } })
  page.setDefaultTimeout(360000)
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(-640))
      errors.push(m.text().slice(0, 720))
    }
  })
  const local = await oneFile(page, root + '/index.html')
  await page.goto(local.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const el = (id) => page.locator('#' + id)
  const click = (id) => el(id).click()
  await click('tune')
  await el('viewOptions').locator('summary').click()
  await el('lookRate').press('End')
  await el('turnFeel').selectOption('pan')
  await el('headStep').selectOption('quiet')
  await el('stickFloor').press('Home')
  await el('invertView').check()
  assert.equal(await el('lookValue').textContent(), '220%')
  assert.equal(await el('stickValue').textContent(), '4%')
  for (const [w, h] of [
    [1024, 630],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    const state = await page.evaluate(() => {
      const e = document.querySelector('#viewOptions')
      e.scrollIntoView({ block: 'center' })
      const { width, left, right } = e.getBoundingClientRect()
      const overflow = []
      for (const child of e.querySelectorAll('input,button,select,output')) {
        const r = child.getBoundingClientRect()
        if (r.left < left - 1 || r.right > right + 1 || r.width < 10)
          overflow.push([child.id, r.left, r.width, left, right])
      }
      return { width, overflow }
    })
    await page.screenshot({ path: out + '/camera' + w + '.jpg', quality: 94 })
    assert.deepEqual(state.overflow, [])
  }
  await page.setViewportSize({ width: 1024, height: 630 })
  await page.keyboard.press('Escape')
  await el('menu').waitFor({ state: 'hidden' })
  const angles = async () => page.evaluate(() => [check.p.yaw, check.p.pitch, check.p.zoom])
  const [x, y] = await angles()
  await page.mouse.move(512, 355)
  await page.mouse.down()
  await page.mouse.move(552, 375, { steps: 5 })
  await page.mouse.up()
  const [u, v] = await angles()
  assert(Math.abs(u - x - 40 * 0.003 * 2.2) < 0.0001, 'yaw ' + [u, x])
  assert(Math.abs(v - y - 20 * 0.003 * 2.2) < 0.0001, 'pitch ' + [v, y])
  await page.mouse.wheel(0, -270)
  await page.waitForFunction(() => check.p.zoom > 1)
  const initial = (await angles())[2]
  assert(initial < 1.25)
  await page.keyboard.down('ArrowLeft')
  const early = await page.evaluate(() => {
    const { p, move } = check
    move(0.012)
    return p.yaw
  })
  await page.keyboard.up('ArrowLeft')
  const [last, final, bob, accumulated] = await page.evaluate(() => {
    const { move, p, keys } = check
    keys.add('KeyW')
    let bob = 0,
      integral = 0
    for (let i = 0; i < 135; i++) {
      if (i > 32) keys.clear()
      const prev = p.yaw,
        zoom = p.zoom
      move(1 / 90)
      integral += (prev - p.yaw) * zoom
      bob = Math.max(bob, Math.abs(p.bob - p.stepOffset))
    }
    return [p.yaw, p.zoom, bob, integral]
  })
  assert(Math.abs(final - Math.exp(0.0013 * 270)) < 0.0001, 'zoom ' + [initial, final])
  assert(
    Math.abs(accumulated + (u - early) * initial - 0.012 * 490 * 0.003 * 2.2) < 1e-6,
    'integrated yaw ' + [u, last],
  )
  assert(early < u && early > last && early - last > (u - last) * 0.85)
  assert(bob < 1e-6, 'still head ' + bob)
  await click('tune')
  await click('restoreView')
  assert.equal(await el('turnFeel').inputValue(), 'ease')
  assert.equal(await el('headStep').inputValue(), 'full')
  assert.equal(await el('lookRate').inputValue(), '100')
  assert.equal(await el('invertView').isChecked(), false)
  await page.keyboard.press('Escape')
  const sway = await page.evaluate(() => {
    const { settings, p, keys, move, frame } = check
    settings.scale = '.55'
    let bob = 0
    keys.add('KeyW')
    for (let i = 0; i < 120; i++) {
      move(0.01)
      bob = Math.max(bob, Math.abs(p.bob - p.stepOffset))
    }
    keys.clear()
    frame(performance.now(), undefined, 4)
    return bob
  })
  assert(sway > 0.009, 'restored ' + sway)
  await page.screenshot({ path: out + '/walk.jpg', quality: 94 })
  assert.deepEqual(errors, [])
  assert.deepEqual(local.requests, [local.root])
  console.log({ initial, final, bob, sway, early, last, yaw: u, pitch: v, errors })
} finally {
  await browser.close()
}
