import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { entrance, scopeBases, dial } from '../src/borough/dawn/design.js'
import { coachHeight, headAt, trackSpeed } from '../src/transit.js'
import { supportX } from '../src/viaduct.js'
import { bell } from '../src/bell/survey.js'
const [root = 'dist', out = 'qa/optics'] = process.argv.slice(2)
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
    fs.writeFileSync(out + '/lenses.json', JSON.stringify(probes, null, 2))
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
  for (let i of process.env.RAIL_GLASS ? [2] : [0, 1, 2, 3]) {
    const [x, z, a] = scopeBases[i]
    const spot = [bell.x + x - Math.sin(a) * 1.382, bell.z + z + Math.cos(a) * 1.382, a]
    await page.evaluate(([x, z, yaw]) => {
      Object.assign(check.p, { x, z, yaw, pitch: -0.241, zoom: 1 })
    }, spot)
    let base = await frame('glass' + i, 0, '', { hour: [14.3, 13.4, 16.1, 10.7][i] })
    assert.equal(base.deck, 'dawn')
    assert.equal(base.action, 'Field glass')
    await (i % 2 ? tap() : press('x'))
    const look = () => (i % 2 ? page.tap('#cockpit') : press('c'))
    const names = ['west', 'north', 'south', 'east']
    const crossing = (headAt(supportX(-4), -1, 0) - supportX(-4) + 85) / trackSpeed
    const transitTime = crossing > 0 ? crossing : crossing + (30000 * Math.PI) / (8 * trackSpeed)
    for (let j = 0; j < 3; j++) {
      const t = i === 0 ? 36.7 : i === 2 ? transitTime : 41
      if (j) await look()
      const b = await frame(names[i] + j, 0, '', { time: t })
      assert(b.scope)
      assert(b.range > 107)
      assert.equal(b.target, j)
      assert.equal(b.action, 'Step away')
      assert(b.lens.includes(b.scope))
      if (j === 2 && (i === 0 || i === 2)) {
        const k = await frame(names[i] + 'Pan', 0, '', { time: t + 12 })
        assert(Math.abs(k.yaw - b.yaw) > 0.031)
      }
    }
    await look()
    assert.equal((await frame('')).target, 0)
    if (i % 2) {
      await page.evaluate(() => {
        const q = check
        q.keys.add('KeyA')
        q.move(0.001)
        q.keys.clear()
      })
    } else await tap()
    let v = await frame('left' + i, 0, '', { hour: 19.37 })
    assert(!v.scope && v.deck === 'dawn')
    assert(Math.hypot(v.x - base.x, v.z - base.z) < 0.026)
  }
  if (!process.env.RAIL_GLASS)
    console.log('Verified all twelve views, tram and high rail tracking, stepping away and cycling.')
  await page.evaluate(
    ([x, z]) => Object.assign(check.p, { x, z, pitch: -0.42, yaw: 0.015 }),
    [bell.x + dial[0], bell.z + dial[1] + 2.233],
  )
  const day = await frame('wheel', 0, '', { hour: 17.21, fov: 52 })
  assert.equal(day.action, 'Wind to 17:47')
  await press('x')
  let time = await page.evaluate(() => performance.now())
  for (let i = 0; i < 8; i++) {
    time += 338
    const [hour, spin, d] = await page.evaluate((time) => {
      const { frame, p, settings, scene } = check
      frame(time)
      const disk = scene.children.find((o) => o.userData.kind === 'borough-dawn-crown')
      return [settings.hour, disk.geometry.attributes.siting.getW(0), !!p.sunSweep]
    }, time)
    assert(Math.abs(spin + ((hour - 12.5) * Math.PI) / 12) < 1e-5)
    console.log('Wheel', hour.toFixed(4), spin.toFixed(4), d)
    if (!d) break
  }
  let sunset = await frame('late')
  assert.equal(sunset.action, 'Wind to 18:22')
  await tap()
  await tap()
  const target = await page.evaluate(() => check.p.sunSweep?.to)
  assert.equal(target, 18 + 58 / 60)
  await page.evaluate(() => {
    check.settings.hour = 12.75
    check.frame(performance.now() + 1000)
  })
  assert(!(await page.evaluate(() => check.p.sunSweep)))
  console.log('Verified clock controls and motion, including double selection and cancelling via settings.')
} finally {
  await browser.close()
}
