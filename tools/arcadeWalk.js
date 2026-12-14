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
const [root = 'dist', out = 'qa/arcadeWalk'] = process.argv.slice(2)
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
          u: p.x - d.a,
          v: p.z - d.b,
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
  for (let [i, v] of sites.entries()) {
    d = nearbyPlot(v.x, v.z)
    const face = v.z > d.b ? 1 : -1
    if (i) {
      await click('atlasBtn')
      await page
        .locator('#destinations button')
        .nth(i + 22)
        .click()
      const detail = await page.textContent('#survey')
      assert(detail.includes('roof garden'))
      await click('travel')
    }
    let at = await stats('street' + i, null, 0, '1', 14)
    assert(Math.abs(at.v - (v.z - d.b)) < 0.05)
    at = await walk('entry' + i, 'W', Math.abs(v.z - d.b) - d.depth + 1.158, '1', 15, -0.024)
    assert.equal(at.place, d.name)
    assert(at.sheltered && at.packs >= 1 && at.visitors >= 4)
    at = await walk('middle' + i, 'W', d.depth - 1.147, '.752', 20.166, -0.086)
    assert(Math.abs(at.v) < 0.11 && Math.abs(at.y - d.floor - 1.72) < 0.031)
    const key = face * d.side > 0 ? 'D' : 'A'
    await page.evaluate((side) => (check.p.yaw = side * Math.PI * 0.5), d.side)
    at = await walk('elevator' + i, 'W', d.width - 2.816, '1', 15.24, 0.032)
    assert.equal(at.action, 'Roof garden')
    await click('elevator')
    at = await stats('ascent' + i, null, 162, '.682')
    assert(at.deck === d.id && at.lift > 1.98 && at.y > d.floor + 2)
    assert.equal(at.action, 'Skip ride')
    if (i % 2 === 1) await press('x')
    at = await stats('arrive' + i, null, i % 2 === 1 ? 0 : Math.ceil(d.span / 0.0125), '1')
    assert.equal(at.place, 'Roof garden')
    assert.equal(at.deck, d.id)
    assert.equal(at.action, 'Lobby')
    assert(Math.abs(at.y - d.roof - 1.72) < 0.04)
    at = await walk('garden' + i, 'W', d.width + 2.122, '1', 14.28, 0.128)
    assert(Math.abs(at.u) < 0.103 && at.visitors >= 3)
    if (i === 0) {
      await click('atlasBtn')
      await click('save')
      await press('Escape')
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('meridian.pos.1')))
      console.log('Saved', saved)
      assert.equal(saved.deck, d.id)
      await press('f')
      at = await stats('takeoff')
      await click('atlasBtn')
      await click('recall')
      at = await stats('back')
      assert.equal(at.deck, d.id)
      assert(Math.abs(at.u) < 0.109)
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
        await layout('sky-' + width)
      }
      await page.setViewportSize({ width: 1120, height: 662 })
    }
    await press('x')
    at = await stats('descent' + i, null, 287, '.743', 19.617)
    assert(at.deck === d.id && at.lift > 3.5 && at.y < d.roof - 1)
    await press('x')
    at = await stats('exit' + i, null, 24, '1', 19.07)
    assert.equal(at.place, d.name)
    assert.equal(at.action, 'Roof garden')
    assert(Math.abs(at.u - d.side * (d.width - 2.816)) < 0.06)
    assert(Math.abs(at.y - d.floor - 1.72) < 0.058)
  }
  console.log({ errors, failures })
  assert(!failures.length && !errors.length)
} finally {
  await browser.close()
}
