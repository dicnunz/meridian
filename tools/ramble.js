import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { alderDoor, paths, overlook, woodSites, alongTrail, onPier } from '../src/alder.js'
import { benches, kiosk } from '../src/wayfinding.js'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', dir = 'qa/ramble'] = process.argv.slice(2)
fs.mkdirSync(dir, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1096, height: 650 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const text = m.text().slice(0, 1250)
      errors.push(text)
      console.error(text)
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.goto('http://127.0.0.1:3000/?still&site=4')
  await page.waitForFunction(() => window.ready)
  assert.deepEqual(errors, [])
  const shot = (name) => page.screenshot({ path: dir + '/' + name + '.jpg', quality: 95 })
  const press = (key) => page.keyboard.press(key),
    tap = (id) => page.tap('#' + id)
  const render = async (spot = null, steps = 0, held = [], scale = '.5', climate = 0) =>
    page.evaluate(
      ({ spot, steps, held, scale, climate }) => {
        const { settings, p, renderer, scene, U, frame, keys, move, visit } = check
        settings.weather = climate
        settings.scale = scale
        if (spot) visit(spot)
        for (const key of held) keys.add(key)
        for (let i = 0; i < steps; i++) move(1 / 60)
        keys.clear()
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const on = scene.children.filter((o) => o.visible && o.userData.kind)
        const ink = on.filter((o) => o.userData.kind === 'trailInk')
        const label = (id) => document.getElementById(id).textContent
        return {
          mode: p.mode,
          shelter: p.sheltered,
          y: p.y,
          v: p.v,
          x: p.x,
          z: p.z,
          eye: U.eye.value.toArray(),
          angle: p.heading,
          pitch: p.pitch,
          seat: p.cafeSeat?.spot.trail,
          wet: p.wet,
          gl: gl.getError(),
          ink: ink.length,
          here: label('place'),
          action: label('liftlabel'),
          visible: !document.getElementById('elevator').hidden,
        }
      },
      { spot, steps, held, scale, climate },
    )
  await press('m')
  const item = page.locator('#destinations button').filter({ hasText: 'Alder Trail' })
  await item.click()
  assert.match(await page.locator('#mapHint').textContent(), /2.12 km/)
  await shot('atlas')
  await tap('travel')
  const start = await render(null, 0, [], '1')
  console.log('Trailhead', start)
  assert(Math.hypot(start.x - alderDoor.x, start.z - alderDoor.z) < 0.18)
  assert.equal(start.here, 'Alder Trail')
  assert(start.ink === 2 && start.gl === 0)
  await shot('gate')
  await page.evaluate(() => {
    check.p.yaw = check.p.heading = Math.PI
  })
  const walked = await render(null, 266, ['KeyW'])
  console.log('Past map', walked)
  assert(walked.z > start.z + 8.5)
  const g = await page.evaluate(() => check.U.trailAtlas.value.image.toDataURL('image/jpeg', 0.97))
  fs.writeFileSync(dir + '/sheet.jpg', Buffer.from(g.split(',')[1], 'base64'))
  for (let i = 0; i < benches.length; i++) {
    const q = benches[i]
    const approach = {
      x: q.x + Math.sin(q.angle) * 1.342,
      z: q.z + Math.cos(q.angle) * 1.342,
      yaw: -q.angle,
      pitch: -0.211,
    }
    const spot = await render(approach)
    console.log(i, spot.action, spot.here)
    assert(spot.visible && spot.action.includes('bench'))
    await press('x')
    const pose = await render(null, 78, [], i === 6 || i === 8 ? '1' : '.4')
    assert(pose.seat)
    assert(Math.hypot(pose.x - q.x, pose.z - q.z) < 0.072)
    if (i === 6 || i === 8) await shot('view-' + i)
    await press('x')
    const stood = await render(null, 4)
    assert(!stood.seat)
    assert(Math.hypot(stood.x - spot.x, stood.z - spot.z) < 0.071)
  }
  const yaw = Math.PI - overlook.angle
  const entry = { ...onPier(0, -1.5), yaw, pitch: 0 }
  await render(entry)
  const full = await render(null, 1220, ['KeyW'], '1')
  console.log('On platform', full)
  assert.equal(full.here, 'Heron lookout')
  assert(Math.hypot(full.x - entry.x, full.z - entry.z) > 34.6)
  assert.equal(full.wet, false)
  assert(Math.abs(full.y - overlook.y - 1.72) < 0.083)
  assert(full.action === 'Launch skiff' && full.visible)
  await tap('elevator')
  const skiff = await render(null, 21, ['KeyW'], '.62')
  console.log('Skiff', skiff)
  assert.equal(skiff.mode, 'boat')
  await shot('aboard')
  await press('k')
  const landing = await render(null, 1, [], '.7', 3)
  console.log('Rain shelter', landing)
  assert(landing.shelter && !landing.wet)
  assert(Math.hypot(landing.x - woodSites[0].x, landing.z - woodSites[0].z) < 0.23)
  await page.setViewportSize({ width: 390, height: 844 })
  await press('m')
  await shot('phone')
  assert.match(await page.locator('#mapHint').textContent(), /2.12 km/)
  await tap('travel')
  assert.deepEqual(errors, [])
  console.log('Map, entrance, ten rest stops, full walk, rail collision, skiff and shelter passed.')
} finally {
  await browser.close()
}
