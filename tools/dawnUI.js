import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { entrance } from '../src/borough/dawn/design.js'
import { bell } from '../src/bell/survey.js'
const [root = 'dist', out = 'qa/dawnUI'] = process.argv.slice(2)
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
        frame(performance.now(), undefined, p.now + 14)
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
          signal: U.liftReadout.value.toArray(),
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
    fs.writeFileSync(out + '/ride.json', JSON.stringify(probes, null, 2))
    assert.equal(a.gl, 0)
    assert.equal(errors.length, 0)
    assert(a.jump < 0.165, 'non-physical camera jump')
    assert(!a.stuck)
    return event
  }
  await init()
  await frame('entry')
  let a = await frame('lobby', 3.048, 'KeyW')
  assert.equal(a.action, 'Dawn express')
  await press('x')
  for (let [name, time] of [
    ['gates', 0.965],
    ['inside', 1.492],
    ['turn', 1.682],
    ['gallery', 3.838],
    ['awnings', 2.701],
    ['vista', 6.502],
    ['high', 6.881],
    ['bridge', 3.457],
    ['arrive', 2.881],
  ]) {
    a = await frame(name, time)
    assert.equal(a.deck, 'dawn')
  }
  assert(!a.cab && a.y > 199 && a.action === 'Street lift')
  await frame('terrace', 1.813, 'KeyW')
  a = await frame('landing', 1.985, 'KeyS')
  assert.equal(a.action, 'Street lift')
  await tap()
  a = await frame('return', 1.662, '', { hour: 19.152, weather: 3 })
  assert(a.cab > 1 && a.action === 'Skip ride')
  await frame('rain', 14.157)
  a = await frame('back', 15.562)
  assert(!a.deck && a.mode === 'walk' && a.action === 'Dawn express')
  await page.setViewportSize({ width: 391, height: 834 })
  await tap()
  a = await frame('touch', 5.418, '', { hour: 19.56, weather: 0 })
  assert(a.cab > 5 && a.action === 'Skip ride')
  await tap()
  a = await frame('skip')
  assert(!a.cab && a.deck === 'dawn')
  await tap()
  await press('x')
  a = await frame('street')
  assert(!a.cab && !a.deck && a.mode === 'walk')
  console.log('Verified round trip, rain on the descent, touchscreen boarding and early exits.')
} finally {
  await browser.close()
}
