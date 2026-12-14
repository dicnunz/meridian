import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { landmarks } from '../src/cityPlans.js'
import { setHeightMap } from '../src/land.js'
import { curbside, pickupSpot } from '../src/carshare.js'
setHeightMap(fs.readFileSync(process.argv[4] || '/tmp/heights'))
const sites = landmarks()
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/coatCheck'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 936, height: 534 } })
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
      console.log(m.text().slice(0, 780))
      errors.push(m.text().slice(0, 700))
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=22')
  await page.waitForFunction(() => window.ready)
  await page.keyboard.press('h')
  await page.evaluate(() => {
    const renderer = check.renderer
    const original = renderer.setRenderTarget.bind(renderer)
    window.captures = new WeakMap()
    renderer.setRenderTarget = (target, ...args) => {
      if (target?.isWebGLCubeRenderTarget) captures.set(target.texture, target)
      return original(target, ...args)
    }
  })
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 95 })
  const frame = async (name, t, waypoint, scale = '1', hour = 14.28, weather = 0, turn = 0) => {
    const status = await page.evaluate(
      ([waypoint, time, scale, hour, weather, turn]) => {
        const { p, settings, frame, visit, renderer, places, U } = check
        if (waypoint != null) visit(waypoint)
        settings.scale = scale
        settings.hour = hour
        settings.weather = weather
        p.yaw += turn
        frame(performance.now(), undefined, time)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        let faces = []
        let rt = captures.get(U.streetCube.value)
        if (rt) {
          const pixels = new Uint8Array(4 * rt.width * rt.height)
          for (let i = 0; i < 6; i++) {
            renderer.readRenderTargetPixels(rt, 0, 0, rt.width, rt.height, pixels, i)
            let n = 0
            for (let j = 0; j < pixels.length; j += 4) n += pixels[j + 1]
            faces.push(Math.round((n * 4) / pixels.length))
          }
        }
        return { coverage: U.around.value.w, faces, gl: gl.getError() }
      },
      [waypoint, t, scale, hour, weather, turn],
    )
    assert.equal(status.gl, 0)
    if (name) {
      await snap(name)
      console.log(name, status)
    }
    return status
  }
  const site = sites[0]
  const parked = curbside(site.x, site.z, 62, 9).find((q) => q.x < site.x)
  const door = pickupSpot(parked)
  const back = (n) => ({ ...door, x: door.x - n * Math.sin(door.yaw), z: door.z + n * Math.cos(door.yaw) })
  await frame('atlas', 6, door)
  for (let i = 1; i < 6; i++) await frame(null, 6 + i * 0.05)
  const seen = await frame('direct', 6.55)
  assert(seen.coverage > 0.99 && seen.faces.length === 6 && seen.faces.every((v) => v > 3))
  await frame('across', 6.63, back(4.84))
  await frame('around', 6.72, null, '1', 14.28, 0, Math.PI)
  const low = await frame('low', 6.9, door, '.54')
  assert(low.coverage === 0)
  await frame('return', 7, door)
  await frame('evening', 18, door, '1', 21.1)
  for (let i = 1; i < 6; i++) await frame(null, 18 + i * 0.05, null, '1', 21.1)
  const afterDark = await frame('nocturne', 18.57, null, '1', 21.1)
  assert(afterDark.coverage > 0.99)
  if (afterDark.faces.length)
    assert(afterDark.faces.reduce((a, b) => a + b) < seen.faces.reduce((a, b) => a + b))
  await frame('rain', 18.72, null, '1', 21.1, 3)
  for (let i = 1; i < 6; i++) await frame(null, 18.72 + i * 0.05, null, '1', 21.1, 3)
  const wet = await frame('drizzle', 19.3, null, '1', 21.1, 3)
  assert(wet.coverage > 0.99)
  console.log({ errors })
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
