import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { entrance } from '../src/borough/dawn/design.js'
import { coachHeight, headAt, trackSpeed } from '../src/transit.js'
import { supportX } from '../src/viaduct.js'
import { bell } from '../src/bell/survey.js'
const [root = 'dist', out = 'qa/garden'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const errors = [],
    probes = []
  const page = await browser.newPage({ viewport: { width: 1248, height: 702 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-1290))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  const file = await oneFile(page, root + '/index.html')
  await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('ready')
  const init = () =>
    page.evaluate((q) => {
      check.landAt(q.x, q.z, q.yaw, q.pitch)
      Object.assign(check.settings, { hour: 12.9, scale: '1', weather: 0, fov: 69 })
    }, entrance)
  const press = (k) => page.keyboard.press(k)
  const tap = () => page.tap('#elevator')
  async function frame(name, elapsed = 0, key = '', update = {}) {
    const a = await page.evaluate(
      ([elapsed, key, update]) => {
        const { p, move, frame, settings, U, keys, renderer, blocked } = check
        Object.assign(settings, update)
        if (key) keys.add(key)
        let jump = 0
        const n = Math.ceil(72 * elapsed)
        for (let i = 0; i < n; i++) {
          const { x, y, z } = p
          move(elapsed / n)
          jump = Math.max(jump, Math.hypot(p.x - x, p.y - y, p.z - z))
        }
        if (key) keys.delete(key)
        frame(performance.now(), undefined, update.time ?? p.now + 14)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          x: p.x,
          y: p.y,
          z: p.z,
          yaw: p.yaw,
          pitch: p.pitch,
          deck: p.deck?.id,
          cab: p.lift?.age,
          zoom: p.zoom,
          scope: p.scope?.label,
          target: p.scope?.index,
          range: p.scope?.range,
          lens: document.querySelector('#focal')?.textContent,

          signal: [p.regulator || 0, +U.feedTime.value.toFixed(3)],
          pressure: Array.from(U.springTune.value),
          seat: p.cafeSeat?.spot,
          shoal: U.shoal.value.map((s) => s.toArray()),
          stuck: !p.deck && blocked(p.x, p.y, p.z, 0.29),
          jump,
          mode: p.mode,
          action: document.querySelector('#elevator').hidden
            ? ''
            : document.querySelector('#liftlabel').textContent,
          gl: gl.getError(),
          label: document.querySelector('#place').textContent,
        }
      },
      [elapsed, key, update],
    )
    const event = { name, ...a, x: a.x - bell.x, z: a.z - bell.z }
    console.log(
      name,
      event.x.toFixed(2),
      event.y.toFixed(2),
      event.z.toFixed(2),
      a.action || '-',
      ...a.signal,
      'jump',
      a.jump.toFixed(3),
    )
    if (name) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
    probes.push(event)
    fs.writeFileSync(out + '/dawn.json', JSON.stringify(probes, null, 2))
    assert.equal(a.gl, 0)
    assert.equal(errors.length, 0)
    assert(a.jump < 0.165, 'non-physical camera jump')
    assert(!a.stuck)
    return event
  }
  await init()
  await page.evaluate(() => {
    const { p, landAt, takeLift } = check
    landAt(p.x + 9.75, p.z, p.yaw)
    takeLift(p)
    takeLift(p)
  })

  const stand = (x, z, yaw, pitch) =>
    page.evaluate(
      ([x, z, yaw, pitch]) => {
        Object.assign(check.p, { x, z, yaw, pitch, zoom: 1 })
      },
      [x + bell.x, z + bell.z, yaw, pitch],
    )
  await stand(185.427, -32.914, 1.752, -0.321)
  const one = await frame('panel', 0, '', { time: 16.64, hour: 14.789 })
  assert.equal(one.deck, 'dawn')
  assert.equal(one.action, 'Set chimes')
  assert(one.pressure.every((q) => q > 0.08))
  await press('x')
  const sound = await frame('chimes', 0, '', { time: 18.48 })
  assert.equal(sound.action, 'Set cascade')
  assert(Math.max(...sound.pressure) > 0.791)
  await tap()
  await stand(187.57, -34.182, 2.027, -0.216)
  const cascade = await frame('spray', 0, '', { time: 21.523, hour: 21.16 })
  assert.equal(cascade.action, 'Set still water')
  assert(Math.max(...cascade.pressure) > 1.054)
  await press('x')
  const off = await frame('still', 0, '', { time: 23.76, hour: 16.182 })
  assert(off.pressure.every((q) => q === 0))
  await tap()
  const quiet = await frame('ripple', 0, '', { time: 25.03, hour: 12.07 })
  assert(quiet.pressure.every((q) => q > 0.08))
  await stand(198.619, -31.882, -0.947, -0.734)
  let feeder = await frame('feeder', 0, '', { time: 27.4 })
  assert.equal(feeder.action, 'Feed the koi')
  await tap()
  let food = await frame('feeding', 0, '', { time: 28.14 })
  assert(food.signal[1] > 0.723 && food.signal[1] < 0.741)
  assert.notEqual(food.action, 'Feed the koi')
  await stand(196.957, -34.191, 3.047, -0.851)
  let edge = await frame('koi', 0, '', { time: 41.748, hour: 13.414, fov: 39 })
  assert(edge.shoal.filter(([x]) => x > 3.81).length > 1)
  await stand(198.618, -31.882, -0.947, -0.734)
  let next = await frame('reset', 0, '', { time: 49.91, fov: 61 })
  assert.equal(next.action, 'Feed the koi')
  await stand(191.339, -37.331, -0.093, -0.337)
  let bench = await frame('sit')
  assert.equal(bench.action, 'Sit on bench')
  await press('x')
  let seat = await frame('rest', 1.179)
  assert.equal(seat.seat.index, 11)
  assert.equal(seat.action, 'Stand up')
  assert(Math.abs(seat.y - 199.40048) < 0.023)
  await tap()
  let left = await frame('rise')
  assert(Math.hypot(left.x - bench.x, left.y - bench.y, left.z - bench.z) < 0.003)
  await stand(195.26, -52.147, 2.107, 0.067)
  await frame('boughs', 0, '', { scale: '0.46', hour: 14.07 })
  await stand(192.673, -34.152, -3.082, -0.794)
  await frame('petal', 0, '', { scale: '1', hour: 13.4, fov: 43, time: 16.317 })
  console.log('Verified all four water programmes, feeding and bench at the garden.')
} finally {
  await browser.close()
}
