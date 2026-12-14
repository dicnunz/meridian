import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { landmarks, nearbyPlot } from '../src/cityPlans.js'
import { setHeightMap } from '../src/land.js'
setHeightMap(fs.readFileSync(process.argv[4] || '/tmp/heights'))
const sites = landmarks()
let d = nearbyPlot(sites[0].x, sites[0].z)
import { hanging } from '../src/shopFloor.js'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/prints'] = process.argv.slice(2)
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
  await page.goto('http://127.0.0.1:3000/?still&site=8')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 94 })
  const click = (id) => page.tap('#' + id)
  const press = (key) => page.keyboard.press(key)
  const frame = async (name, v, scale = '1') => {
    const status = await page.evaluate(
      ([v, scale]) => {
        const { p, settings, frame, visit, renderer, places, U } = check
        if (v != null) visit(typeof v === 'number' ? places[v] : v)
        settings.scale = scale
        settings.hour = 14.28
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        return {
          x: p.x,
          z: p.z,
          place: el('place').textContent,
          atlas: U.gallery.value.version,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          gl: gl.getError(),
        }
      },
      [v, scale],
    )
    assert.equal(status.gl, 0)
    if (name) {
      await snap(name)
      console.log(name, status)
    }
    return status
  }
  const start = await frame('photo')
  assert.equal(start.place, 'Marigold Downs')
  const read = (id) => page.textContent('#' + id)
  const save = async (i) => {
    let receipt = page.waitForEvent('download')
    if (i % 2 === 0) await press('p')
    else {
      await press('t')
      await click('photo')
    }
    const event = await receipt,
      file = out + '/saved' + i + '.jpg'
    await event.saveAs(file)
    assert(fs.statSync(file).size > 5106)
    console.log('Saved', i, fs.statSync(file).size)
  }
  await save(0)
  await press('i')
  assert.equal(await read('albumName'), start.place)
  await snap('album')
  await press('ArrowLeft')
  assert.equal(await read('albumName'), 'North Aperture')
  await click('albumNext')
  assert.equal(await read('albumName'), start.place)
  for (const [width, height] of [
    [1440, 888],
    [1024, 699],
    [876, 501],
    [759, 411],
    [642, 360],
    [571, 321],
    [568, 320],
    [554, 267],
    [473, 608],
    [399, 767],
    [356, 644],
    [320, 569],
    [283, 478],
  ]) {
    await page.setViewportSize({ width, height })
    await snap('photo-' + width)
    const fit = await page.evaluate(() => {
      const elems = [
        'albumName',
        'albumDetails',
        'albumGo',
        'albumPrev',
        'albumNext',
        'printMat',
        'thumbnails',
        'exhibitTitle',
        'albumIndex',
      ]
      const hits = [],
        el = (id) => document.getElementById(id)
      const m = el('menu')
      for (const [i, a] of elems.entries()) {
        const box = el(a).getBoundingClientRect()
        if (!box.width || !box.height) continue
        for (const b of elems.slice(i + 1)) {
          const q = el(b).getBoundingClientRect()
          if (
            Math.min(box.right, q.right) > Math.max(box.left, q.left) + 1 &&
            Math.min(box.bottom, q.bottom) > Math.max(box.top, q.top) + 1
          )
            hits.push(a + ' ∩ ' + b)
        }
      }
      return { hits, width: m.scrollWidth - m.clientWidth, height: m.scrollHeight - m.clientHeight }
    })
    console.log(width, height, fit)
    if (fit.hits.length || fit.width > 1) failures.push(fit)
  }
  await page.setViewportSize({ width: 1120, height: 662 })
  await press('Escape')
  const initial = await frame('front', 22)
  assert.equal(initial.place, d.name)
  assert.equal(initial.action, '')
  assert(initial.atlas > start.atlas)
  const wall = hanging(d).find((q) => q.index === 0)
  const station = {
    x: d.a + wall.x,
    z: d.b + wall.z + wall.face * 2.309,
    yaw: wall.face > 0 ? 0 : Math.PI,
    pitch: 0.025,
  }
  const near = await frame('mounted', station)
  assert.equal(near.action, 'View print')
  await click('elevator')
  assert.equal(await read('albumName'), start.place)
  await snap('framed')
  await click('albumGo')
  let back = await frame('back')
  assert(Math.hypot(back.x - start.x, back.z - start.z) < 0.12)
  await press('t')
  await click('albumBtn')
  await page.locator('#thumbnails button').nth(2).click()
  assert.equal(await read('albumName'), 'Kestrel Heights')
  await click('albumGo')
  back = await frame('site')
  assert.equal(back.place, 'Kestrel Heights')
  const names = []
  for (let [i, v] of [2, 20, 24, 25, 22].entries()) {
    let r = await frame('town' + i, v, '.48')
    names.push(r.place)
    await save(i + 1)
  }
  await press('i')
  assert.equal(await read('albumName'), d.name)
  await snap('collection')
  for (let i = 0; i < 5; i++) {
    await click('albumNext')
    assert.equal(await read('albumName'), names[i])
  }
  await press('Escape')
  const newWall = await frame('second', station)
  assert.equal(newWall.action, 'View print')
  await press('x')
  assert.equal(await read('albumName'), d.name)
  console.log({ errors, failures })
  assert(!errors.length && !failures.length)
} finally {
  await browser.close()
}
