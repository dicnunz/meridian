import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { suitePoint, housePlan } from '../src/borough/suites/census.js'

await excursion('dwellingUI', async ({ page, key, click, get, shot, report, options }) => {
  const a = await page.evaluate(() => {
    const { p, settings, trading } = check
    Object.assign(settings, { scale: '1', hour: 8.762, weather: 0, fov: 65 })
    return trading().rooms
  })
  const index = 1
  const r = a[index]
  async function layout() {
    return page.evaluate(() => {
      const root = document.getElementById('menu')
      const q = ['found', 'album', 'guildRegister', 'roomHouse', 'roomLocation', 'roomLetter'].map((k) => {
        const a = document.getElementById(k)
        return [k, a.scrollWidth - a.clientWidth]
      })
      return { x: root.scrollWidth - root.clientWidth, y: root.scrollHeight - root.clientHeight, widths: q }
    })
  }
  const hero = async (name) => {
    const q = await layout()
    if (name) await shot(name, q)
    assert.ok(q.x <= 1)
    assert.ok(q.widths.every(([k, v]) => v <= 2))
  }
  const phone = async (w = 390, h = 844) => page.setViewportSize({ width: w, height: h })
  const desk = async () => page.setViewportSize({ width: 1240, height: 778 })
  const draw = async (name) => {
    const metrics = await page.evaluate(async () => {
      const { p, settings, trading, U, frame } = check
      const guest = trading().guest
      const t = performance.now()
      frame(t, undefined, p.now + 0.19)
      await guest.display
      if (p.deck?.suite) {
        await guest.pictures.load()
        await guest.pictures.ready
      }
      frame(t + 0.1, undefined, p.now + 0.1)
      return {
        active: U.guildWindow.value,
        action: document.getElementById('liftlabel').textContent,
        lens: U.silver.value.x,
        visible: U.printLabels.value.toArray(),
        photos: guest.pictures.held.map((v) => v?.title || null),
        id: p.deck?.id || '',
        lift: !!p.lift,
      }
    })
    if (name) await shot(name, metrics)
    return metrics
  }
  const jump = async (u, v, az, pitch, height = 0, hud = true) => {
    const pt = suitePoint(r, u, v, az, pitch, 1.72 + height)
    await page.evaluate((pt) => {
      const { p, trading } = check
      Object.assign(p, pt, {
        v: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        deck: trading().rooms[1],
        landing: false,
        roll: 0,
        mode: 'walk',
        walkRig: null,
        hiker: null,
        cafeSeat: null,
        lift: null,
        zoom: 1,
      })
    }, pt)
    await page.evaluate((hud) => {
      document.getElementById('hud').hidden = !hud
    }, hud)
  }
  const pick = (i) => page.locator('.houseKey').nth(i).click()
  const register = async () => {
    await key('1')
    await click('browseRooms')
    await page.waitForSelector('#guildRegister')
  }
  await register()
  assert.equal(await page.locator('.houseKey').count(), 12)
  await hero('rooms')
  await key('ArrowLeft')
  assert.equal(await get('roomHouse'), a[0].name)
  for (let i = 0; i < a.length; i++) {
    await pick(i)
    assert.equal(await get('roomHouse'), a[i].name)
    if (i === 4) await hero('hill')
  }
  await phone()
  await pick(8)
  await hero('clayPhone')
  await phone(352, 718)
  await pick(3)
  await hero('clothPhone')
  await desk()
  await pick(1)
  await click('roomVisit')
  await page.waitForSelector('#menu', { state: 'hidden' })
  const inside = await draw('home')
  assert.equal(inside.active, 2)
  await register()
  await click('pinHouse')
  assert.ok(await page.locator('#bearing').isVisible())
  await register()
  await pick(2)
  await click('rideHouse')
  let lobby = await draw('lobby')
  assert.ok(lobby.action.includes(a[2].name))
  await key('x')
  assert.ok((await draw()).lift)
  await key('x')
  assert.equal((await draw('tookLift')).active, 3)
  const height = housePlan.mezzanine
  await jump(-3.951, -9.691, -Math.PI * 0.5, -0.129, height, false)
  const figure = await draw('figure')
  assert.equal(figure.lens, 1)
  await jump(1.912, -9.921, -0.009, 0.069, height, false)
  assert.equal((await draw('mirror')).lens, 2)
  await jump(-2.123, -3.061, -1.761, 0.533)
  const large = await draw('before')
  assert.equal(large.action, 'Change print')
  await key('x')
  await hero('mount')
  await key('ArrowRight')
  await click('albumGo')
  const image = await draw('photograph')
  assert.deepEqual(image.visible, [1, 0, 0])
  await jump(-1.963, -7.918, 0.024, 0.112, height)
  assert.equal((await draw('pillow')).action, 'Change print')
  await key('x')
  await key('ArrowLeft')
  await click('albumGo')
  assert.deepEqual((await draw('sleeping')).visible, [1, 1, 0])
  await jump(2.54, -9.109, 0.164, 0.147)
  assert.equal((await draw('studio')).action, 'Change print')
  await key('x')
  await phone()
  await hero('mountPhone')
  await click('albumGo')
  await desk()
  assert.deepEqual((await draw('work')).visible, [1, 1, 1])
  await key('x')
  await click('originalArt')
  assert.deepEqual((await draw('original')).visible, [1, 1, 0])
  if (!options.includes('brief')) {
    await page.reload({ waitUntil: 'commit' })
    await page.waitForFunction(() => window.ready)
    await page.evaluate(async () => {
      await check.trading().guest.summon()
    })
    await jump(-2.123, -3.061, -1.761, 0.533)
    const restored = await draw('restored')
    assert.deepEqual(restored.visible, [1, 1, 0])
    assert.equal(restored.photos[0], image.photos[0])
    await key('i')
    await hero('album')
    assert.equal(await get('exhibitTitle'), 'Lightwell Gallery')
  }
})
