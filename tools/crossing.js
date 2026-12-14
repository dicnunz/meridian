import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { totalTime } from '../src/zenith.js'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/tramUI'] = process.argv.slice(2)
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
  await page.goto('http://127.0.0.1:3000/?still&site=26')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const status = async (name, options = {}) => {
    const s = await page.evaluate(({ t = 0, keys = [], yaw, pitch, scale = '1', hour = 14.3 }) => {
      const { move, p, settings, U, renderer, scene, frame } = check
      if (yaw != null) p.yaw = yaw
      if (pitch != null) p.pitch = pitch
      for (let key of keys) check.keys.add(key)
      for (let i = 0; i < Math.round(t * 100); i++) move(0.01)
      check.keys.clear()
      settings.hour = hour
      settings.scale = scale
      frame(performance.now(), undefined, p.now)
      const gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      const el = (id) => document.getElementById(id)
      return {
        outside: !!p.tram?.outside,
        mode: p.mode,
        deck: p.deck?.id,
        age: p.tram?.age,
        speed: p.v,
        pos: [p.x, p.y, p.z],
        seat: p.tram?.seat,
        door: U.tramOrigin.value.w,
        self: p.tram ? [p.tram.x, p.tram.z, p.tram.h] : null,
        plate: el('place').textContent,
        other: el('cruise').hidden ? '' : el('cruiselabel').textContent,
        action: el('elevator').hidden ? '' : el('liftlabel').textContent,
        active: el('audio').getAttribute('aria-pressed'),
        heads: scene.children.filter((o) => o.visible && o.userData.kind === 'citizen').length,
        gl: gl.getError(),
      }
    }, options)
    if (name) {
      console.log(name, JSON.stringify(s))
      await snap(name)
    }
    assert.equal(s.gl, 0)
    assert.equal(errors.length, 0)
    return s
  }

  const layout = async (name) => {
    const positions = await page.evaluate(() => {
      let rects = {},
        issues = []
      for (const id of [
        'elevator',
        'cruise',
        'cockpit',
        'place',
        'stick',
        'up',
        'down',
        'fast',
        'speed',
        'walk',
        'drive',
        'rail',
        'fly',
        'atlasBtn',
        'helpBtn',
        'audio',
        'alt',
      ]) {
        const item = document.getElementById(id)
        const r = item.getBoundingClientRect()
        if (!r.width || !r.height) continue
        const x = Math.round(r.x),
          y = Math.round(r.y),
          a = Math.round(r.right),
          b = Math.round(r.bottom)
        if (x < 0 || y < 0 || a > innerWidth || b > innerHeight) issues.push('clip ' + id)
        for (let [k, [u, v, d, e]] of Object.entries(rects)) {
          if (Math.min(a, d) > Math.max(x, u) + 1 && Math.min(b, e) > Math.max(y, v) + 1)
            issues.push(k + ' intersects ' + id)
        }
        rects[id] = [x, y, a, b]
      }
      return { rects, issues }
    })
    if (positions.issues.length) failures.push({ name, ...positions })
    console.log(name, positions.issues)
    await snap(name)
  }
  await press('b')
  let s = await status('boarding')
  assert.equal(s.deck, 'track1')
  assert.equal(s.action, 'Board tram')
  await press('x')
  s = await status('boarding2', { t: 1.101 })
  assert.equal(s.mode, 'tram')
  assert.equal(s.door, 1)
  assert.equal(s.action, 'Sit')
  assert.equal(s.other, 'Skip ride')
  await press('x')
  s = await status('seated', { t: 1.615 })
  assert(s.seat >= 0 && s.door > 0 && s.door < 1)
  const seat = s.seat
  s = await status('departed', { t: 15.11 })
  assert(s.speed > 0 && s.door === 0)
  await click('elevator')
  s = await status('windows', { t: 3.29, keys: ['KeyW'], yaw: -Math.PI * 0.5, pitch: -0.113 })
  assert.equal(s.seat, -1)
  s = await status('crossing', { t: totalTime * 0.5 - s.age, yaw: 2.852, pitch: -0.196 })
  assert(s.pos[1] > 10949 && s.speed > 159 && s.heads === 3)
  await press('c')
  s = await status('exterior')
  assert.equal(s.outside, true)
  await press('c')
  s = await status('jump', { t: 0.913, keys: ['Space'], pitch: -0.668 })
  assert(s.self[2] > 1.24 && s.self[2] < 1.51)
  await status(null, { t: 0.68 })
  await press('x')
  const bookmark = await status('bookmark', { t: 1.23 })
  await press('m')
  await snap('map-crossing')
  await click('save')
  await press('Escape')
  const vw = [
    [1152, 662],
    [844, 390],
    [742, 342],
    [640, 360],
    [568, 320],
    [532, 301],
    [492, 368],
    [407, 830],
    [378, 667],
    [351, 640],
    [320, 568],
    [300, 552],
  ]
  for (let [width, height] of vw) {
    await page.setViewportSize({ width, height })
    await status(null, { scale: '.51' })
    await layout('tram-' + width)
  }
  await click('atlasBtn')
  await snap('map-phone')
  await press('Escape')
  await click('cockpit')
  s = await status('outsidePhone')
  assert(s.outside)
  await click('cruise')
  s = await status('touchArrive')
  assert.equal(s.deck, 'track2')
  await page.setViewportSize({ width: 1130, height: 650 })
  await press('m')
  await click('recall')
  s = await status('resumed')
  assert(s.seat === bookmark.seat && Math.abs(s.age - bookmark.age) < 0.0001)
  s = await status('doors', { t: totalTime - s.age - 1.86, hour: 20.26, pitch: 0.03, yaw: Math.PI * 0.5 })
  assert(s.door > 0.61)
  s = await status('arrive', { t: 2.114, hour: 20.28 })
  assert.equal(s.deck, 'track2')
  assert.equal(s.action, 'Board tram')
  await press('x')
  s = await status('return', { t: 117, yaw: 0, pitch: -0.097, hour: 18.174 })
  assert(s.mode === 'tram' && s.heads === 3)
  await press('r')
  s = await status('end', { t: 0.073 })
  assert.equal(s.deck, 'track1')
  await press('x')
  await status(null, { t: 62 })
  await press('f')
  s = await status('away')
  assert.equal(s.mode, 'fly')
  console.log(JSON.stringify({ errors, failures }))
  assert.equal(errors.length + failures.length, 0)
} finally {
  await browser.close()
}
