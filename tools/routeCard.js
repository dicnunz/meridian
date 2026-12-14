// Follow the printed flight cues, including coasting, discrete taps, the
// coordinate change at the seam, and the swim saved via the real map UI.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'

const [root = 'dist', out = 'qa/card-flight'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const results = [],
  errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(360000)
  const file = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 500))
  })
  await page.goto(file.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const press = (key) => page.keyboard.press(key)
  const down = (key) => page.keyboard.down(key)
  const up = (key) => page.keyboard.up(key)
  async function home() {
    await press('m')
    await page.locator('#destinations > *').first().click()
    await page.locator('#travel').click()
    await page.locator('#menu').waitFor({ state: 'hidden' })
  }
  await home()
  await press('f')
  await press('t')
  await page.locator('#instruments').selectOption('on')
  await page.locator('#quality').selectOption('.75')
  await press('Escape')
  await page.locator('#menu').waitFor({ state: 'hidden' })
  const picture = async (name) => {
    const reading = await page.evaluate(() => {
      const { frame, p, renderer } = check
      frame(performance.now(), undefined, p.now)
      const gl = renderer.getContext()
      const el = (id) => document.getElementById(id)
      const { x, y, z, mode, yaw, wet } = p
      return {
        mode,
        wet,
        x,
        y,
        z,
        yaw,
        compass: Math.round((yaw * 180) / Math.PI),
        coords: el('coords').textContent,
        height: el('alt').textContent,
        place: el('place').textContent,
        shown: el('horizon').getBoundingClientRect().height > 0,
        error: gl.getError(),
        lost: gl.isContextLost(),
      }
    })
    console.log(name, reading.mode, reading.place, reading.height, reading.coords, reading.wet)
    results.push({ name, ...reading })
    assert(!reading.error && !reading.lost)
    assert.deepEqual(errors, [])
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
    fs.writeFileSync(out + '/stages.json', JSON.stringify(results, null, 2))
    return reading
  }
  const step = (limit, axis = '', threshold = 0, upward = true) =>
    page.evaluate(
      ({ limit, axis, threshold, upward }) => {
        let n = 0
        while (n < limit && (!axis || (upward ? check.p[axis] < threshold : check.p[axis] > threshold))) {
          check.move(1 / 120)
          n++
        }
        if (axis && n === limit) throw Error('Missed ' + axis + ' target ' + threshold)
        return check.p.x
      },
      { limit, axis, threshold, upward },
    )
  const tap = async (key, n) => {
    await down(key)
    await step(n)
    await up(key)
  }
  await tap('ArrowRight', 10)
  const north = await picture('01-north')
  assert(north.mode === 'fly' && north.shown && Math.abs(north.compass) === 0)
  await down('Shift')
  await down('e')
  await step(3000, 'y', 13315)
  await up('e')
  await up('Shift')
  await tap('ArrowDown', 81)
  await step(240)
  const high = await picture('02-up')
  assert(Math.abs(high.y - 13500) < 20)
  await down('Shift')
  await down('d')
  await step(1200, 'x', 40000)
  await up('Shift')
  await picture('03-slow')
  await step(2400, 'x', 46000)
  await up('d')
  let x = await step(180)
  await picture('04-drift')
  let taps = 0
  while (x > 0 && taps < 20) {
    await tap('d', 10)
    x = await step(90)
    taps++
  }
  await step(120)
  const opposite = await picture('05-change')
  assert(opposite.x < 0 && Math.abs(opposite.x + 47117.79) < 150 && Math.abs(opposite.z + 25180) < 40)
  await down('Shift')
  await down('q')
  await step(3000, 'y', 1000, false)
  await up('Shift')
  await picture('06-coast')
  await step(1800)
  await up('q')
  await tap('ArrowUp', 97)
  await step(120)
  const shore = await picture('07-lake')
  assert(shore.y < 3)
  await press('g')
  await step(120)
  const swim = await picture('08-swimming')
  assert(swim.wet && swim.mode === 'walk')
  await press('m')
  await page.locator('#save').click()
  await press('Escape')
  await home()
  await step(150)
  const returned = await picture('09-home')
  assert(returned.place.includes('Haven Ridge'))
  await press('m')
  await page.locator('#recall').click()
  await step(150)
  const recalled = await picture('10-recall')
  assert(recalled.wet && recalled.mode === 'walk')
  assert(Math.hypot(recalled.x - swim.x, recalled.z - swim.z) < 2)
  assert.deepEqual(file.requests, [file.root])
  assert.deepEqual(errors, [])
  console.log('Returned to the same swim after', taps, 'taps at the seam.')
} finally {
  await browser.close()
}
