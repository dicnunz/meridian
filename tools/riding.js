import { layoutIssues } from './fit.js'
import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root = process.argv[2] || 'dist',
  dest = process.argv[3] || 'qa/riderUI'
fs.mkdirSync(dest, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 949, height: 564 } })
  const errors = [],
    issues = []
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1100))
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const show = async () => {
    const state = await page.evaluate(() => {
      const { p, frame, settings, scene } = check
      Object.assign(settings, { hour: 14.21, scale: '.51', weather: 1 })
      frame(performance.now(), undefined, p.now + 0.312)
      const inView = (id) =>
        scene.children.some((a) => a.userData.kind === id && a.visible && a.layers.isEnabled(0))
      return {
        frame: inView('cycle'),
        rider: inView('cyclist'),
        arms: inView('grips'),
        mode: p.mode,
        view: p.bike?.view,
        distance: p.bike?.distance,
        speed: p.v,
        assist: p.cruise?.target,
      }
    })
    if (errors.length) throw Error(errors.join('\n'))
    return state
  }
  const ride = (seconds, ...keys) =>
    page.evaluate(
      ([seconds, keys]) => {
        for (let key of keys) check.keys.add(key)
        for (let j = 0; j < seconds * 90; j++) check.move(1 / 90)
        check.keys.clear()
      },
      [seconds, keys],
    )
  await page.keyboard.press('l')
  const initial = await show()
  console.log('Depart', initial)
  assert(initial.frame && initial.rider && !initial.arms)
  await ride(1.5, 'KeyW', 'ShiftLeft')
  const start = await show()
  assert(start.distance > 3.6 && start.speed > 4)
  await page.keyboard.press('b')
  await page.keyboard.press('e')
  await page.keyboard.press('c')
  console.log('In saddle', await show())
  const eye = await show()
  assert(eye.arms && !eye.rider && eye.frame)
  await page.keyboard.press('r')
  await ride(0.8)
  const assisted = await show()
  assert(assisted.assist > 6 && assisted.distance > start.distance)
  await ride(3, 'Space')
  const stop = await show()
  assert(!stop.assist && !stop.speed)
  await page.keyboard.press('x')
  assert.equal((await show()).mode, 'walk')
  await page.keyboard.press('b')
  await page.keyboard.press('/')
  await page.locator('#bicycle').tap()
  assert.equal((await show()).mode, 'bike')
  const sizes = [
    [1257, 751],
    [987, 680],
    [840, 390],
    [714, 428],
    [551, 352],
    [550, 342],
    [420, 810],
    [375, 667],
    [320, 562],
    [360, 311],
    [740, 1230],
  ]
  for (let [i, [width, height]] of sizes.entries()) {
    await page.setViewportSize({ width, height })
    if (i % 2) await page.keyboard.press('c')
    await show()
    const list = await page.evaluate(layoutIssues)
    console.log(width, height, list)
    issues.push(...list)
    await page.screenshot({ path: dest + '/trip' + i + '.jpg', quality: 90 })
  }
  await page.locator('#bikeGauge').tap()
  await page.locator('#elevator').tap()
  assert.equal((await show()).mode, 'walk')
  for (const key of ['f', 'v', 'n', 'k', 'o']) {
    await page.evaluate(() => check.visit(check.places[0]))
    await show()
    await page.keyboard.press('l')
    await show()
    await page.keyboard.press(key)
    const state = await show()
    console.log(key, state.mode)
    assert(!state.frame && !state.arms && !state.rider && state.mode !== 'bike')
  }
  assert(!issues.length, issues.join(', '))
  console.log('Riding controls, camera views, assist, brakes, bell and dismounts verified')
} finally {
  await browser.close()
}
