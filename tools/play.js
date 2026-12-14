import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
const browser = await chromium.launch(launchOptions())
const [input = 'dist', output = 'inningUI'] = process.argv.slice(2)
const out = 'qa/' + output
mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 806, height: 510 }, hasTouch: true })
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
  await page.evaluate(() => {
    const { visit, places, p, frame, settings, move } = check
    settings.scale = '.44'
    settings.hour = 12.35
    visit(places[11])
    check.show = () => frame(performance.now(), undefined, p.now)
    check.step = (time) => {
      while (time > 0) {
        const dt = Math.min(1 / 90, time)
        move(dt)
        time -= dt
      }
    }
    check.show()
  })
  assert(await page.isVisible('#elevator'))
  await page.keyboard.press('KeyB')
  await page.keyboard.press('KeyX')
  await page.evaluate(() => {
    check.step(0.6)
    check.show()
  })
  assert(await page.isVisible('#ballHud'))
  assert.equal(await page.textContent('#turnNo'), '01 / 10')
  for (let [width, height] of [
    [1024, 650],
    [810, 509],
    [680, 350],
    [609, 375],
    [390, 844],
    [360, 652],
    [320, 570],
    [854, 390],
  ]) {
    await page.setViewportSize({ width, height })
    let results = await page.evaluate(() => {
      check.show()
      const rect = (q) => document.querySelector(q).getBoundingClientRect()
      const controls = ['#scoreStrip', '#followBall', '#derbyExit', '#hitting', '#audio', '#tune', '#full']
      let issues = []
      controls.forEach((id, k) => {
        const a = rect(id)
        if (!a.width) return
        if (a.left < -0.01 || a.right > innerWidth + 0.01 || a.top < -0.01 || a.bottom > innerHeight + 0.01)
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
    await snap('bat' + width)
    console.log(width, height, results)
    errors.push(...results)
  }
  await page.tap('#followBall')
  assert(await page.evaluate(() => check.p.derby.follow))
  await page.tap('#followBall')
  await page.evaluate(() => {
    const { step, p } = check
    step(p.derby.duration - p.derby.time - 0.137)
    check.show()
  })
  assert.equal(await page.textContent('#callout'), 'Now')
  await page.tap('#swing')
  let first = await page.evaluate(() => {
    const { step, p, show } = check
    step(0.5)
    show()
    const a = p.derby
    if (a.stage !== 'flight') return a.stage
    step(5.4)
    show()
    return { result: a.result, score: a.homers, first: a.distance }
  })
  console.log(first)
  assert.equal(first.result, 'Home run')
  assert.equal(first.score, 1)
  await snap('home')
  const final = await page.evaluate(() => {
    const { p, step, show } = check
    for (let k = 1; k < 10; k++) {
      const a = p.derby
      let n = 0
      while (a.stage === 'result' && n++ < 500) step(0.015)
      if (a.stage !== 'pitch') return [a.stage, k]
      step(a.duration - a.time - 0.137)
      if (k !== 4) document.getElementById('swing').click()
      for (let i = 0; i < 842 && a.stage !== 'result'; i++) step(0.014)
      show()
    }
    step(2.14)
    show()
    return [
      p.derby.stage,
      p.derby.homers,
      p.derby.hits,
      p.derby.pitches,
      localStorage.getItem('meridian.field.1'),
    ]
  })
  console.log(final)
  assert.deepEqual(final.slice(0, 4), ['done', 9, 9, 10])
  assert(JSON.parse(final[4]).best > 112)
  await snap('final')
  await page.keyboard.press('Space')
  assert.equal(await page.evaluate(() => check.p.derby.pitches), 0)
  await page.keyboard.press('KeyC')
  assert(await page.evaluate(() => check.p.derby.follow))
  await page.keyboard.press('KeyX')
  assert(await page.evaluate(() => !check.p.derby && check.p.mode === 'walk'))
  await page.evaluate(() => {
    const { p, landAt, show, move } = check
    landAt(-4287, -19321, Math.PI, -0.1)
    show()
    move(1 / 90)
    show()
  })
  await snap('tier')
  assert(await page.evaluate(() => check.p.y > 100 && Math.abs(check.p.y - check.U.eye.value.y) < 0.07))
  assert.deepEqual(errors, [])
  console.log('Practice, timed swing, chase, scores, plays, replay, exit and grandstand verified')
} finally {
  await browser.close()
}
