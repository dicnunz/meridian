import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/diverUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = [],
  failures = []
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 630 }, hasTouch: true })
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
      console.log(m.text().slice(0, 810))
      errors.push(m.text().slice(0, 700))
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=20')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const stats = async (n = 0, keys = [], scale = '.53') =>
    page.evaluate(
      ([n, held, scale]) => {
        const { p, settings, move, keys, frame, renderer } = check
        settings.scale = scale
        for (const key of held) keys.add(key)
        for (let i = 0; i < n; i++) move(0.0125)
        keys.clear()
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          mode: p.mode,
          wet: p.wet,
          x: p.x,
          y: p.y,
          z: p.z,
          t: p.dive?.time,
          dist: p.dive?.metres,
          air: p.dive?.clearance,
          lamp: p.dive?.lamp,
          auto: !!p.cruise,
          error: gl.getError(),
        }
      },
      [n, keys, scale],
    )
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
  console.log('Started', await stats(0, [], '1'))
  await snap('shoal')
  await press('b')
  assert.equal((await stats()).mode, 'dive')
  await press('z')
  assert((await stats()).lamp)
  await click('cockpit')
  assert.equal((await stats()).lamp, false)
  await click('cruise')
  const glide = await stats(198)
  assert(glide.auto && glide.dist > 4)
  await stats(61, ['KeyQ'], '1')
  await snap('air')
  let second = await stats(66, ['KeyA', 'ShiftLeft'], '1')
  assert(!second.auto && second.y < glide.y)
  await click('atlasBtn')
  await click('save')
  await press('Escape')
  await press('u')
  let s = await stats()
  assert(s.mode === 'walk' && s.wet)
  await snap('surface')
  await click('atlasBtn')
  await click('recall')
  let d = await stats()
  console.log('Restored', d)
  assert(
    d.mode === 'dive' &&
      Math.abs(d.y - second.y) < 0.052 &&
      Math.hypot(d.x - second.x, d.z - second.z) < 0.02,
  )
  await press('k')
  assert.equal((await stats()).mode, 'boat')
  await layout('boat')
  await click('cockpit')
  assert.equal((await stats()).mode, 'boat')
  assert(await page.evaluate(() => check.p.boat.view))
  await click('overboard')
  assert.equal((await stats()).mode, 'dive')
  await click('elevator')
  assert.equal((await stats()).mode, 'walk')
  await click('cockpit')
  assert.equal((await stats()).mode, 'dive')
  await press('v')
  assert.equal((await stats()).mode, 'drive')
  await press('u')
  const home = await stats(0, [], '1')
  assert(home.mode === 'dive' && Math.abs(home.y + 6.2) < 0.001)
  await snap('new')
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
    await stats(0, [], '.38')
    await layout('diver-' + width)
  }
  await page.setViewportSize({ width: 1152, height: 700 })
  await press('r')
  assert((await stats()).auto)
  assert((await stats(194, ['KeyE', 'ShiftLeft'])).wet)
  await press('m')
  await page.locator('#destinations button').nth(20).click()
  await snap('map')
  await click('travel')
  assert.equal((await stats()).mode, 'dive')
  await press('f')
  assert.equal((await stats()).mode, 'fly')
  await press('/')
  await click('diving')
  assert.equal((await stats()).mode, 'dive')
  await page.evaluate(() =>
    check.visit({ x: 11297.21, z: -45081.77, dive: 189.31, yaw: 1.542, pitch: -0.289 }),
  )
  const deep = await stats(98, [], '1')
  console.log('Bottom', deep)
  assert(deep.mode === 'dive' && deep.y < -180 && deep.air > 0.62 && deep.error === 0)
  await snap('bottom')
  await press('c')
  assert.equal((await stats()).lamp, false)
  await press('x')
  assert.equal((await stats()).mode, 'walk')
  await press('b')
  console.log('Layout checks', JSON.stringify(failures))
  assert.deepEqual(errors, [])
  assert.deepEqual(failures, [])
  console.log('Passed navigation, depth hold, recall, launch, entry, ascent, lighting and touch controls')
} finally {
  await browser.close()
}
