import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { landmarks, nearbyPlot } from '../src/cityPlans.js'
import { setHeightMap } from '../src/land.js'
setHeightMap(fs.readFileSync(process.argv[4] || '/tmp/heights'))
const sites = landmarks()
let d = nearbyPlot(sites[0].x, sites[0].z)
import { C, L } from '../src/land.js'
import { curbside, pickupSpot } from '../src/carshare.js'
import { premise, shopPin } from '../src/cityPlans.js'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/walkMap'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = [],
  failures = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 662 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 760))
      errors.push(m.text().slice(0, 700))
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=22')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const frame = async (name, v, scale = '1') => {
    const status = await page.evaluate(
      ([v, scale]) => {
        const { p, settings, frame, visit, renderer, places, U } = check
        if (v != null) visit(typeof v === 'number' ? places[v] : v)
        settings.scale = scale
        settings.hour = 14.28
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        return {
          x: p.x,
          z: p.z,
          place: el('place').textContent,
          atlas: U.gallery.value.version,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          gl: gl.getError(),
        }
      },
      [v, scale],
    )
    assert.equal(status.gl, 0)
    if (name) {
      await snap(name)
      console.log(name, status)
    }
    return status
  }
  await frame('gallery')
  const text = (id) => page.textContent('#' + id)
  async function locate(n) {
    await click('atlasBtn')
    await page
      .locator('#destinations button')
      .nth(22 + n)
      .click()
    await click('findChoice')
    assert(await page.isDisabled('#zoomIn'))
  }
  async function tapPlace(a, b) {
    const rect = await page.locator('#map').boundingBox()
    const u = 0.5 + (128 * a) / C,
      v = 0.5 + (128 * b) / L
    await page.touchscreen.tap(rect.x + u * rect.width, rect.y + v * rect.height)
    return [await text('selected'), await text('survey')]
  }
  await locate(0)
  await snap('district')
  let site = sites[0]
  const car = curbside(site.x, site.z, 62, 9).find((q) => q.x < site.x)
  let [selected, survey] = await tapPlace(car.x - site.x, car.z - site.z)
  console.log({ selected, survey })
  assert(survey.includes('X to drive'))
  await snap('shared')
  await click('travel')
  let back = await frame('door')
  const loc = pickupSpot(car)
  assert(Math.hypot(back.x - loc.x, back.z - loc.z) < 0.059)
  assert.equal(back.action, 'Get in')
  await click('elevator')
  assert.equal((await frame('cabin')).action, 'Park car')
  await click('elevator')
  await frame('return')
  await locate(2)
  await snap('crossing')
  site = sites[2]
  const store = premise(-16, -5, 1, 1)
  ;[selected, survey] = await tapPlace(store.a - site.x, store.b + 4 - site.z)
  console.log({ selected, survey })
  assert(selected.includes(store.name))
  assert(survey.includes('roof garden'))
  await snap('shop')
  await click('travel')
  back = await frame('visit')
  const at = shopPin(store, 1)
  assert(Math.hypot(back.x - at.x, back.z - at.z) < 0.059)
  await page.setViewportSize({ width: 375, height: 799 })
  await frame(null, null, '.51')
  await locate(2)
  const books = premise(-16, -5, -3, -1)
  ;[selected, survey] = await tapPlace(books.a - site.x, books.b - 4 - site.z)
  console.log({ selected, survey })
  assert(selected.includes(books.name))
  assert(survey.includes('Street entrance'))
  await snap('touch')
  await click('travel')
  back = await frame('books', null, '1')
  let target = shopPin(books, -1)
  assert(Math.hypot(back.x - target.x, back.z - target.z) < 0.059)
  await page.setViewportSize({ width: 1300, height: 760 })
  for (let [i, entry] of sites.entries()) {
    let d = nearbyPlot(entry.x, entry.z)
    const yaw = entry.yaw + (i & 1 ? -1 : 1) * 0.839
    const sign = entry.z > d.b ? 1 : -1
    await frame('flowers' + i, {
      x: d.a - 3.771,
      z: d.b + sign * (d.depth + 6.267),
      yaw: entry.yaw - sign * 0.745,
      pitch: -0.24,
    })
    await frame('crosswalk' + i, {
      x: d.a + 3.168,
      z: d.b + sign * (d.depth + 5.3),
      yaw: -Math.PI * 0.48,
      pitch: -0.214,
    })
  }
  console.log({ errors })
  assert(!errors.length)
} finally {
  await browser.close()
}
