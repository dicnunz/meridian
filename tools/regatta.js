import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', dir = 'qa/regatta'] = process.argv.slice(2)
fs.mkdirSync(dir, { recursive: true })
const errors = [],
  failures = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 673 }, hasTouch: true })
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
  await page.goto('http://127.0.0.1:3000/?still&site=29')
  await page.waitForFunction(() => window.ready)
  const shot = (name) => page.screenshot({ path: dir + '/' + name + '.jpg', quality: 95 })
  const press = (key) => page.keyboard.press(key),
    tap = (id) => page.tap('#' + id)
  const render = async (n = 0, held = [], scale = '.61', climate = 0) =>
    page.evaluate(
      ({ n, held, scale, climate }) => {
        const { settings, p, renderer, scene, U, frame, keys, move } = check
        settings.weather = climate
        settings.scale = scale
        for (const key of held) keys.add(key)
        for (let i = 0; i < n; i++) move(1 / 60)
        keys.clear()
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const on = scene.children.filter((o) => o.visible && o.userData.kind)
        const item = (kind) => on.find((o) => o.userData.kind === kind)
        const present = on.map((o) => o.userData.kind).filter((k) => k.startsWith('skiff'))
        return {
          mode: p.mode,
          shelter: p.sheltered,
          y: p.y,
          v: p.v,
          x: p.x,
          z: p.z,
          eye: U.eye.value.toArray(),
          angle: p.heading,
          steer: p.boat?.steer,
          active: p.boat?.view,
          points: p.boat?.path?.length || 0,
          history: item('wake')?.geometry.drawRange.count,
          spray: item('spray')?.geometry.drawRange.count,
          gl: gl.getError(),
          present,
          chart: U.marineChart?.value.version,
        }
      },
      { n, held, scale, climate },
    )
  const layout = async (name) => {
    const layout = await page.evaluate(() => {
      const rects = {},
        issues = []
      for (const id of [
        'overboard',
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
        for (const [k, [u, v, d, e]] of Object.entries(rects)) {
          if (Math.min(a, d) > Math.max(x, u) + 1 && Math.min(b, e) > Math.max(y, v) + 1)
            issues.push(k + ' intersects ' + id)
        }
        rects[id] = [x, y, a, b]
      }
      return { rects, issues }
    })
    if (layout.issues.length) failures.push({ name, ...layout })
    console.log(name, layout.issues)
    await shot(name)
  }
  await press('k')
  const start = await render(0, [], '1')
  console.log('Board', start)
  assert.equal(start.mode, 'boat')
  assert(start.present.includes('skiff-hands') && !start.present.includes('skiff-sailor'))
  await shot('helm')
  await page.evaluate(() => {
    check.p.pitch = -0.782
    check.p.yaw += 0.379
  })
  const checkChart = await render(12, [], '1')
  assert(checkChart.gl === 0 && checkChart.chart >= 1)
  await shot('navigation')
  await press('c')
  const leave = await render(302, ['KeyW', 'ShiftLeft'], '1')
  console.log('Accelerate', leave)
  assert(leave.active && leave.present.includes('skiff-sailor') && leave.v > 18)
  assert(leave.spray > 0 && leave.history > 0 && leave.points > 49 && leave.chart > start.chart)
  await shot('accelerate')
  const turn = await render(94, ['KeyW', 'KeyD', 'ShiftLeft'], '1')
  assert(turn.steer > 0.91 && turn.angle - leave.angle > 0.38 && turn.points > leave.points)
  await shot('turn')
  await tap('cockpit')
  assert(!(await render()).active)
  await tap('overboard')
  assert.equal((await render()).mode, 'dive')
  await press('k')
  await render()
  await tap('elevator')
  assert.equal((await render()).mode, 'walk')
  await page.evaluate(() => check.visit({ x: 6544, z: -20221, yaw: 0, pitch: 0.0, boat: true }))
  await press('c')
  const before = await render(346, ['KeyW'], '1', 3)
  console.log('Reach bridge', before)
  await shot('crossing')
  const middle = await render(172, ['KeyW'], '1', 3)
  console.log('Beneath deck', middle)
  assert(Math.abs(middle.z + 20312.5) < 6.22)
  assert(middle.eye[1] < 1.8 && middle.gl === 0 && middle.shelter)
  await shot('under')
  const beyond = await render(155, ['KeyW'], '1', 3)
  console.log('Clear bridge', beyond)
  assert(beyond.z < middle.z - 32 && beyond.eye[1] > 2.99)
  await shot('clear')
  for (const [w, h] of [
    [1280, 742],
    [960, 540],
    [844, 390],
    [720, 351],
    [640, 360],
    [568, 320],
    [550, 822],
    [526, 312],
    [421, 865],
    [389, 841],
    [360, 707],
    [320, 571],
    [300, 521],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    const view = await render(0, [], '.44', 3)
    assert(view.active && view.gl === 0)
    await layout('phone-' + w)
  }
  await tap('cockpit')
  assert(!(await render(0, [], '.5')).active)
  await tap('overboard')
  assert.equal((await render()).mode, 'dive')
  if (failures.length) console.log(JSON.stringify(failures))
  assert.deepEqual(errors, [])
  assert.deepEqual(failures, [])
  console.log('Boarding, steering, chart, wake, dive, return, bridge, camera and 13 screen sizes passed.')
} finally {
  await browser.close()
}
