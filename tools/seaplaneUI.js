import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { courseLength } from '../src/airroute.js'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/floatUI'] = process.argv.slice(2)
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
  await page.goto('http://127.0.0.1:3000/?still&site=29')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const status = async (name, options = {}) => {
    const s = await page.evaluate(
      ({ t = 0, keys = [], yaw, pitch, scale = '1', hour = 15.3, weather = 0 }) => {
        const { move, p, settings, U, renderer, scene, frame } = check
        if (yaw != null) p.yaw = yaw
        if (pitch != null) p.pitch = pitch
        for (let key of keys) check.keys.add(key)
        for (let i = 0; i < Math.round(t * 100); i++) move(0.01)
        check.keys.clear()
        settings.hour = hour
        settings.weather = weather
        settings.scale = scale
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        const q = p.plane
        return {
          outside: !!q?.outside,
          mode: p.mode,
          port: q?.port,
          rpm: q?.rpm,
          air: q?.air,
          over: q?.h,
          w: q?.spray,
          next: q?.course,
          roll: p.roll,
          heading: p.heading,
          v: p.v,
          pos: [p.x, p.y, p.z],
          flight: !!p.cruise,
          age: q?.started,
          spray: scene.children.filter((o) => o.visible && o.userData.kind === 'spray').length,
          plate: el('place').textContent,
          other: el('cruise').hidden ? '' : el('cruiselabel').textContent,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          active: el('audio').getAttribute('aria-pressed'),
          heads: scene.children.filter((o) => o.visible && o.userData.kind === 'citizen').length,
          gl: gl.getError(),
        }
      },
      options,
    )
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
        'coords',
        'tune',
        'full',
        'sector',
        'compass',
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
  let a = await status('mooring')
  assert.equal(a.action, 'Floatplane')
  await press('x')
  a = await status('pilot', { t: 1.42 })
  assert.equal(a.mode, 'plane')
  assert(a.port === 0 && !a.outside && a.plate === 'Haven Air')
  assert.equal(a.action, 'Return')
  assert.equal(a.other, 'Circuit')
  assert.equal(a.active, 'true')
  await press('c')
  a = await status('parked', { t: 1.32 })
  assert(a.outside)
  await press('r')
  a = await status('roll', { t: 7.19 })
  assert(a.spray && a.w > 0.5 && a.next > 0 && !a.air)
  a = await status('step', { t: 1.538 })
  assert(a.spray && a.w > 0.94)
  a = await status('rotate', { t: 1.493 })
  assert(a.air)
  await press('c')
  a = await status('climb', { t: 3.753 })
  assert(!a.spray && a.air && a.over > 3 && a.v > 31)
  a = await status('panel', { t: 43, pitch: -0.361, yaw: 0.236 })
  assert(a.air)
  const bookmark = await status('window', { t: 57, pitch: -0.145, yaw: 0.691 })
  assert(bookmark.next !== null && bookmark.over > 401)
  await press('m')
  await snap('map')
  await click('save')
  await press('Escape')
  await click('cockpit')
  a = await status('panorama', { t: 3.3, pitch: -0.275 })
  assert(a.outside)
  a = await status('flying', { t: 3.1, keys: ['KeyW', 'KeyA', 'KeyE'] })
  assert(!a.flight && a.next === null && a.air && a.roll > 0.56)
  await press('r')
  a = await status('cruise', { t: 5.681 })
  assert(a.flight && a.next === null)
  await press('x')
  a = await status('back')
  assert.equal(a.action, 'Floatplane')
  assert.equal(a.mode, 'walk')
  await press('m')
  await click('recall')
  a = await status('resumed')
  assert.equal(a.next, bookmark.next)
  assert.equal(a.outside, bookmark.outside)
  assert(a.flight && a.pos.join() === bookmark.pos.join())
  const vw = [
    [1101, 668],
    [844, 390],
    [742, 342],
    [651, 366],
    [640, 360],
    [570, 320],
    [532, 301],
    [492, 366],
    [428, 841],
    [391, 810],
    [354, 663],
    [320, 568],
    [300, 553],
  ]
  for (const camera of ['pilot', 'chase']) {
    if (camera === 'chase') await click('cockpit')
    for (let [width, height] of vw) {
      await page.setViewportSize({ width, height })
      await status(null, { scale: '.51', t: 0.26 })
      await layout(camera + '-' + width)
    }
  }
  await click('elevator')
  a = await status('returned')
  assert.equal(a.mode, 'walk')
  await click('elevator')
  await status('small', { t: 0.88 })
  await click('cruise')
  a = await status('touchstart', { t: 63 })
  assert(a.port === 0 && Math.abs(a.over - 324.136) < 1.1)
  await page.setViewportSize({ width: 1206, height: 693 })
  a = await status('landing', { t: 213.7, weather: 3, hour: 16.52 })
  assert(a.next > courseLength(0) - 210)
  await press('c')
  a = await status('contact', { t: 1.69, weather: 3, hour: 16.52 })
  a = await status('arrive', { t: 12, weather: 3, hour: 16.52 })
  assert(a.other === 'Circuit' && !a.air && !a.flight)
  await press('k')
  a = await status('skiff', { t: 0.3 })
  assert(a.mode === 'boat' && a.port === undefined)
  await page.evaluate(() => check.visit(check.places[30]))
  a = await status('quay', { hour: 18.131 })
  assert(a.action === 'Floatplane')
  await press('x')
  await press('r')
  a = await status('night', { hour: 22.21, t: 71.43 })
  assert(a.port === 1 && a.flight)
  await press('o')
  a = await status('orbital')
  assert(a.mode === 'fly' && a.port === undefined)
  await press('x')
  a = await status('returnedToAir')
  assert(a.port === 1 && a.flight)
  a = await status('aurora', { t: 200 })
  assert(a.other === 'Circuit' && !a.flight && !a.air)
  await press('f')
  a = await status('free')
  assert(a.mode === 'fly' && a.port === undefined)
  console.log(JSON.stringify({ errors, failures }))
  assert.equal(errors.length + failures.length, 0)
} finally {
  await browser.close()
}
