import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { bell } from '../src/bell/survey.js'

// Exercise the real key handlers, landing and collision system of the
// one-file build. Advance the physical substeps with a fixed clock.
const [root = 'dist', out = 'qa/walkIn'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const report = { frames: [], paths: [], errors: [] }
try {
  const page = await browser.newPage({ viewport: { width: 1184, height: 704 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    report.errors.push(e.stack)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      report.errors.push(m.text().slice(-1800))
      console.log(report.errors.at(-1))
    }
  })
  const site = await oneFile(page, root + '/index.html')
  await page.goto(site.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await page.evaluate(
    ({ x, z }) => {
      const { settings, p, landAt, keys, move } = check
      document.getElementById('hud').hidden = false
      Object.assign(settings, { scale: '.85', hour: 14.5, weather: 0, fov: 66 })
      const service = check.trading()
      let door
      function stand(id, d, offset = 0) {
        let e = (door = service.address(id))
        landAt(x + e.x + d * e.s + offset * e.c, z + e.z + d * e.c - offset * e.s, -e.yaw, -0.117)
      }
      function coords() {
        const u = p.x - x - door.x,
          v = p.z - z - door.z
        return [u * door.c - v * door.s, u * door.s + v * door.c, p.y - 1.72 - door.y]
      }
      async function go(n, turn = 0) {
        const prev = coords()
        p.yaw = -door.yaw + turn
        let wait = false,
          visits = 0,
          path = []
        for (let k = 0; k < n; k++) {
          move(1 / 80)
          service.tick(p, p.now)
          if (!wait && service.current) {
            wait = true
            await service.current.r.preparing
          }
          if (service.current?.inside) visits++
          if (k % 8 === 0) path.push([...coords(), service.current?.angle])
        }
        return {
          prev,
          path,
          last: coords(),
          visits,
          keys: [...keys],
          inside: !!service.current?.inside,
          on: !!service.current,
        }
      }
      window.walk = { stand, go, coords }
      stand(405504, 2.185)
    },
    { x: bell.x, z: bell.z },
  )
  console.log('ready')
  async function see(name) {
    const state = await page.evaluate(() => {
      const { p, frame, renderer, scene } = check
      frame(performance.now(), undefined, p.now)
      const gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      const visible = scene.children.filter(
        (o) => o.visible && o.layers.isEnabled(0) && o.userData?.kind === 'shop-shop',
      ).length
      const action = document.getElementById('elevator').hidden
        ? ''
        : document.getElementById('liftlabel').innerText
      const label = document.getElementById('place').innerText
      const shop = check.trading()
      return {
        coord: walk.coords(),
        inside: shop.current?.inside,
        angle: shop.current?.angle,
        visible,
        action,
        label,
        gl: gl.getError(),
        kit: shop.details(),
        sheltered: p.sheltered,
      }
    })
    report.frames.push({ name, ...state })
    console.log(
      name,
      state.action,
      state.label,
      state.coord.map((x) => +x.toFixed(3)),
      state.angle,
      state.visible,
      state.sheltered,
    )
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94, timeout: 90000 })
    assert.equal(state.gl, 0)
    assert.equal(report.errors.length, 0)
    return state
  }
  const action = await see('threshold')
  assert.match(action.action, /Open Silver & Light/i)
  await page.keyboard.press('x')
  assert.ok(await page.evaluate(() => !!check.trading().current))
  async function walkTo(n, turn = 0, key = 'w') {
    if (key) await page.keyboard.down(key)
    const result = await page.evaluate(([n, turn]) => walk.go(n, turn), [n, turn])
    if (key) await page.keyboard.up(key)
    report.paths.push(result)
    console.log(
      'steps',
      n,
      result.keys,
      'to',
      result.last.map((x) => +x.toFixed(3)),
      result.visits,
    )
    return result
  }
  await walkTo(32, 0, null)
  const middle = await see('swing')
  assert.ok(middle.angle > 0.24 && middle.angle < 0.92)
  const journey = await walkTo(157)
  const clerk = await see('counter')
  assert.ok(journey.visits > 19 && journey.inside && clerk.visible === 1 && journey.last[1] < -2.4)
  assert.ok(clerk.sheltered)
  assert.match(clerk.label, /silver/i)
  await page.evaluate(() => (check.settings.weather = 5))
  await walkTo(21, Math.PI, null)
  const back = await see('outward')
  assert.ok(await page.evaluate(() => document.getElementById('rain').hidden))
  const exit = await walkTo(210, Math.PI)
  assert(!exit.inside && exit.last[1] > 0.2)
  await walkTo(108, Math.PI, null)
  const closed = await see('left')
  assert(!closed.visible)
  assert.ok(await page.evaluate(() => !document.getElementById('rain').hidden))
  await page.evaluate(() => walk.stand(405504, 2.653, 0.137))
  const approach = await walkTo(125)
  assert.ok(approach.inside)
  const automatic = await see('automatic')
  assert.ok(automatic.inside && automatic.visible === 1)
  await page.evaluate(() => check.mode('fly'))
  const flight = await see('above')
  assert(!flight.visible && flight.coord[2] > 10)
  console.log('All visits passed')
} finally {
  writeFileSync(out + '/visit.json', JSON.stringify(report, null, 2))
  await browser.close()
}
