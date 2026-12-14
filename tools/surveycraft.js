import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const [root = 'dist', out = 'qa/flight-layouts'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 880, height: 550 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const key = (code) => page.keyboard.press('Key' + code)
  const frame = () =>
    page.evaluate(() => {
      check.settings.scale = '.46'
      check.frame(performance.now(), undefined, 9)
    })
  const shot = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  const pose = () =>
    page.evaluate(() => {
      const { p } = check
      return [p.x, p.z, p.yaw, p.pitch, p.mode, p.deck?.id]
    })
  const outside = () =>
    page.evaluate(() => {
      const { p } = check,
        o = p.pod
      return [o.x, o.y, o.z, p.yaw, p.pitch, o.clearance, o.cabin, !!p.cruise]
    })
  const tick = (n, buttons = []) =>
    page.evaluate(
      ({ n, buttons }) => {
        const { move, keys } = check
        keys.clear()
        for (let button of buttons) keys.add(button)
        for (let j = 0; j < n; j++) move(1 / 70)
        keys.clear()
      },
      { n, buttons },
    )
  await key('B')
  await frame()
  const start = await pose()
  await key('O')
  await frame()
  let q0 = await outside()
  assert(q0[5] > 34 && !q0[6] && !q0[7])
  await key('R')
  await tick(703)
  const q1 = await outside()
  assert(q1[7] && Math.hypot(q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]) > 13)
  await tick(140, ['KeyW', 'ShiftLeft', 'KeyA'])
  const q2 = await outside()
  assert(!q2[7] && Math.abs(q2[0] - q1[0]) > 5)
  await tick(140, ['KeyE', 'ArrowRight'])
  await key('C')
  const before = await outside()
  assert(before[6] && Math.abs(before[3] - q2[3]) > 0.7)
  await frame()
  await page.tap('#atlasBtn')
  await page.tap('#save')
  await page.keyboard.press('Escape')
  await key('X')
  await frame()
  assert.deepEqual(await pose(), start)
  await page.tap('#atlasBtn')
  await page.tap('#recall')
  await frame()
  assert.deepEqual((await outside()).slice(0, 5), before.slice(0, 5))
  assert((await outside())[6])
  await page.tap('#elevator')
  assert.deepEqual(await pose(), start)
  await page.evaluate(() => check.visit(check.places[10]))
  await frame()
  const deck = await pose()
  await key('O')
  await key('O')
  await frame()
  assert.deepEqual(await pose(), deck)
  await page.tap('#atlasBtn')
  const button = page.locator('#destinations button').nth(13)
  await button.tap()
  assert.equal(await page.innerText('#target'), 'Cabin view')
  await shot('select')
  await page.tap('#target')
  await frame()
  assert((await outside())[6])
  for (const [width, height] of [
    [1440, 810],
    [1030, 645],
    [918, 546],
    [740, 1080],
    [844, 390],
    [668, 375],
    [414, 895],
    [390, 844],
    [320, 570],
  ]) {
    await page.setViewportSize({ width, height })
    for (let cabin of [true, false]) {
      await page.evaluate((cabin) => (check.p.pod.cabin = cabin), cabin)
      await frame()
      const bounds = await page.evaluate(() => {
        const ids = ['audio', 'tune', 'full', 'cockpit', 'elevator', 'cruise', 'atlasBtn', 'helpBtn']
        const nodes = ids.map((id) => document.getElementById(id).getBoundingClientRect())
        let issues = []
        for (let [i, a] of nodes.entries()) {
          if (
            a.x < -0.5 ||
            a.y < -0.5 ||
            a.right > innerWidth + 0.5 ||
            a.bottom > innerHeight + 0.5 ||
            a.width < 16 ||
            a.height < 15
          )
            issues.push(ids[i])
          for (let [j, b] of nodes.entries()) {
            if (
              j > i &&
              a.right > b.left + 0.5 &&
              a.bottom > b.top + 0.5 &&
              b.right > a.left + 0.5 &&
              b.bottom > a.top + 0.5
            )
              issues.push(ids[i] + ' / ' + ids[j])
          }
        }
        return issues
      })
      console.log(width, height, cabin ? 'inside' : 'outside', bounds)
      await shot((cabin ? 'in' : 'out') + width)
      assert.deepEqual(bounds, [])
    }
  }
  await page.tap('#cockpit')
  await frame()
  assert((await outside())[6])
  await page.tap('#cruise')
  assert((await outside())[7])
  await page.tap('#elevator')
  await frame()
  assert.deepEqual(await pose(), deck)
  assert.deepEqual(errors, [])
  console.log('Orbital cruise, steering, both cameras, map, recall, controls and return checks passed.')
} finally {
  await browser.close()
}
