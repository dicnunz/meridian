import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { falls, trail, walkway } from '../src/ravine.js'
const root = process.argv[2] || 'dist'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 667, height: 401 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  await page.keyboard.press('KeyB')
  const samples = await page.evaluate(
    ({ falls, climb, walkway }) => {
      const { p, landAt, keys, move, settings, frame, visit, places, mode } = window.check
      settings.scale = '.44'
      const results = []
      let count = 0
      const { x, z, span, bridge } = falls
      function draw() {
        frame(performance.now(), undefined, 14 + count++)
      }
      const sample = (label, value = 1) => {
        results.push({
          label,
          value,
          x: p.x - x,
          y: p.y,
          z: p.z - z,
          mode: p.mode,
          wet: p.wet,
          spill: !!p.spill,
        })
      }
      const tick = (n, f = true, boost = false) => {
        keys.clear()
        if (f) keys.add('KeyW')
        if (boost) keys.add('ShiftLeft')
        for (let i = 0; i < n; i++) move(1 / 60)
        keys.clear()
      }
      visit(places[12])
      draw()
      sample('Bridge spawn', document.getElementById('place').textContent)
      p.yaw = Math.PI
      tick(90)
      sample('South railing')
      p.yaw = 0
      tick(97)
      sample('North railing')
      for (const side of [-1, 1]) {
        landAt(x - side * (span + 1.8), z + bridge, (side * Math.PI) / 2)
        draw()
        tick(709, true, true)
        tick(60, false)
        sample('Cross ' + side)
      }
      landAt(x, z - 100, Math.PI)
      document.getElementById('skiff').click()
      draw()
      tick(299)
      sample('Launch under bridge')
      tick(457)
      sample('Turn before boulders')
      mode('walk')
      tick(1)
      sample('In lake')
      landAt(x, z - 65, Math.PI)
      tick(198)
      draw()
      sample('Swim under')
      tick(146)
      sample('Swim through')
      landAt(x - 36, z + walkway, Math.PI / 2)
      draw()
      tick(550, true, true)
      sample('Ledge')
      landAt(x + climb[0][0], z + climb[0][1], Math.PI)
      draw()
      let n = 0
      keys.add('KeyW')
      keys.add('ShiftLeft')
      for (let [a, b] of climb) {
        for (let i = 0; i < 80; i++) {
          const dx = a + x - p.x,
            dz = b + z - p.z
          if (Math.hypot(dx, dz) < 0.54) break
          n++
          p.yaw = Math.atan2(dx, -dz)
          move(1 / 60)
        }
      }
      keys.clear()
      sample('Upper trail', n)
      landAt(x, z + 14, 0)
      draw()
      let lip = 0
      while (!p.spill && lip++ < 312) tick(1)
      sample('Going over', lip)
      tick(202)
      draw()
      sample('Returned to bay')
      landAt(x, z + 5, 0)
      tick(81)
      sample('Mid-air')
      mode('fly')
      tick(15, false)
      sample('Cancel drop')
      visit(places[12])
      draw()
      sample('Return')
      return results
    },
    { falls, walkway, climb: Array.from({ length: 124 }, (_, i) => [trail(i - 46), i - 46]) },
  )
  console.table(
    samples.map(({ label, value, x, y, z, mode, wet, spill }) => [
      label,
      value,
      x.toFixed(2),
      y.toFixed(2),
      z.toFixed(2),
      mode,
      wet,
      spill,
    ]),
  )
  const [
    spawn,
    south,
    north,
    left,
    right,
    launch,
    stop,
    water,
    swim,
    through,
    bank,
    trailway,
    drop,
    bay,
    mid,
    flight,
    home,
  ] = samples
  assert.equal(spawn.value, falls.name)
  assert(Math.abs(spawn.z - falls.bridge) < 0.002 && spawn.y > 6.89 && spawn.y < 7.1)
  assert(Math.abs(south.z - falls.bridge - 1.29) < 0.09)
  assert(Math.abs(north.z - falls.bridge + 1.29) < 0.09)
  assert(!left.wet && !right.wet && left.x < -44.4 && right.x > 44.4)
  assert(launch.mode === 'boat' && launch.z > -68 && launch.z < -49)
  assert(stop.z < -16.66 && stop.z > -18)
  assert(water.wet && swim.wet && through.wet && swim.y < 1 && through.z > -54)
  assert(!bank.wet && bank.x > 33 && bank.y > 4.7 && bank.y < 5.5)
  assert(trailway.z > 76 && trailway.y > 43 && trailway.value < 1500)
  assert(
    drop.spill &&
      drop.z < 3.15 &&
      drop.z > 2.89 &&
      drop.value < 310 &&
      bay.wet &&
      !bay.spill &&
      bay.y < 0.68,
  )
  assert(mid.spill && flight.mode === 'fly' && !flight.spill && !home.spill && !home.wet)
  assert.deepEqual(errors, [])
  console.log('Verified bridge, boating, swimming, ledge, hiking, cascade and abort in the browser.')
} finally {
  await browser.close()
}
