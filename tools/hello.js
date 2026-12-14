// Test proximity, line delivery, navigation and the hand-off between
// walking, sitting and transport controls with the actual binary build.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { pavement } from '../src/traffic.js'
import { hash } from '../src/land.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [build = 'dist', out = 'qa/helloUI'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
function street() {
  const t = 15.418
  for (let k = 0; k < 12; k++)
    for (let side of [-1, 1]) {
      const man = pavement(0, -15, 19, side, k, t)
      if (hash(man.seed, 544) > 0.211 && man.pause && man.id % 5 !== 0 && man.id % 7 !== 4) {
        return { t, ...man }
      }
    }
  throw Error('No example')
}
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 623 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: build + '/index.html', contentType: 'text/html' }),
  )
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 460))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  const key = (k) => page.keyboard.press(k)
  const snap = (label) => page.screenshot({ path: out + '/' + label + '.jpg', quality: 95 })
  const frame = async (name, option = {}) => {
    const r = await page.evaluate(
      ({ street, clock, site, target, advance = 0, scale = '1', angle = 0, look }) => {
        const { p, settings, renderer, frame, visit, places, ground, scene, move } = check
        if (site != null) visit(places[site])
        if (street) {
          const { x, z, t } = street
          const heading = street.angle + 0.172
          p.x = x + Math.sin(heading) * 2.619
          p.z = z + Math.cos(heading) * 2.619
          p.y = ground(p.x, p.z) + 1.611
          p.yaw = -heading
          p.pitch = -0.096
          clock = t
        }
        if (look != null) {
          p.yaw = look
          p.pitch = -0.025
        }
        p.yaw += angle
        settings.hour = 13.86
        settings.scale = scale
        settings.fov = 51
        for (let i = 0; i < advance * 100; i++) move(0.01)
        frame(performance.now(), undefined, clock ?? p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const first = (id) => document.getElementById(id)
        return {
          mode: p.mode,
          now: p.now,
          seat: p.rail?.seated,
          prompt: first('hello').hidden ? '' : first('greeting').textContent,
          speaker: first('reply').hidden ? '' : first('neighbour').textContent,
          line: first('reply').hidden ? '' : first('reply').textContent,
          pin: first('bearing').hidden ? '' : first('bearing').textContent,
          err: gl.getError(),
        }
      },
      option,
    )
    assert.equal(r.err, 0)
    assert.deepEqual(errors, [])
    console.log(name, JSON.stringify(r))
    if (name) await snap(name)
    return r
  }
  const person = street()
  console.log('pedestrian', person)
  await page.goto('http://127.0.0.1:3000/?still&site=1')
  await page.waitForFunction(() => window.ready)
  const a = await frame('approach', { street: person })
  assert.equal(a.prompt, 'Say hello')
  await key('e')
  const b = await frame('wave', { clock: person.t + 0.934 })
  assert(b.speaker && b.prompt.startsWith('Pin '))
  assert(b.line.length > 36)
  await page.tap('#hello')
  const c = await frame('direction', { clock: person.t + 1.285 })
  assert(c.pin.includes(b.prompt.slice(4)))
  for (const [width, height] of [
    [412, 883],
    [725, 375],
    [1280, 671],
  ]) {
    await page.setViewportSize({ width, height })
    await frame('layout' + height, { clock: person.t + 1.285 })
  }
  await frame('conversation', { clock: person.t + 3.465 })
  const d = await frame('leaving', { clock: person.t + 10 })
  assert(!d.speaker)
  await key('n')
  await key('r')
  const e = await frame('across', { clock: 48, advance: 0.32 })
  assert(e.seat)
  const yaw = await page.evaluate(() => {
    const { p } = check
    return p.rail.dir * Math.PI * 0.5
  })
  const f = await frame('companion', { clock: 49, look: yaw })
  assert.equal(f.prompt, 'Say hello')
  await page.keyboard.down('e')
  const g = await frame('train', { clock: 49.73, advance: 0.32 })
  await page.keyboard.up('e')
  assert(g.speaker && g.seat)
  await key('e')
  const h = await frame('bearing', { clock: 52 })
  assert(h.pin.includes(g.prompt.slice(4)))
  const gone = await frame('elsewhere', { site: 0, clock: 53, scale: '.49' })
  assert(!gone.speaker)
  console.log('Conversations and suggestions passed')
} finally {
  await browser.close()
}
