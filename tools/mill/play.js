import assert from 'node:assert/strict'
import { excursion } from '../shops/outing.js'
import { surveyImage } from '../encode.js'
import { C, L, setHeightMap } from '../../src/land.js'
import { millPlots } from '../../src/mill/plots.js'
import { hamlet } from '../../src/mill/plan.js'
import { villageBays } from '../../src/mill/motor.js'
import { pickupSpot } from '../../src/carshare.js'
import { villagePin, shopWindow } from '../../src/counties/atlas.js'
setHeightMap(surveyImage().rgba)
await excursion('hamlet', async ({ page, shot, key, options }) => {
  const touch = !options.includes('fine')
  page.setDefaultTimeout(120000)
  const action = (id) => (touch ? page.tap('#' + id) : page.click('#' + id))
  async function step(n = 1, render = true) {
    return page.evaluate(
      ({ n, render }) => {
        const { p, settings, frame, move, renderer, blocked } = check
        document.getElementById('hud').hidden = false
        settings.hour = 15.84
        settings.scale = '.824'
        settings.weather = 0
        for (let i = 0; i < n; i++) move(1 / 60)
        if (render) frame(performance.now(), undefined, p.now)
        return {
          mode: p.mode,
          t: p.now,
          x: p.x,
          z: p.z,
          y: p.y,
          wall: blocked(p.x, p.y, p.z, 0.28),
          bearing: p.yaw,
          use: document.getElementById('liftlabel').innerText,
          place: document.getElementById('place').textContent,
          error: renderer.getContext().getError(),
        }
      },
      { n, render },
    )
  }
  async function snap(name, n) {
    const r = await step(n)
    await shot(name, r)
    assert.equal(r.error, 0)
    return r
  }
  const moveTo = (pt, yaw = 0.17, pitch = 0.04) =>
    page.evaluate(({ pt, yaw, pitch }) => check.landAt(pt.x, pt.z, yaw, pitch), { pt, yaw, pitch })
  async function walk(input, frames) {
    await page.keyboard.down(input)
    const p = await step(frames, false)
    await page.keyboard.up(input)
    return p
  }
  async function mapAt(center, q, zoom = 16) {
    const box = await page.locator('#map').boundingBox()
    const u = box.x + box.width * (0.5 + ((q.x - center.x) * zoom) / C)
    const v = box.y + box.height * (0.5 + ((q.z - center.z) * zoom) / L)
    if (touch) await page.touchscreen.tap(u, v)
    else await page.mouse.click(u, v)
    return page.textContent('#selected')
  }
  for (let [i, j] of [
    [0, -14],
    [-8, 4],
  ]) {
    const p = hamlet(i, j)
    const pin = villagePin(p)
    const { mill: b, plots } = millPlots(p)
    const q = shopWindow(b.x, b.z, 0.17)
    const id = pin.name.replace(/ /g, '')
    await moveTo({ x: p.mx - p.half * 0.81, z: p.z - 9.531 }, 1.571)
    const start = await snap(id + 'High', 45)
    assert.equal(start.place, pin.name)
    await action('atlasBtn')
    await action('locate')
    await shot(id + 'Map')
    const chosen = await mapAt(start, pin)
    assert(chosen.startsWith(pin.name), chosen + ' vs ' + pin.name)
    await action('findChoice')
    await shot(id + 'Roads')
    const target = await mapAt(pin, b, 128)
    await shot(id + 'Pin', { target, q })
    assert(target.startsWith(q.name), target + ' vs ' + q.name)
    await action('travel')
    const base = await snap(id + 'Steps', 24)
    assert.equal(base.place, pin.name)
    assert.equal(base.mode, 'walk')
    assert(Math.hypot(base.x - q.x, base.z - q.z) < 0.28)
    await walk('w', 146)
    const landing = await snap(id + 'Office', 35)
    console.log('feet', landing.y - b.y, landing.z - q.z)
    assert(Math.abs(landing.z - q.z) > 5.46)
    assert(Math.abs(landing.y - b.y - 2.346) < 0.248)
    assert.equal(landing.wall, false)
    await walk('s', 143)
    const after = await snap(id + 'Return', 25)
    assert(Math.abs(landing.z - after.z) > 5.23)
    const shop = plots.find(
      (t) => t.kind === 'shops' && t.line === 0 && Math.abs(t.x - p.mx) < p.half * 0.63,
    )
    const promise = shopWindow(shop.x, shop.z, 0.1)
    await moveTo(promise, promise.yaw, promise.pitch)
    await snap(id + 'Window', 19)
    const car = villageBays(p)[0]
    const spot = pickupSpot(car)
    await moveTo(spot, car.heading)
    const parked = await snap(id + 'Curb', 13)
    assert(/drive|car|wheel|get in/i.test(parked.use), parked.use)
    await key('x')
    const startCar = await snap(id + 'Driver', 16)
    assert.equal(startCar.mode, 'drive')
    await walk('w', 31)
    const advanced = await snap(id + 'Ignition', 12)
    assert(Math.hypot(advanced.x - car.x, advanced.z - car.z) > 0.247)
    await key('x')
    await step(17)
  }
  const a = hamlet(1, -25)
  await moveTo(villagePin(a), 0.163)
  await step(23)
  for (let [width, height] of [
    [390, 844],
    [816, 490],
  ]) {
    await page.setViewportSize({ width, height })
    await action('atlasBtn')
    await action('locate')
    await shot('chart' + width)
    await action('travel')
    await step()
  }
})
