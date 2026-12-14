// Work through a full order with the actual desktop and touch bindings.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { stands, square } from '../src/market.js'
import { cafes } from '../src/roastery.js'
import { request } from '../src/errand.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [build = 'dist', out = 'qa/marketUI'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
const stop = (d, y = 0.137) => [...d.point(y, 2.476), d.turn, -0.192]
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 998, height: 596 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: build + '/index.html', contentType: 'text/html' }),
  )
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 700))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  const key = (k) => page.keyboard.press(k)
  const press = () => page.locator('#elevator').tap({ timeout: 13500 })
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 96 })
  const frame = async (label, opt = {}) => {
    const ret = await page.evaluate(
      ({ at, foot, pitch, steps = 0, duration = 1.193, hour = 14.128, fov = 61, scale = '1' }) => {
        const { renderer, frame, p, settings, move, landAt, keys } = check
        if (at) landAt(...at)
        if (foot !== undefined) p.footView = foot
        if (pitch !== undefined) p.pitch = pitch
        Object.assign(settings, { hour, fov, scale })
        if (steps) {
          keys.add('KeyW')
          keys.add('ShiftLeft')
          for (let i = 0; i < steps; i++) move(1 / 60)
          keys.clear()
        }
        frame(performance.now(), undefined, p.now + duration)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        const msg = (id, k = id) => (el(id).hidden ? '' : el(k).textContent)
        return {
          err: gl.getError(),
          action: msg('elevator', 'liftlabel'),
          label: msg('errand', 'errandName'),
          seat: !!p.cafeSeat,
          hello: msg('hello', 'greeting'),
          basket: p.loadedBasket,
          collected: p.errand?.count ?? 0,
          done: p.orders || 0,
          place: el('place').textContent,
          carry: !!p.walkRig,
        }
      },
      opt,
    )
    assert.deepEqual(errors, [])
    assert.equal(ret.err, 0)
    console.log(label, JSON.stringify(ret))
    if (label) await snap(label)
    return ret
  }
  await page.goto('http://127.0.0.1:3000/?still&site=28')
  await page.waitForFunction(() => window.ready)
  await key('b')
  const start = stands[7]
  const order = request(start)
  const d1 = stands.find((d) => d.type === order[1].type),
    d2 = stands.find((d) => d.type === order[2].type)
  console.log('planned', start.title, d1.title, d2.title)
  const on = await frame('first', { at: stop(start) })
  assert.equal(on.action, 'Help Orbit café')
  await key('x')
  const accept = await frame('accepted', { pitch: -0.694 })
  assert(accept.basket && accept.label)
  assert.equal(accept.collected, 1)
  const visit = await frame('second', { at: stop(d2) })
  assert(visit.action.startsWith('Collect '))
  await press()
  const two = await frame('fruit', { pitch: -0.932 })
  assert.equal(two.collected, 2)
  assert(two.label.includes(d1.title))
  const choice = await frame('third', { at: stop(d1) })
  assert(choice.action.startsWith('Collect '))
  await key('x')
  const three = await frame('packed', { pitch: -0.828 })
  assert.equal(three.label, 'Orbit café')
  assert.equal(three.collected, 3)
  const x = square.x,
    z = square.z
  await frame('crossing', { at: [x + 16, z, Math.PI * 0.5, -0.062] })
  await frame('look', { pitch: -0.926 })
  const wide = await frame('trip', { foot: 1, steps: 91, pitch: -0.24 })
  assert(wide.carry)
  const c = cafes[0]
  let route = 0
  for (let j = 0; j < 11; j++) {
    const sample = await page.evaluate(() => {
      const { p, keys, orderDestination, move } = check
      keys.add('KeyW')
      const from = [p.x, p.z]
      let n = 0,
        end = false
      for (; n < 352; n++) {
        const q = orderDestination(p)
        p.yaw += q.angle
        if (q.title === 'At the counter' && q.d < 2.67) {
          end = true
          break
        }
        move(1 / 60)
      }
      keys.clear()
      return { x: p.x, z: p.z, y: p.y, n, dist: Math.hypot(p.x - from[0], p.z - from[1]), end }
    })
    route += sample.dist
    console.log('route', sample)
    await frame('route' + j, {
      scale: sample.end ? '1' : '.5',
      foot: 0,
      pitch: -0.174,
      duration: sample.n / 60,
    })
    if (sample.end) break
    assert(sample.dist > 3, 'Waypoint collision')
  }
  assert(route > 154)
  assert.equal(await page.evaluate(() => document.getElementById('liftlabel').textContent), 'Give basket')
  await frame('approach', { at: [c.x + 0.089, c.z + 12, 0.019, 0.047], foot: 0 })
  const bar = await frame('service', { at: [c.x + 1.31, c.z + 0.306, 0, -0.184] })
  assert.equal(bar.action, 'Give basket')
  await key('x')
  const received = await frame('served', { pitch: -0.329 })
  assert.equal(received.done, 1)
  assert(!received.label && !received.basket)
  assert(received.hello.includes('Grove Market'))
  await page.setViewportSize({ width: 392, height: 826 })
  const next = await frame('mobile', { at: stop(stands[2]), scale: '.85' })
  assert.equal(next.action, on.action)
  await press()
  const brief = await frame('compact', { pitch: -0.521, scale: '.85' })
  assert(brief.basket && brief.collected === 1)
  await page.locator('#cancelOrder').tap()
  const clear = await frame('clear', { scale: '.85' })
  assert(!clear.label && !clear.basket)
  await page.setViewportSize({ width: 998, height: 596 })
  const stool = await frame('chair', { at: [x - 3.496, z - 4.754, Math.PI, -0.389] })
  assert.equal(stool.action, 'Take a seat')
  await key('x')
  const sit = await frame('rest')
  assert(sit.seat)
  await key('x')
  assert(!(await frame('', { scale: '.54' })).seat)
  console.log('Market order, delivery, cancellation and seating passed')
} finally {
  await browser.close()
}
