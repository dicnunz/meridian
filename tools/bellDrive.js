import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { pickupSpot } from '../src/carshare.js'
import { curbFleet } from '../src/borough/parking.js'
const [root = 'dist', out = 'qa/bellDrive', terrain] = process.argv.slice(2)
setHeightMap(fs.readFileSync(terrain))
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 662 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 820))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.log(e)
  })
  const file = await oneFile(page, root + '/index.html')
  await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const press = (key) => page.keyboard.press(key)
  const plot = (x, z, yaw, pitch) => page.evaluate((args) => check.landAt(...args), [x, z, yaw, pitch])
  async function frame(name, dt = 0, key = '') {
    const v = await page.evaluate(
      ([dt, key]) => {
        const { settings, p, frame, keys, move, renderer, blocked } = check
        Object.assign(settings, { hour: 16.59, scale: '1', weather: 1, fov: 68 })
        if (key) keys.add(key)
        let max = 0
        for (let i = 0; i < Math.round(72 * dt); i++) {
          const { x, z } = p
          move(1 / 72)
          max = Math.max(max, Math.hypot(x - p.x, z - p.z))
          p.now += 1 / 72
        }
        if (key) keys.delete(key)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (id) => document.getElementById(id)
        return {
          mode: p.mode,
          driveCam: p.driveCam,
          x: p.x,
          y: p.y,
          z: p.z,
          trip: p.trip,
          max,
          road: p.cruise?.road,
          cruise: !!p.cruise?.urban,
          visits: p.cruise?.urban?.car.visits,
          car: p.borrow?.id,
          gl: gl.getError(),
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          stuck: blocked(p.x, p.y, p.z, 0.29),
        }
      },
      [dt, key],
    )
    console.log(name, v)
    if (name) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
    assert.equal(v.gl, 0)
    assert.equal(errors.length, 0)
    return v
  }
  const fleet = curbFleet()
  const distance = (d) => Math.hypot(d.x - bell.x - 68.5, d.z - bell.z + 28)
  let car = fleet.sort((a, b) => distance(a) - distance(b))[0],
    loc = pickupSpot(car)
  await plot(loc.x, loc.z, loc.yaw, loc.pitch)
  assert.equal((await frame('pickup')).action, 'Get in')
  await press('x')
  let v = await frame('belts')
  assert.equal(v.mode, 'drive')
  assert.equal(v.car, car.id)
  assert.equal(v.action, 'Park car')
  assert(!v.stuck)
  await press('x')
  v = await frame('return')
  assert.equal(v.mode, 'walk')
  assert.equal(v.action, 'Get in')
  assert(!v.stuck)
  await plot(bell.x + 68.5, bell.z + 35, 0, -0.074)
  await press('v')
  v = await frame('wheels')
  assert.equal(v.mode, 'drive')
  await press('r')
  v = await frame('launch', 6.5)
  assert(v.cruise && v.road && v.max < 0.228)
  for (let i = 0; i < 4; i++) {
    await press('c')
    v = await frame(['cockpit', 'hood', 'open', 'chase'][(v.driveCam + 1) % 4], 16 + i * 1.57)
    assert(v.cruise && v.max < 0.228)
  }
  assert(v.visits > 1)
  await page.keyboard.down('d')
  v = await frame('manual', 0.161)
  await page.keyboard.up('d')
  assert.equal(v.cruise, false)
  await page.tap('#cruise')
  v = await frame('resume', 2)
  assert(v.cruise && v.max < 0.223)
  await page.setViewportSize({ width: 385, height: 800 })
  await page.tap('#cruise')
  v = await frame('touch', 0.21)
  assert.equal(v.cruise, false)
  await press('g')
  v = await frame('exit')
  assert.equal(v.mode, 'walk')
  assert(!v.stuck)
  console.log('Verified X and touch, cameras, cruise, takeover and return to walking')
} finally {
  await browser.close()
}
