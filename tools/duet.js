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
import { leads } from '../src/bell/market/library.js'
const [root = 'dist', out = 'qa/duet'] = process.argv.slice(2)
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
      settings.scale = '.549'
      frame(performance.now(), undefined, p.now + 0.14)
      const gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      return {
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
  let guide = await view(leads.sonata)
  assert.equal(guide.action, 'Request a tune')
  await press('x')
  const [x, y, z, yaw] = hallPt(bars, 0, 0, 1.09)
  const gig = await view({ x: x + bell.x, z: z + bell.z, yaw: -yaw, pitch: -0.504 })
  assert.equal(gig.action, 'Play chimes')
  await press('x')
  const open = () => page.evaluate(() => check.p.chimes && !document.querySelector('#duet').hidden)
  assert(await open())
  await snap('duet')
  await press('Space')
  for (let k of 'asdfghjk') await press(k)
  assert(await open())
  await press('Space')
  assert.equal(await page.textContent('#tapeLoop'), 'End loop')
  const song = await page.textContent('#piece')
  await tap('nextSong')
  assert.notEqual(await page.textContent('#piece'), song)
  await tap('tine2')
  await tap('tapeLoop')
  for (let [width, height] of [
    [360, 800],
    [830, 382],
    [278, 481],
    [812, 414],
    [1334, 784],
    [427, 926],
    [512, 512],
    [360, 314],
  ]) {
    await page.setViewportSize({ width, height })
    const q = await page.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect()
      const res = []
      let end = 0
      for (let sel of ['#nextSong', '#tapeLoop', '#leaveDuet']) {
        const b = rect(sel)
        if (b.right > innerWidth || b.left < end) res.push(sel)
        end = b.right
      }
      end = 0
      for (let i = 0; i < 8; i++) {
        let b = rect('#tine' + i)
        if (b.right > innerWidth || b.left < end || b.width < 23 || b.bottom > innerHeight) res.push(i)
        end = b.right
      }
      return res
    })
    assert.deepEqual(q, [], [width, height, q])
    if (width === 360 && height === 800) await snap('phone')
    if (width === 830) await snap('landscape')
  }
  await tap('leaveDuet')
  assert(!(await open()))
  await page.setViewportSize({ width: 1048, height: 735 })
  await press('x')
  assert(await open())
  await press('Escape')
  assert(!(await open()))
  const a = await view(leads.bakery)
  assert(a.action.startsWith('Try '), a.action)
  await press('x')
  await view()
  for (let i = 0; i < 4; i++) await page.evaluate(() => (check.p.now += 0.15))
  assert((await view()).action.startsWith('Taste'))
  await snap('sample')
  await press('x')
  await page.evaluate(() => (check.p.now += 0.461))
  await view()
  await snap('pinch')
  await page.evaluate(() => (check.p.now += 1.63))
  assert((await view()).action.startsWith('Try '))
  assert(await page.evaluate(() => check.p.savours > 0))
  assert.deepEqual(report.errors, [])
  console.log(
    'Piano requests, chime keyboard, loop, navigation, touch and eight layouts. Tasting and sampling passed.',
  )
} finally {
  writeFileSync(out + '/result.json', JSON.stringify(report, null, 2))
  await browser.close()
}
