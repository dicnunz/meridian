import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

const [input = 'dist', out = 'qa/matchUI'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const errors = []
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 962, height: 588 }, hasTouch: true })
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
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 })
  const show = () => page.evaluate(() => check.show())
  const base = await page.evaluate(() => {
    const { visit, places, p, frame, settings, move } = check
    settings.scale = '.52'
    settings.hour = 15
    visit(places.find((q) => q.name === 'Aurora Courts'))
    check.show = () => frame(performance.now(), undefined, p.now)
    check.step = (time) => {
      while (time > 0) {
        const dt = Math.min(1 / 90, time)
        move(dt)
        time -= dt
      }
    }
    check.waitForShot = () => {
      const a = p.match
      let deadline = 950
      while (deadline-- > 0) {
        if (!['rally', 'serve'].includes(a.phase)) break
        if (a.flight?.sign < 0 && a.swing === null && a.flight.hit - a.timer < 0.098) return true
        move(1 / 90)
      }
      return false
    }
    check.show()
    return [p.x, p.z, p.pitch, p.yaw, p.zoom]
  })
  assert(await page.isVisible('#elevator'))
  assert.match(await page.textContent('#liftlabel'), /tennis/i)
  await page.keyboard.press('KeyB')
  await page.keyboard.press('KeyX')
  await show()
  assert(await page.isVisible('#courtHUD'))
  assert.equal(await page.textContent('#courtStatus'), 'Your serve')
  const pad = await page.locator('#rallyPad').boundingBox()
  await page.touchscreen.tap(pad.x + pad.width * 0.778, pad.y + 14)
  assert(await page.evaluate(() => check.p.match.aim > 0.5 && check.p.match.intent > 0.51))
  await page.keyboard.down('a')
  await page.evaluate(() => check.step(0.25))
  await page.keyboard.up('a')
  assert(await page.evaluate(() => check.p.match.aim < 0.11))
  await page.tap('#stroke')
  assert(await page.evaluate(() => check.waitForShot()))
  await show()
  assert.equal(await page.textContent('#courtStatus'), 'Hit now')
  for (const [width, height] of [
    [1024, 650],
    [810, 504],
    [715, 413],
    [680, 350],
    [609, 375],
    [460, 594],
    [429, 926],
    [390, 844],
    [360, 652],
    [320, 570],
    [854, 390],
  ]) {
    await page.setViewportSize({ width, height })
    const issues = await page.evaluate(() => {
      check.show()
      const controls = ['#courtScore', '#courtHint', '#endMatch', '#stroke', '#rallyPad', '#matchBall']
      const rect = (q) => document.querySelector(q).getBoundingClientRect()
      const issues = []
      controls.forEach((id, k) => {
        const a = rect(id)
        if (
          !a.width ||
          a.left < -0.01 ||
          a.right > innerWidth + 0.01 ||
          a.top < -0.01 ||
          a.bottom > innerHeight + 0.01
        )
          issues.push(id + ' clipped')
        for (const q of controls.slice(k + 1)) {
          const b = rect(q)
          if (!b.width) continue
          if (
            Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) &&
            Math.min(a.right, b.right) > Math.max(a.left, b.left)
          )
            issues.push([id, q])
        }
      })
      return issues
    })
    await snap('court' + width)
    console.log(width, height, issues)
    errors.push(...issues)
  }
  await page.keyboard.press('Space')
  assert(await page.evaluate(() => Math.abs(check.p.match.swing) < 0.012))
  const result = await page.evaluate(() => {
    const { step, p, waitForShot, show, keys } = check
    const a = p.match
    for (let k = 0; k < 223 && a.phase !== 'finish'; k++) {
      if (a.phase === 'point') {
        step(2.15)
        continue
      }
      if (a.phase === 'ready') document.getElementById('stroke').click()
      if (a.flight?.sign > 0 || a.phase === 'serve' || a.swing !== null) step(0.21)
      const side = a.players[1].z > 0 ? 'KeyA' : 'KeyD'
      keys.add(side)
      keys.add('KeyW')
      const hit = waitForShot()
      keys.clear()
      if (hit) document.getElementById('stroke').click()
    }
    step(0.814)
    show()
    return [a.phase, a.score, a.best]
  })
  console.log(result)
  assert(result[0] === 'finish' && result[1][0] >= 5 && result[2] >= 3)
  await snap('final')
  await page.tap('#stroke')
  await show()
  assert.equal(await page.textContent('#leftScore'), '0')
  await page.tap('#endMatch')
  await show()
  assert.deepEqual(
    base,
    await page.evaluate(() => {
      const { p } = check
      return [p.x, p.z, p.pitch, p.yaw, p.zoom]
    }),
  )
  assert(!(await page.isVisible('#courtHUD')))
  await page.tap('#elevator')
  await show()
  await page.keyboard.press('KeyX')
  await show()
  assert(await page.evaluate(() => check.p.mode === 'walk' && !check.p.match))
  assert.deepEqual(errors, [])
  console.log('Court, aim, shot, full match, score, replay, keyboard and touch exit passed')
} finally {
  await browser.close()
}
