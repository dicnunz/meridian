// Traverse the in-world newspaper and bookshop with real hotkeys and
// touch events. Measure all title and content rectangles after layout.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { hallPt, counters } from '../src/bell/market/address.js'
import { bars } from '../src/bell/song/venue.js'
import { bell } from '../src/bell/survey.js'
import { rounds } from '../src/bell/dispatch.js'
import { leads } from '../src/bell/market/library.js'
const [root = 'dist', out = 'qa/roundTrip'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const report = { errors: [], events: [], failures: [], views: 0 }
try {
  const page = await browser.newPage({ viewport: { width: 1334, height: 784 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    report.errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      report.errors.push(m.text().slice(-840))
      console.log(report.errors.at(-1))
    }
  })
  const file = await oneFile(page, root + '/index.html')
  await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const press = (k) => page.keyboard.press(k)
  const tap = (id) => page.locator('#' + id).tap({ timeout: 16400 })
  const snap = async (name) => {
    await page.waitForTimeout(213)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  }
  const view = async (spot) => {
    const e = await page.evaluate((q) => {
      const { p, landAt, frame, settings, renderer } = check
      if (q) landAt(q.x, q.z, q.yaw, q.pitch)
      document.getElementById('hud').hidden = false
      settings.scale = '.724'
      frame(performance.now(), undefined, p.now + 0.729)
      const gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      return {
        pieces: Object.keys(p.parcels || {}).length,
        label: document.getElementById('errandName').textContent,
        shown: !document.getElementById('errand').hidden,
        action: document.getElementById('elevator').hidden
          ? ''
          : document.getElementById('liftlabel').innerText,
        location: document.getElementById('place').innerText,
        pin: document.getElementById('bearing').innerText,
        gl: gl.getError(),
        menu: document.getElementById('menu').open,
      }
    }, spot)
    report.events.push(e)
    console.log(e)
    assert.equal(e.gl, 0)
    assert.equal(report.errors.length, 0)
    return e
  }
  let first = await view(leads.post)
  assert.equal(first.action, 'Take a round')
  await snap('collection')
  for (let i = 0; i < 2; i++) {
    await press('x')
    await page.evaluate(() => {
      check.p.pitch = -0.432
      check.p.yaw = -0.265
    })
    for (let j = 0; j < 3; j++) {
      const stop = rounds[i].stops[j]
      const state = await view()
      assert(state.shown)
      assert.equal(state.label, stop.name)
      assert.equal(state.pieces, 3 - j)
      if (i === 0) await snap('stack' + (3 - j))
      if (i === 1 && j === 2) {
        await page.setViewportSize({ width: 375, height: 792 })
        const ok = await view()
        await snap('phone')
        await page.setViewportSize({ width: 1275, height: 728 })
      }
      await page.evaluate(
        ([x, h, z]) => {
          const { p, landAt } = check
          landAt(x, z, Math.PI * (x < -18407 ? -0.5 : 0.5), -0.341)
          if (h) p.y = 43.57 + h + 1.72
        },
        [bell.x + stop.spot[0], stop.spot[1], bell.z + stop.spot[2]],
      )
      const at = await view()
      assert.equal(at.action, 'Deliver parcel')
      if (i === 0) await snap('stop' + j)
      if (i === 0) await tap('elevator')
      else await press('x')
    }
    const end = await view()
    assert(!end.shown)
    assert.equal(await page.evaluate(() => check.p.deliveryLog.runs), i + 1)
    await view(leads.post)
  }
  await press('x')
  assert((await view()).shown)
  await press('Backspace')
  assert(!(await view()).shown)
  assert.equal(await page.evaluate(() => check.p.deliveryLog.runs), 2)
  assert.deepEqual(report.errors, [])
  console.log(
    'Passed two delivery rounds, screen prompts, parcels, touch, keyboard, cancel and stamp record.',
  )
} finally {
  writeFileSync(out + '/result.json', JSON.stringify(report, null, 2))
  await browser.close()
}
