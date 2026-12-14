import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { landmarks, nearbyPlot } from '../src/cityPlans.js'
import { setHeightMap } from '../src/land.js'
setHeightMap(fs.readFileSync(process.argv[4] || '/tmp/heights'))
const sites = landmarks()
let d = nearbyPlot(sites[0].x, sites[0].z)
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/autoUI'] = process.argv.slice(2)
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
  const stats = async (name, key, n = 0, scale = '.466', hour, pitch) => {
    const state = await page.evaluate(
      ([key, n, scale, hour, pitch, d]) => {
        const { p, settings, move, keys, frame, U, renderer, scene } = check
        settings.scale = scale
        if (hour != null) settings.hour = hour
        if (pitch != null) p.pitch = pitch
        if (key) keys.add(key === 'Space' ? key : 'Key' + key)
        let jump = 0
        for (let i = 0; i < n; i++) {
          const h = p.y
          move(0.0125)
          jump = Math.max(jump, Math.abs(h - p.y))
        }
        keys.clear()
        if (key && p.mode === 'walk') for (let i = 0; i < 37; i++) move(0.0125)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        return {
          u: p.x - d.a,
          v: p.z - d.b,
          mode: p.mode,
          borrow: p.borrow?.id,
          model: p.model,
          paint: p.paint,
          trip: p.trip,
          speed: p.v,
          parked: scene.children
            .filter((o) => o.visible && o.userData.kind === 'motor' && o.userData.wheels?.z < -0.5)
            .map((o) => [o.position.x - d.a, o.position.z - d.b]),
          y: p.y,
          jump,
          deck: p.deck?.id,
          lift: p.lift?.age,
          sheltered: p.sheltered,
          visitors: scene.children.filter(
            (v) =>
              v.userData.kind === 'citizen' &&
              v.visible &&
              Math.abs(v.position.x - d.a) < d.width &&
              Math.abs(v.position.z - d.b) < d.depth &&
              Math.abs(p.y - v.position.y) < 4.5,
          ).length,
          place: el('place').textContent,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          packs: scene.children.filter((o) => o.userData.kind === 'furnishings').length,
          gl: gl.getError(),
        }
      },
      [key, n, scale, hour, pitch, d],
    )
    if (name) {
      console.log(name, state)
      await snap(name)
    }
    assert.equal(state.gl, 0)
    assert.equal(errors.length, 0)
    return state
  }
  async function walk(name, key, distance, scale, hour, pitch) {
    return stats(name, key, Math.round(distance / (0.0125 * 3.45)), scale, hour, pitch)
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
  const parked = (state) =>
    state.parked.filter(([x, z]) => Math.abs(x - 10.313) < 0.12 && Math.abs(z + 24.447) < 0.1)
  let at = await stats('street', null, 0, '1', 14)
  assert.equal(parked(at).length, 1)
  await page.evaluate(() => (check.p.yaw = Math.PI * 0.5))
  at = await walk('ahead', 'W', 4.37, '1', 14, -0.19)
  assert.equal(at.action, '')
  at = await walk(null, 'D', 1.39)
  at = await walk('near', 'W', 5.11, '1', 14, -0.373)
  assert.equal(at.action, 'Get in')
  assert.equal(at.mode, 'walk')
  await click('elevator')
  at = await stats('cabin', null, 0, '1')
  assert.equal(at.action, 'Park car')
  assert.equal(at.borrow, 788770)
  assert.equal(at.model, 1)
  assert.equal(at.paint, 9)
  assert.equal(at.mode, 'drive')
  assert.equal(parked(at).length, 0)
  for (let n = 0; n < 3; n++) await press('c')
  at = await stats('chase', null, 32, '1')
  for (const [width, height] of [
    [1400, 720],
    [1100, 589],
    [938, 638],
    [763, 490],
    [643, 327],
    [568, 320],
    [531, 621],
    [489, 333],
    [390, 841],
    [344, 577],
    [320, 659],
    [298, 497],
  ]) {
    await page.setViewportSize({ width, height })
    await stats(null, null, 0, '.39')
    await layout('chase-' + width)
  }
  await page.setViewportSize({ width: 1120, height: 662 })
  at = await stats('inMotion', 'W', 125, '1')
  assert(at.speed > 3)
  at = await stats('brake', 'Space', 252, '.773')
  assert(Math.abs(at.speed) < 1.01)
  assert(at.trip > 3 && at.borrow)
  await press('x')
  const exit = await stats('park', null, 34, '1', 14, -0.221)
  assert.equal(exit.mode, 'walk')
  assert(!exit.borrow)
  assert.equal(exit.action, 'Get in')
  assert.equal(parked(exit).length, 0)
  assert(exit.parked.some(([x, z]) => Math.hypot(at.u - x, at.v - z) < 0.03))
  await press('x')
  const back = await stats('again', null, 28, '1')
  assert.equal(back.borrow, 788770)
  assert.equal(back.mode, 'drive')
  assert(Math.hypot(at.u - back.u, at.v - back.v) < 0.05)
  await press('f')
  const leave = await stats('flight', null, 40)
  assert.equal(leave.mode, 'fly')
  assert(!leave.borrow)
  assert(leave.parked.some(([x, z]) => Math.hypot(at.u - x, at.v - z) < 0.05))
  await page.evaluate(() => check.visit(check.places[7]))
  const far = await stats('aperture', null, 8, '.41')
  assert.equal(far.parked.length, 0)
  await page.evaluate((v) => check.visit(v), {
    x: d.a + exit.u,
    z: d.b + exit.v,
    yaw: -0.018,
    pitch: -0.132,
  })
  const reentry = await stats('reentry', null, 12, '1')
  assert.equal(reentry.action, 'Get in')
  assert.equal(parked(reentry).length, 0)
  assert(reentry.parked.some(([x, z]) => Math.hypot(at.u - x, at.v - z) < 0.05))
  await press('x')
  const restored = await stats('restored')
  assert.equal(restored.borrow, 788770)
  assert.equal(restored.model, 1)
  assert.equal(restored.paint, 9)
  console.log({ errors, failures })
  assert(!failures.length && !errors.length)
} finally {
  await browser.close()
}
