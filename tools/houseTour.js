import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/homesUI'] = process.argv.slice(2)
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
  await page.goto('http://127.0.0.1:3000/?still&site=21')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const stats = async (name, key, n = 0, scale = '.466', hour, pitch) => {
    const state = await page.evaluate(
      ([key, n, scale, hour, pitch]) => {
        const { p, settings, move, keys, frame, U, renderer, scene } = check
        settings.scale = scale
        if (hour != null) settings.hour = hour
        if (pitch != null) p.pitch = pitch
        if (key) keys.add('Key' + key)
        let jump = 0
        for (let i = 0; i < n; i++) {
          const h = p.y
          move(0.0125)
          jump = Math.max(jump, Math.abs(h - p.y))
        }
        keys.clear()
        if (key) for (let i = 0; i < 37; i++) move(0.0125)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        return {
          u: p.z + 24907.0625,
          v: 77.82311294471583 - p.x,
          y: p.y,
          jump,
          open: p.entry?.open || 0,
          seated: !!p.cafeSeat,
          sheltered: p.sheltered,
          light: U.homePlan.value.z,
          place: el('place').textContent,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          packs: scene.children.filter((o) => o.userData.kind === 'furnishings').length,
          gl: gl.getError(),
        }
      },
      [key, n, scale, hour, pitch],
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
  const start = await stats('start', null, 0, '1')
  assert.equal(start.place, 'Laurel Lane')
  assert(start.packs >= 1)
  await press('b')
  let at = await walk('opening', 'W', 8.53, '.537', 14.2, -0.14)
  assert(at.open > 0.05 && at.open < 0.97)
  at = await walk('door', 'W', 1.966, '1')
  assert(at.open > 0.99)
  at = await walk('entry', 'W', 0.773, '1')
  assert(at.sheltered && at.place === '3 Laurel Lane')
  const h = at.y
  at = await walk('switch', 'A', 1.075, '1', 22)
  assert.equal(at.action, 'Lights off')
  await press('x')
  at = await stats('unlit', null, 0, '1')
  assert.equal(at.action, 'Lights on')
  assert.equal(at.light, 0)
  await click('elevator')
  at = await stats('relit', null, 0, '1')
  assert.equal(at.light, 1)
  await walk(null, 'W', 2.377)
  at = await walk('approach', 'A', 0.478, '1', 15.61)
  assert.equal(at.action, 'Sit on sofa')
  await click('elevator')
  at = await stats('sofa', null, 88, '1')
  assert(at.seated && Math.abs(at.y - h + 0.471) < 0.085 && at.open === 0)
  assert.equal(at.action, 'Stand up')
  await press('x')
  at = await walk('up', 'D', 1.552)
  assert(!at.seated && Math.abs(at.u) < 0.08)
  at = await walk(null, 'S', 2.04)
  at = await walk('landing', 'D', 4.32, '1', 15, 0.312)
  assert(Math.abs(at.u - 4.32) < 0.087)
  at = await walk('ascent', 'W', 3.441, '1', 13, 0.486)
  assert(Math.abs(at.y - h - 1.647) < 0.13 && at.jump < 0.097)
  at = await walk('top', 'W', 3.412, '1', 14, -0.11)
  assert(Math.abs(at.y - h - 3.28) < 0.064 && at.jump < 0.097)
  at = await walk('toggle', 'A', 1.74, '1', 21.55, -0.48)
  assert.equal(at.action, 'Lights off')
  await click('elevator')
  at = await stats('twilight', null, 0, '1')
  assert.equal(at.light, 0)
  await click('atlasBtn')
  await click('save')
  await press('Escape')
  const store = await page.evaluate(() => JSON.parse(localStorage.getItem('meridian.pos.1')))
  console.log('Saved', store)
  assert.equal(store.storey, 1)
  await press('f')
  await stats('flight')
  await click('atlasBtn')
  await click('recall')
  const recalled = await stats('recalled')
  assert(Math.hypot(recalled.u - at.u, recalled.y - at.y, recalled.v - at.v) < 0.061)
  assert.equal(recalled.action, 'Lights on')
  assert.equal(recalled.light, 0)
  for (const [width, height] of [
    [1152, 700],
    [844, 390],
    [742, 326],
    [640, 360],
    [568, 320],
    [532, 732],
    [492, 315],
    [407, 896],
    [378, 716],
    [351, 720],
    [320, 569],
    [300, 521],
  ]) {
    await page.setViewportSize({ width, height })
    await stats(null, null, 0, '.38')
    await layout('switch-' + width)
  }
  await page.setViewportSize({ width: 1120, height: 662 })
  await press('x')
  await walk('prepare', 'D', 1.74, '1', 14)
  at = await walk('descent', 'S', 3.412, '1')
  assert(Math.abs(at.y - h - 1.647) < 0.136 && at.jump < 0.091)
  at = await walk('ground', 'S', 3.441, '1')
  assert(Math.abs(at.y - h) < 0.058 && at.jump < 0.091)
  at = await walk('return', 'A', 4.32, '.541', 14.07, -0.124)
  assert(Math.abs(at.u) < 0.099)
  at = await walk('outside', 'S', 11.827, '1', 14, -0.036)
  assert(at.v > 14 && at.open === 0 && !at.sheltered)
  await page.evaluate(() => check.visit(check.places[0]))
  at = await stats('home')
  assert.equal(at.packs, 0)
  console.log({ errors, failures })
  assert(!failures.length && !errors.length)
} finally {
  await browser.close()
}
