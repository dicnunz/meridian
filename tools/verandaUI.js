import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/verandaUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 989, height: 587 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 720))
      errors.push(m.text().slice(0, 720))
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=21')
  await page.waitForFunction(() => window.ready)
  const frame = async (name, n = 0, settings = {}, aim = null) => {
    const state = await page.evaluate(
      ([n, params, aim]) => {
        const { p, move, frame, U, settings, renderer, keys } = check
        Object.assign(settings, params)
        if (aim) Object.assign(p, aim)
        let peak = 0
        for (let k = 0; k < n; k++) {
          move(0.0125)
          if (p.porchMotion) peak = Math.max(peak, Math.abs(p.porchMotion.angle))
        }
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext(),
          e = document.getElementById('elevator')
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          peak,
          open: !e.hidden,
          action: e.innerText,
          arc: p.porchMotion?.angle ?? 0,
          hinge: U.porchMotion.value.toArray(),
          u: p.z + 24907.0625,
          v: 77.82311294471583 - p.x,
          y: p.y,
          yaw: p.yaw,
          seated: !!p.cafeSeat?.spot.swing,
          held: keys.has('Space'),
          error: gl.getError(),
        }
      },
      [n, settings, aim],
    )
    console.log(name, JSON.stringify(state))
    if (name) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    assert.equal(state.error, 0)
    assert.equal(errors.length, 0)
    return state
  }
  const key = async (code, n, name, settings) => {
    await page.keyboard.down(code)
    const state = await frame(name, n, settings)
    await page.keyboard.up(code)
    return state
  }
  await page.keyboard.press('b')
  await frame('lane', 10, { scale: '.52', hour: 20 })
  await key('w', 219, 'steps')
  const start = await key('d', 23, 'offer')
  assert(start.open && /Porch swing/i.test(start.action))
  await frame('chair', 0, { scale: '1', hour: 16.72 }, { yaw: 3.063, pitch: -0.441 })
  await page.keyboard.press('x')
  const seat = await frame('first', 88, { scale: '.53' })
  assert(seat.seated && Math.abs(seat.arc) > 0.002 && Math.abs(seat.u - 2.978) < 0.003)
  const pushed = await key('Space', 702, 'outlook', { scale: '1' })
  assert(pushed.seated && pushed.held && pushed.peak > 0.086 && pushed.peak < 0.134)
  assert.equal(pushed.hinge[3], pushed.arc)
  await frame('night', 38, { hour: 20.82 })
  const stand = await frame('side', 38, { scale: '.532' }, { yaw: -0.226, pitch: -0.421 })
  assert(stand.seated)
  await page.tap('#elevator')
  const up = await frame('stood', 12)
  assert(!up.seated && Math.abs(up.u - start.u) < 0.005)
  const s = await page.context().newCDPSession(page)
  await page.setViewportSize({ width: 396, height: 822 })
  await frame('mobile')
  await page.tap('#elevator')
  await frame('sit', 81)
  const { x, y, width, height } = await page.locator('#up').boundingBox()
  await s.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
  })
  const tapped = await frame('push', 431)
  assert(tapped.held && tapped.seated && tapped.peak > 0.092)
  await s.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const free = await frame('swing', 14)
  assert(free.seated && !free.held)
  await key('w', 12, 'leave')
  const stopped = await frame('still', 3385, {}, { yaw: Math.PI * 0.5, pitch: 0.0 })
  assert(!stopped.seated && stopped.arc === 0)
  await key('a', 29, 'middle')
  await page.setViewportSize({ width: 963, height: 562 })
  const inside = await key('w', 54, 'indoors')
  assert(inside.v < 4 && Math.abs(inside.u) < 0.2)
  console.log('Approach, seating, pendulum, controls, exit and front door passed')
} finally {
  await browser.close()
}
