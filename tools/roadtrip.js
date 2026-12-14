import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/roadtrip'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = [],
  fitFailures = []
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 630 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 700))
  })
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 93 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const paint = async (scale) =>
    page.evaluate((scale) => {
      check.settings.scale = scale
      check.frame(performance.now(), undefined, check.p.now)
      const { p } = check
      const g = p.cruise?.guide
      return {
        v: p.v,
        heading: p.heading,
        pitch: p.pitch,
        mode: p.mode,
        id: g?.index,
        turn: g?.turning,
        gap: g?.gap,
        features: g?.schedule.legs.length,
        parked: g?.parked,
        text: document.querySelector('#bearing').textContent,
      }
    }, scale || '.48')
  const plan = async (i) => {
    await click('atlasBtn')
    await page.locator('#destinations button').nth(i).click()
  }
  const phase = async (name, index = 0) =>
    page.evaluate(
      ([name, index]) => {
        const { p, keys, move } = check
        keys.add('ShiftLeft')
        let steps = 0
        while (steps < 288000) {
          const g = p.cruise?.guide
          if (!g) throw Error('Lost route near ' + name)
          if (
            g.index === index &&
            ((name === 'approaching' && g.gap < 86 && Math.floor(p.now * 2.72) % 2) ||
              (name === 'turn' && g.turning && g.theta > 0.66) ||
              (name === 'after' && g.gap < g.leg.length - 150) ||
              (name === 'parked' && g.parked))
          )
            break
          move(0.014)
          steps++
        }
        keys.clear()
        if (steps >= 288000)
          throw Error('Timeout approaching ' + name + ' ' + JSON.stringify(p.cruise.guide))
        return { steps, trip: p.trip, time: p.now }
      },
      [name, index],
    )
  await plan(8)
  assert(!(await page.isDisabled('#roadTrip')))
  console.log('Route', await page.textContent('#survey'))
  await snap('itinerary')
  await click('findChoice')
  await snap('approach')
  await click('roadTrip')
  const first = await paint('.75')
  console.log(first)
  assert.equal(first.mode, 'drive')
  assert.equal(first.features, 3)
  assert(first.text.includes('Turn right'))
  await press('b')
  console.log(await phase('approaching'))
  await paint('1')
  await snap('windshield')
  for (const [width, height] of [
    [1152, 700],
    [844, 390],
    [707, 320],
    [592, 324],
    [499, 816],
    [390, 844],
    [350, 724],
    [320, 569],
    [300, 521],
  ]) {
    await page.setViewportSize({ width, height })
    await paint('.34')
    await snap('route-' + width)
    const layout = await page.evaluate(() => {
      const r = (id) => document.getElementById(id).getBoundingClientRect()
      const b = r('bearing'),
        s = r('speed'),
        a = r('audio')
      return {
        x: b.left,
        y: b.top,
        w: b.width,
        h: b.height,
        margin: innerWidth - b.right,
        above: a.bottom <= b.top || a.left >= b.right || a.right <= b.left,
        speed: s.width === 0 || s.left >= b.right || s.top >= b.bottom || s.bottom <= b.top,
        clip:
          document.querySelector('#bearing').scrollWidth - document.querySelector('#bearing').clientWidth,
      }
    })
    console.log(width, layout)
    if (!(layout.x >= 0 && layout.margin >= 0 && layout.above && layout.speed && layout.clip <= 1))
      fitFailures.push({ width, layout })
  }
  await page.setViewportSize({ width: 1080, height: 630 })
  await press('c')
  await press('c')
  await press('c')
  await paint('1')
  await snap('brake')
  console.log(await phase('turn'))
  const turn = await paint('.74')
  assert(turn.turn)
  await snap('crossing')
  console.log(await phase('after', 1))
  const after = await paint()
  assert(after.text.includes('Turn left'))
  console.log(await phase('turn', 1))
  await paint('.74')
  await snap('second')
  console.log(await phase('parked', 2))
  const finish = await paint()
  console.log(finish)
  assert(finish.parked && finish.v === 0 && finish.text.includes('Marigold'))
  await snap('parked')
  await press('g')
  assert.equal((await paint()).mode, 'walk')
  await plan(1)
  await click('roadTrip')
  await paint()
  assert(await page.evaluate(() => !!check.p.cruise?.guide))
  await page.evaluate(() => {
    check.keys.add('KeyA')
    check.move(0.01)
    check.keys.clear()
  })
  assert.equal((await paint()).gap, undefined)
  await click('bearing')
  await paint()
  assert(await page.isHidden('#bearing'))
  await plan(13)
  assert(await page.isDisabled('#roadTrip'))
  await page.locator('#destinations button').nth(9).click()
  assert(await page.isDisabled('#roadTrip'))
  assert.deepEqual(errors, [])
  assert.deepEqual(fitFailures, [])
  console.log('Passed route, display, steering takeover, walking arrival and request limits')
} finally {
  await browser.close()
}
