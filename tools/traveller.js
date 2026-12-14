import { layoutIssues } from './fit.js'
import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const root = process.argv[2] || 'dist',
  dest = process.argv[3] || 'qa/hikerUI'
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
  const record = async (initial) => {
    const state = await page.evaluate((initial) => {
      let { p, settings, frame, scene, U } = check
      Object.assign(settings, { hour: 15, scale: initial ? '1' : '.46', weather: 1, fov: 65 })
      frame(performance.now(), undefined, p.now + 0.05)
      const actor = scene.children.find((o) => o.userData.kind === 'traveller')
      const delta = Math.hypot(p.x - U.eye.value.x, p.z - U.eye.value.z, p.y + p.bob - U.eye.value.y)
      return {
        mask: actor?.layers.mask,
        visible: !!(actor?.visible && actor?.layers.isEnabled(0)),
        view: p.footView,
        eye: delta,
        mode: p.mode,
      }
    }, initial)
    assert(!errors.length, errors.join('\n'))
    return state
  }
  const first = await record(true)
  console.log('First person', first)
  // The hiker casts both the broad (layer 1) and close (layer 2)
  // shadows. The full body must stay off the direct camera layer.
  assert.equal(first.mask, (1 << 1) | (1 << 2))
  assert(!first.visible && !first.eye)
  await page.keyboard.press('c')
  const third = await record()
  assert(third.visible && third.eye > 2.4)
  const gait = await page.evaluate(() => {
    const { p, move, keys } = check
    const rows = []
    for (const v of ['KeyQ', null, 'ShiftLeft', 'Space']) {
      keys.add('KeyW')
      if (v) keys.add(v)
      for (let j = 0; j < 61; j++) move(0.011)
      rows.push([p.v, p.hiker.speed, p.hiker.air, p.impact])
      keys.clear()
    }
    return rows
  })
  console.log(gait)
  for (let i = 0; i < 3; i++) assert(Math.abs(gait[i][1] - [1.5, 3.45, 7.8][i]) < 0.18)
  assert(gait.slice(0, 3).every((step) => step[2] < 0.01))
  assert(gait[2][3] >= 4)
  assert(gait[3][2] > 0.953)
  const views = [
    [1280, 768],
    [822, 441],
    [716, 383],
    [568, 320],
    [551, 353],
    [390, 844],
    [375, 667],
    [320, 598],
    [768, 1024],
    [480, 320],
    [360, 312],
  ]
  for (let [i, [width, height]] of views.entries()) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => {
      check.visit(check.places[1])
      check.p.pitch = -0.153
    })
    const pos = await record()
    assert(pos.visible)
    const layout = await page.evaluate(layoutIssues)
    console.log(width, height, layout)
    if (layout.length) issues.push(...layout.map((a) => width + ' ' + a))
    await page.screenshot({ path: dest + '/trail' + i + '.jpg', quality: 91, timeout: 90000 })
  }
  await page.locator('#cockpit').tap()
  const sub = await record()
  assert(!sub.view && !sub.visible && !sub.eye)
  await page.locator('#cockpit').tap()
  assert((await record()).visible)
  for (let i of [3, 9, 10]) {
    await page.evaluate((i) => check.visit(check.places[i]), i)
    const state = await record()
    assert(!state.visible && state.view)
  }
  await page.evaluate(() => check.visit(check.places[0]))
  assert((await record()).visible)
  console.log('Viewport issues', issues)
  assert(!issues.length)
  assert(!errors.length, errors.join('\n'))
  console.log('First- and third-person visibility, walking, jump, input and responsive layout passed')
} finally {
  await browser.close()
}
