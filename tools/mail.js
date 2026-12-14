// Test the hinge and the real bindings. Use the same five locations as
// the postcards but match on names to catch changes to the itinerary.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { mouth, gateAngle } from '../src/post.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/mailUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  failures = []
const expected = ['Cassini Hall', 'Alder Trail', 'Grove Market', 'Aurora Air Dock', 'South Terminal']
const sizes = [
  [390, 844],
  [844, 390],
  [720, 480],
  [320, 568],
  [360, 740],
  [1024, 768],
  [1280, 720],
  [1440, 900],
  [653, 331],
  [1180, 458],
  [620, 534],
  [568, 320],
  [331, 624],
  [551, 394],
  [375, 541],
  [499, 332],
  [480, 320],
  [320, 444],
  [1560, 320],
  [1920, 403],
  [412, 915],
  [300, 409],
  [640, 360],
]
function facing(d, theta = 0.737) {
  const a = gateAngle + theta
  return [mouth.x + Math.sin(a) * d, mouth.z + Math.cos(a) * d, -a, -Math.atan(0.451 / d)]
}
try {
  const page = await browser.newPage({ viewport: { width: 988, height: 598 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1690))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=22')
  await page.waitForFunction(() => window.ready)
  const key = (s) => page.keyboard.press(s)
  const tap = async (id) => {
    const b = page.locator('#' + id)
    assert(await b.isVisible(), id + ' hidden')
    await b.tap({ timeout: 23000 })
  }
  const snap = async (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  const view = async (name, dt = 0.81, at = null, high = false) => {
    const info = await page.evaluate(
      ({ dt, at, high }) => {
        const { frame, settings, p, renderer, U } = check
        const $ = (id) => document.getElementById(id)
        if (at) check.landAt(...at)
        Object.assign(settings, { hour: 12.21, weather: 0, fov: 55, scale: high ? '1' : '.46' })
        frame(performance.now(), undefined, p.now + dt)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          action: $('elevator').hidden ? '' : $('liftlabel').textContent,
          pose: U.delivery.value.toArray(),
          menu: $('menu').open,
          letters: !$('letters').hidden,
          pin: $('bearing').innerText,
          location: $('place').innerText,
          gl: gl.getError(),
        }
      },
      { dt, at, high },
    )
    console.log(
      name,
      info.action,
      info.pose.map((q) => q.toFixed(3)),
      info.pin || info.location,
    )
    assert.equal(info.gl, 0)
    assert.deepEqual(errors, [])
    if (name) await snap(name)
    return info
  }
  const pageName = async () => page.locator('#postLocation').innerText()
  let v = await view('near', 0.6, facing(1.219), true)
  assert.equal(v.action, 'Open mail')
  await key('x')
  v = await view('spring', 0.293)
  assert.equal(v.action, 'Read mail')
  assert(v.pose[0] > 0.5 && v.pose[0] < 1.495)
  v = await view('open', 0.631, null, true)
  assert(v.pose[0] > 1.56 && v.pose[2] > 0.15)
  v = await view('', 0.175, facing(4.7))
  assert(!v.action)
  v = await view('', 0.74, facing(0.877, 0.336))
  assert.equal(v.action, 'Open mail')
  await tap('elevator')
  await view('envelopes', 0.837, null, true)
  await tap('elevator')
  await page.locator('#letters').waitFor({ state: 'visible', timeout: 10000 })
  await snap('mail')
  assert.equal(await pageName(), expected[0])
  await key('ArrowLeft')
  assert.equal(await pageName(), expected[4])
  await tap('postNext')
  for (let i = 0; i < 5; i++) {
    assert.equal(await pageName(), expected[i])
    await page.waitForFunction(() => document.getElementById('cardScene').naturalWidth > 300)
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.target?.id === 'letterPage')
          .map((a) => a.finished),
      ),
    )
    await snap('card-' + i)
    await key('ArrowRight')
  }
  let n = 0
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await tap('postNext')
    const name = await pageName()
    assert.equal(name, expected[++n % 5])
    const status = await page.evaluate(() => {
      const $ = (id) => document.getElementById(id)
      const menu = $('menu')
      const w = menu.scrollWidth - menu.clientWidth,
        h = menu.scrollHeight - menu.clientHeight
      const issues = []
      for (let id of ['postPin', 'postVisit', 'postPrev', 'postNext']) {
        const el = $(id),
          r = el.getBoundingClientRect()
        if (!r.width || !r.height || r.width < 29) issues.push(id + ' size')
        if (h <= 1 && !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          issues.push(id + ' blocked')
      }
      if ($('postMessage').scrollWidth > $('postMessage').clientWidth + 1) issues.push('body overflow')
      const paper = $('letterPage').getBoundingClientRect(),
        label = $('postLocation').getBoundingClientRect()
      if (label.bottom > paper.bottom) issues.push('cut off')
      return { w, h, issues }
    })
    if (status.w > 1 || status.issues.length) failures.push({ width, height, ...status })
    console.log(width + 'x' + height, name, JSON.stringify(status))
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.target?.id === 'letterPage')
          .map((a) => a.finished),
      ),
    )
    await snap('page-' + width + 'x' + height)
  }
  await page.setViewportSize({ width: 1032, height: 614 })
  await tap('postPin')
  v = await view('pinned', 1.143, null, true)
  assert(!v.menu && v.pin.includes(expected[n % 5]) && v.pose[1] < -1.5)
  await key('x')
  await view('', 0.761)
  await key('x')
  assert.equal(await pageName(), expected[n % 5])
  await tap('postVisit')
  v = await view('visit', 0.41)
  assert(!v.menu)
  const arrived = await page.evaluate(
    (name) => {
      const site = check.places.find((q) => q.name === name)
      return Math.hypot(check.p.x - site.x, check.p.z - site.z)
    },
    expected[n % 5],
  )
  assert(arrived < 0.54)
  await page.evaluate(() => check.visit(check.places[0]))
  v = await view('home', 0.481)
  assert(!v.action && v.pose[1] < -1.5)
  assert.deepEqual(failures, [])
  assert.deepEqual(errors, [])
  console.log(
    'Mail, keyboard, tap, all five destinations, ' +
      sizes.length +
      ' screen sizes, bearing, travel and return passed',
  )
} finally {
  await browser.close()
}
