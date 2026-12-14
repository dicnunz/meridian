import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { cabins } from '../src/commute.js'
import { C } from '../src/land.js'
import { headAt } from '../src/transit.js'
const root = process.argv[2] || 'dist',
  dest = process.argv[3] || 'qa/lounge-ui'
fs.mkdirSync(dest, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 942, height: 560 }, hasTouch: true })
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
  const tick = () => page.evaluate(() => check.frame(performance.now()))
  const shot = (name) => page.screenshot({ path: dest + '/' + name + '.jpg', quality: 94 })
  const id = (key) => page.locator('#' + key)
  await page.tap('#rail')
  await page.evaluate(() => {
    check.settings.scale = '.49'
    check.settings.hour = 12.56
  })
  await tick()
  assert(await page.evaluate(() => check.p.mode === 'rail'))
  assert(!(await id('elevator').isVisible()))
  await page.keyboard.press('r')
  await tick()
  assert.equal(await id('liftlabel').textContent(), 'Stand up')
  await page.tap('#elevator')
  await tick()
  assert.equal(await id('liftlabel').textContent(), 'Sit · 38')
  await page.keyboard.press('x')
  await tick()
  assert.equal(await id('liftlabel').textContent(), 'Stand up')
  let samples = 0,
    taps = 0,
    people = 0
  for (let chair of cabins.filter((c) => !c.passenger && (!process.env.MERIDIAN_QUICK || c.number === 2))) {
    await page.evaluate(
      ({ spot, head }) => {
        const { p, move } = check
        Object.assign(p.rail, { forward: spot.forward, side: spot.aisle, seated: false, head })
        p.yaw = (p.rail.dir * Math.PI) / 2
        p.pitch = -0.086
        move(1 / 60)
      },
      { spot: chair, head: C * 0.5 - 31 + samples * 1.92 },
    )
    await tick()
    assert.equal(await id('liftlabel').textContent(), 'Sit · ' + String(chair.number + 1).padStart(2, '0'))
    if (samples % 2 === 0) {
      await page.tap('#elevator')
      taps++
    } else await page.keyboard.press('x')
    await tick()
    assert.equal(await id('liftlabel').textContent(), 'Stand up')
    const checkSeat = await page.evaluate(() => {
      const { p, scene } = check
      const passengers = scene.children.filter((ob) => ob.userData.kind === 'citizen' && ob.visible)
      return [
        p.rail.seatNumber,
        Math.abs(p.rail.side),
        passengers.length,
        passengers.every((ob) => Math.hypot(ob.position.x - p.x, ob.position.z - p.z) < 39),
      ]
    })
    assert.equal(checkSeat[0], chair.number)
    assert(Math.abs(checkSeat[1] - Math.abs(chair.side)) < 1e-6)
    assert.equal(checkSeat[2], 17)
    assert(checkSeat[3])
    people += checkSeat[2]
    if (samples % 4 === 0) await shot('seat' + chair.number)
    if (samples % 3) {
      await page.keyboard.press('x')
    } else {
      await page.evaluate(() => {
        check.keys.add('KeyS')
        check.move(1 / 60)
        check.keys.clear()
      })
    }
    const stand = await page.evaluate(() => [check.p.rail.side, check.p.rail.seated])
    assert(Math.abs(stand[0] - chair.aisle) < 0.041 && !stand[1])
    samples++
  }
  for (const [width, height] of [
    [360, 740],
    [393, 852],
    [720, 375],
    [844, 390],
    [1024, 690],
    [1440, 896],
  ]) {
    await page.setViewportSize({ width, height })
    await tick()
    assert(await id('elevator').isVisible())
    const button = await id('elevator').boundingBox()
    assert(
      button.x >= 0 && button.x + button.width <= width + 0.1 && button.y + button.height <= height + 0.1,
    )
    const active = await page.evaluate(() => {
      const node = document.getElementById('elevator')
      const box = node.getBoundingClientRect()
      return node.contains(document.elementFromPoint(box.x + 0.5 * box.width, box.y + 0.5 * box.height))
    })
    assert(active, 'Blocked seat control at ' + width)
    await page.tap('#elevator', { timeout: 12000 })
    await tick()
    assert.equal(await id('liftlabel').textContent(), 'Stand up')
    await shot('seat-' + width)
    await page.tap('#elevator')
  }
  // Restore the actual timetable after moving the carriage across the
  // seam by hand. Flying trains follow headAt() instead of a test position.
  const schedule = await page.evaluate(() => [check.p.x, check.p.rail.dir, check.p.now])
  await page.evaluate(
    (head) => {
      check.p.rail.head = head
      check.move(0.0001)
    },
    headAt(...schedule),
  )
  await tick()
  await page.keyboard.press('f')
  await tick()
  assert(await page.evaluate(() => check.p.mode === 'fly' && !check.p.rail && check.p.cruise?.train))
  const separation = await page.evaluate(() => {
    const { p, scene } = check
    const lead = scene.children.find(
      (x) =>
        x.userData.kind === 'train' &&
        x.visible &&
        Math.abs(x.position.x - p.x) < 95 &&
        Math.abs(x.position.z - p.z) < 2,
    )
    return lead ? Math.abs(lead.position.x - p.x) : -1
  })
  assert(Math.abs(separation - 62.15) < 0.018)
  await shot('pace-flight')
  const track = await page.evaluate(() => {
    const { p, move } = check
    const { dir, line } = p.cruise.train,
      start = p.x
    const C = 2 * 15000 * Math.PI
    let error = 0
    for (let i = 0; i < 72000; i++) {
      move(1 / 60)
      const drift = p.x - start - (dir * 84 * (i + 1)) / 60
      error = Math.max(error, Math.abs(drift - C * Math.round(drift / C)))
    }
    return { dir, line, error }
  })
  assert(track.error < 0.001)
  await page.tap('#rail')
  assert(
    await page.evaluate(
      ({ dir, line }) => check.p.mode === 'rail' && check.p.rail.dir === dir && check.p.rail.line === line,
      track,
    ),
  )
  await page.tap('#fly')
  await page.evaluate(() => {
    check.keys.add('KeyW')
    check.move(1 / 60)
    check.keys.clear()
  })
  assert(await page.evaluate(() => check.p.mode === 'fly' && !check.p.cruise))
  assert.deepEqual(errors, [])
  console.log({ samples, taps, people, track, errors })
} finally {
  await browser.close()
}
