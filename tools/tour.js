import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { onDeck, helios, gallery } from '../src/decks.js'
import { openWater } from '../src/sailing.js'
import { setHeightMap } from '../src/land.js'
import { separation } from '../src/orbit.js'
const root = process.argv[2] || 'dist',
  dest = process.argv[3] || 'qa/guided'
setHeightMap(fs.readFileSync(process.argv[4] || '/tmp/heights'))
fs.mkdirSync(dest, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 900))
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  await page.keyboard.press('j')
  await page.keyboard.press('Space')
  const id = (key) => page.locator('#' + key)
  const title = () => id('shot').textContent()
  assert.equal(await title(), 'Haven Ridge')
  await page.keyboard.press('ArrowLeft')
  assert.equal(await title(), 'The long dusk')
  await page.tap('#tourNext')
  assert.equal(await title(), 'Haven Ridge')
  await page.keyboard.press('ArrowRight')
  assert.equal(await title(), 'West pasture')
  await page.tap('#tourPrev')
  assert.equal(await title(), 'Haven Ridge')
  await page.tap('#tourPlay')
  assert.equal(await id('tourPlay').getAttribute('aria-label'), 'Pause')
  await page.evaluate(() => {
    const slider = document.querySelector('#scrub')
    slider.value = String(check.duration - 7.3)
    slider.dispatchEvent(new Event('input'))
  })
  assert.equal(await title(), 'Meridian orbit')
  assert.equal(await id('tourPlay').getAttribute('aria-label'), 'Play')
  for (const [width, height] of [
    [1024, 576],
    [390, 844],
    [844, 390],
    [320, 539],
    [688, 340],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => {
      check.settings.scale = '.68'
      check.frame(performance.now())
    })
    await page.screenshot({ path: dest + '/bar' + width + '.jpg', quality: 91 })
    assert.equal(
      await page.evaluate(() =>
        [...document.querySelectorAll('#tourbar button,#scrub,#shot')].every((el) => {
          const r = el.getBoundingClientRect()
          return (
            r.left >= 0 &&
            r.right <= innerWidth + 1 &&
            r.top >= 0 &&
            r.bottom <= innerHeight + 1 &&
            r.width > 0
          )
        }),
      ),
      true,
    )
  }
  await page.tap('#take')
  assert.equal(await page.evaluate(() => !!check.p.pod), true)
  await page.setViewportSize({ width: 720, height: 405 })
  const n = await page.evaluate(() => {
    check.settings.scale = '.33'
    return check.duration / check.span
  })
  let count = 0
  const hazards = []
  for (let i = 0; i < n; i++) {
    const result = await page.evaluate((i) => {
      const { p, tour, span, settings, seekTour, frame, blocked, finishTour, keys, move } = check
      tour()
      document.querySelector('#tourPlay').click()
      seekTour((i + 0.5) * span)
      frame(performance.now())
      const title = document.querySelector('#shot').textContent
      const points = []
      for (let j = 0; j < 41; j++) {
        seekTour((i + j * 0.02498) * span)
        const hit = p.mode === 'walk' && !p.deck && blocked(p.x, p.y, p.z)
        points.push([p.x, p.y, p.z, p.yaw, p.pitch, p.mode, p.deck?.id, hit, p.pod])
      }
      seekTour((i + 0.5) * span)
      const start = [p.x, p.y, p.z, p.mode]
      finishTour()
      keys.add('KeyW')
      for (let j = 0; j < 24; j++) move(1 / 60)
      keys.clear()
      const end = [p.x, p.y, p.z, p.mode]
      return { title, points, start, end }
    }, i)
    const { title, points, start, end } = result
    let blocked = 0
    for (const [x, y, z, yaw, pitch, mode, deck, hit, pod] of points) {
      assert([x, y, z, yaw, pitch].every(Number.isFinite))
      if (deck) assert(onDeck(deck === 'helios' ? helios : gallery, x, z), title + ' outside platform')
      if (mode === 'boat') assert(openWater(x, z), title + ' outside channel')
      if (pod) assert(separation(pod.x, pod.y, pod.z) > 0.177, title + ' flight clearance')
      if (hit) blocked++
      count++
    }
    assert(end.slice(0, 3).every(Number.isFinite))
    assert.equal(start[3], end[3])
    const travel = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2])
    console.log(i, title, end[3], travel.toFixed(2), blocked)
    if (blocked) hazards.push([title, blocked])
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(hazards, [])
  console.log(
    count,
    'pose samples, takeover at each midpoint, playback controls and responsive layout verified',
  )
} finally {
  await browser.close()
}
