import { oneFile } from './tools/isolated.js'
import { launchOptions } from './tools/chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 820, height: 530 } })
  let errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(420000)
  const preview = await oneFile(page, (process.env.MERIDIAN_BUILD || 'dist') + '/index.html')
  await page.goto(preview.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const steps = await page.evaluate(() => {
    const { p, landAt, keys, move, mode, cruise, ground, frame, settings } = check
    const out = []
    function step(label, n, k) {
      keys.clear()
      if (k) for (let a of k.split(' ')) keys.add(a)
      for (let i = 0; i < n; i++) move(1 / 60)
      keys.clear()
      out.push([label, p.mode, p.x, p.y, p.z, p.v, p.cruise?.along ?? null])
    }
    step('at fence', 120, 'KeyD')
    step('vault fence', 19, 'Space KeyD')
    step('east', 44, 'KeyD')
    step('run', 120, 'KeyW ShiftLeft')
    step('jump', 15, 'Space')
    landAt(32, -25204)
    step('enter house', 225, 'KeyW')
    step('stop at wall', 160, 'KeyW')
    landAt(40, -25236)
    step('barn', 380, 'KeyW')
    mode('drive')
    step('drive', 180, 'KeyW')
    step('brake', 120, 'Space')
    mode('fly')
    step('fly', 60, 'KeyE')
    step('fast', 60, 'KeyW ShiftLeft')
    mode('walk')
    step('land', 5)
    landAt(7000, -20312.5, Math.PI / 2)
    mode('drive')
    cruise()
    // Drive a full circuit including the wrap and delays at town crossings.
    for (let i = 0; i < 155000 && p.trip < 2 * Math.PI * 15000 + 735; i++) move(0.1)
    if (p.trip < 2 * Math.PI * 15000) throw Error('Circumference drive stalled at ' + p.trip)
    step('circle', 1)
    step('release', 1, 'KeyA')
    landAt(2, -25180)
    mode('drive')
    cruise()
    step('road', 3000)
    mode('fly')
    cruise()
    step('pilot', 300)
    landAt(47120, -1562.5, Math.PI / 2, 0, 300)
    step('seam', 120, 'KeyW')
    return out
  })
  console.log('Completed', steps.length, 'traversal scenarios')
  const result = Object.fromEntries(
    steps.map(([label, mode, x, y, z, v, c]) => [label, { mode, x, y, z, v, c }]),
  )
  const checks = [
    result['at fence'].x > 8 && result['at fence'].x < 9.64,
    result['vault fence'].y > result['at fence'].y + 0.32,
    result.east.x > 10,
    result.run.z < -25190,
    result['enter house'].z < -25213,
    result['stop at wall'].z > -25222,
    result.barn.z < -25250,
    result.brake.v < 0.1,
    result.drive.v > 10,
    result.fly.y > 200,
    result.fast.v > 700,
    result.land.mode === 'walk',
    result.circle.c === false && result.circle.x > 7500 && result.circle.x < 8000,
    result.release.c === null,
    result.road.c === true,
    result.pilot.v > 100,
    result.seam.x < 0,
  ]
  console.log('Motion checks', checks)
  for (let [b, id] of [
    ['m', 'atlas'],
    ['/', 'help'],
    ['t', 'settings'],
  ]) {
    await page.keyboard.press(b)
    assert(await page.locator('#' + id).isVisible())
    await page.keyboard.press('Escape')
  }
  await page.click('#atlasBtn')
  await page.click('#save')
  assert(!(await page.locator('#recall').isDisabled()))
  const savedX = await page.evaluate(() => check.p.x)
  await page.locator('#destinations button').nth(3).click()
  await page.click('#target')
  await page.evaluate(() => check.frame(performance.now()))
  assert(await page.locator('#bearing').isVisible())
  await page.click('#bearing')
  await page.click('#atlasBtn')
  await page.locator('#destinations button').nth(5).click()
  await page.click('#travel')
  assert.equal(await page.evaluate(() => check.p.z), 3 * 1562.5)
  await page.click('#atlasBtn')
  await page.click('#recall')
  assert(Math.abs((await page.evaluate(() => check.p.x)) - savedX) < 0.01)
  await page.click('#tune')
  await page.selectOption('#weather', { label: 'Rain' })
  await page.selectOption('#quality', '.4')
  await page.press('#weather', 'Escape')
  await page.evaluate(() => check.frame(performance.now()))
  assert(await page.locator('#rain').isVisible())
  await page.keyboard.press('g')
  await page.click('#fly')
  assert.equal(await page.evaluate(() => check.p.mode), 'fly')
  await page.keyboard.press('v')
  assert.equal(await page.evaluate(() => check.p.mode), 'drive')
  await page.evaluate(() => check.frame(performance.now()))
  assert(await page.locator('#cockpit').isVisible())
  assert.equal(await page.evaluate(() => check.p.driveCam), 0)
  assert(await page.evaluate(() => check.U.rearMap.value?.image.width > 300))
  await page.keyboard.press('c')
  assert.equal(await page.evaluate(() => check.p.driveCam), 1)
  await page.click('#cockpit')
  assert.equal(await page.evaluate(() => check.p.driveCam), 2)
  await page.evaluate(() => check.frame(performance.now()))
  assert(await page.locator('#speed').isVisible())
  await page.keyboard.press('c')
  assert.equal(await page.evaluate(() => check.p.driveCam), 3)
  await page.evaluate(() => check.frame(performance.now()))
  assert(
    await page.evaluate(
      () => check.p.rig.distance > 2.55 && Math.abs(check.p.y - check.U.eye.value.y) > 0.45,
    ),
  )
  await page.keyboard.press('c')
  assert.equal(await page.evaluate(() => check.p.driveCam), 0)
  await page.click('#cruise')
  assert(await page.evaluate(() => !!check.p.cruise))
  await page.keyboard.press('g')
  assert.equal(await page.evaluate(() => check.p.mode), 'walk')
  await page.keyboard.press('b')
  assert(await page.locator('#sound').isChecked())
  await page.keyboard.press('b')
  await page.keyboard.press('h')
  assert(await page.locator('#hud').isHidden())
  await page.keyboard.press('h')
  await page.click('#helpBtn')
  await page.click('#reset')
  assert.equal(await page.evaluate(() => check.p.z), -25180)
  const extra = await page.evaluate(() => {
    let { p, keys, frame, settings, move, visit, places, takeLift, mode } = check
    const ok = []
    function tick(n, key = '') {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 60)
      keys.clear()
    }
    const draw = () => frame(performance.now())
    document.getElementById('audio').click()
    visit(places[3])
    draw()
    ok.push(p.snow && p.rainLevel === 1 && document.getElementById('climate').textContent === 'Snow')
    visit(places[1])
    settings.hour = 21.1
    draw()
    // Port Aurora has measured local lamps in addition to the base street light.
    const { streetLights, streetEmitters } = check.U
    const lamps = streetEmitters.value.filter((v) => v.w > 0 && Math.hypot(v.x - p.x, v.z - p.z) < 90)
    console.log('Port Aurora night', p.x, p.z, streetLights.value.x, streetLights.value.y, lamps.length)
    ok.push(
      !p.snow &&
        streetLights.value.x === 2 &&
        Math.abs(streetLights.value.y - check.ground(p.x, p.z)) < 0.001 &&
        lamps.length > 0,
    )
    mode('rail')
    tick(3)
    draw()
    ok.push(p.mode === 'rail' && p.y > 1056 && p.v > 77)
    ok.push(document.getElementById('rain').hidden)
    document.getElementById('cruise').click()
    ok.push(p.rail.seated)
    tick(90, 'KeyD')
    ok.push(!p.rail.seated && Math.abs(p.rail.side) < 6.46)
    mode('fly')
    ok.push(!p.rail && p.y > 1075)
    for (let site of [1, 5]) {
      visit(places[site])
      draw()
      takeLift(p)
      tick(947)
      ok.push(!p.lift && !!p.deck && p.y > 126)
      let y = p.y
      tick(110, 'KeyS')
      tick(410, 'KeyA')
      ok.push(Math.abs(p.y - y) < 0.001)
      draw()
      takeLift(p)
      tick(921)
      ok.push(!p.lift && !p.deck && p.y < 55)
      draw()
    }
    check.landAt(-22052.495, 29685, 0)
    draw()
    tick(216, 'KeyW')
    draw()
    ok.push(p.z < 29676 && p.sheltered && document.getElementById('rain').hidden)
    tick(302, 'KeyW')
    ok.push(p.z > 29669)
    document.getElementById('audio').click()
    return ok
  })
  console.log('Train, glass lifts, skywalk, café, weather and sound checks', extra)
  assert(extra.every(Boolean))
  const boating = await page.evaluate(() => {
    const { p, frame, settings, move, visit, places, keys, ground } = check
    const ok = []
    visit(places[0])
    document.getElementById('skiff').click()
    ok.push(p.mode === 'boat' && !!p.boat && ground(p.x, p.z) < -0.42)
    let z = p.z
    document.getElementById('cruise').click()
    for (let i = 0; i < 500; i++) move(1 / 60)
    frame(performance.now())
    ok.push(p.v > 8 && Math.abs(p.z - z) > 30 && !!p.cruise)
    keys.add('Space')
    for (let i = 0; i < 190; i++) move(1 / 60)
    keys.clear()
    ok.push(!p.cruise && Math.abs(p.v) < 0.1)
    document.getElementById('walk').click()
    move(1 / 60)
    ok.push(p.mode === 'walk' && p.wet)
    document.getElementById('skiff').click()
    document.getElementById('skiff').click()
    frame(performance.now())
    ok.push(p.mode === 'walk' && !p.boat && !p.wet && p.y > 2)
    return ok
  })
  console.log('Skiff, steering, swimming and pier checks', boating)
  assert(boating.every(Boolean))
  const orbit = await page.evaluate(() => {
    const { p, frame, move, visit, places, keys, mode } = check
    const ok = []
    const press = (id) => document.getElementById(id).click()
    function advance(n, key) {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 60)
      keys.clear()
    }
    visit(places[9])
    frame(performance.now())
    ok.push(p.mode === 'walk' && p.deck?.id === 'helios' && Math.abs(p.y - 14461.72) < 1e-5)
    let x = p.x
    press('elevator')
    let lap = Math.round((2 * Math.PI * (15000 - p.y) * 60) / 10.5)
    advance(lap)
    ok.push(p.belt === 1 && Math.abs(p.x - x) < 3 && p.z === 0)
    advance(1, 'Space')
    advance(381)
    ok.push(p.y > 14468.7 && p.y < 14469.1 && !p.belt)
    advance(443)
    ok.push(Math.abs(p.y - 14461.72) < 1e-5)
    advance(219, 'KeyD')
    ok.push(p.z > 7.59 && p.z <= 7.69)
    let z = p.z
    press('atlasBtn')
    press('save')
    document.querySelector('dialog[open]').close()
    mode('fly')
    ok.push(!p.deck && p.y > 14470)
    press('elevator')
    ok.push(p.deck?.id === 'helios' && p.z === 0)
    p.yaw = -1.57
    press('elevator')
    let reverse = p.x
    advance(lap)
    ok.push(p.belt === -1 && p.v > 10 && Math.abs(p.x - reverse) < 3)
    mode('walk')
    ok.push(!p.deck && !p.belt && p.y < 990)
    press('atlasBtn')
    press('recall')
    ok.push(p.deck?.id === 'helios' && p.z > 7.59 && Math.abs(p.z - z) < 0.02)
    mode('fly')
    mode('walk')
    ok.push(p.deck?.id === 'helios')
    press('elevator')
    press('skiff')
    ok.push(!p.deck && !p.belt && p.mode === 'boat')
    return ok
  })
  console.log('Helios circuit, jumping, edges, landing and return point checks', orbit)
  assert(orbit.every(Boolean))
  const polar = await page.evaluate(() => {
    const { p, visit, places, keys, move, frame, mode, landAt } = check
    const ok = []
    const press = (id) => document.getElementById(id).click()
    function advance(n, key) {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 60)
      keys.clear()
    }
    visit(places[10])
    frame(performance.now())
    const start = { x: p.x, y: p.y, z: p.z }
    const d = p.deck
    ok.push(!!d && d.id === 'cassini' && Math.abs(start.y - 9381.72) < 0.001)
    p.yaw = 0
    advance(600, 'KeyW')
    ok.push(Math.abs(p.z - d.z + 20.21) < 0.084)
    advance(55, 'Space')
    ok.push(p.y > 9383.13)
    advance(71)
    ok.push(Math.abs(p.y - 9381.72) < 0.002)
    visit(places[10])
    p.x = d.x - 36 * d.scale
    p.z = d.z - 15.54
    press('elevator')
    ok.push(p.scope?.index === 0 && p.zoom > 1.5)
    press('cockpit')
    ok.push(p.scope?.index === 1 && p.zoom > 3.3)
    press('cockpit')
    ok.push(p.scope?.index === 2 && p.zoom > 6)
    advance(10, 'KeyD')
    ok.push(!p.scope && p.zoom === 1 && p.x > d.x - 36 * d.scale)
    press('elevator')
    press('elevator')
    ok.push(!p.scope && p.zoom === 1 && p.deck === d)
    visit(places[10])
    press('atlasBtn')
    press('save')
    document.querySelector('dialog[open]').close()
    mode('fly')
    ok.push(p.mode === 'fly' && p.y > 9390 && !p.deck)
    mode('walk')
    ok.push(p.deck === d && p.y === start.y)
    press('elevator')
    advance(1490)
    ok.push(!!p.lift && p.y < 4850 && p.y > 4580)
    advance(1530)
    ok.push(!p.deck && !p.lift && p.y < 110)
    press('elevator')
    advance(3001)
    ok.push(!p.lift && p.deck === d && p.y === start.y)
    p.yaw = 0
    advance(451, 'KeyW')
    ok.push(p.z - d.z > 14.46 && p.z - d.z < 14.66)
    press('elevator')
    press('elevator')
    ok.push(!p.deck && !p.lift && p.y < 100)
    press('atlasBtn')
    press('recall')
    ok.push(p.deck === d && p.x === start.x && p.z === start.z && p.y === start.y)
    p.x = d.x + 11.46 * d.scale
    p.z = d.z - 15.41
    press('elevator')
    press('skiff')
    ok.push(p.mode === 'boat' && !p.scope && !p.deck)
    return ok
  })
  console.log('Observatory deck, scopes and radial lift', polar)
  assert(polar.every(Boolean))
  const farm = await page.evaluate(() => {
    const { p, landAt, mode, keys, move, frame, tractor, settings, cruise } = check
    const ok = []
    const advance = (n, key) => {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 90)
      keys.clear()
    }
    const tap = (id) => document.getElementById(id).click()
    const show = () => frame(performance.now(), undefined, p.now)
    settings.scale = '.49'
    landAt(40, -25257, 1.61, -0.14)
    show()
    ok.push(!document.getElementById('elevator').hidden)
    tap('elevator')
    ok.push(p.mode === 'tractor' && p.x === tractor.x && p.y > 128.7)
    show()
    tap('cockpit')
    ok.push(Math.cos(p.yaw - p.heading) < -0.99)
    tap('cockpit')
    advance(274, 'KeyW')
    ok.push(p.z > -25243.6 && p.z < -25242.6 && p.v > 4.6 && tractor.rotation > 13.4)
    show()
    advance(107, 'Space')
    ok.push(!p.v && p.z > -25243 && p.z < -25235)
    const z0 = p.z
    advance(89, 'KeyS')
    ok.push(p.v < 0 && p.z < z0)
    advance(104, 'Space')
    cruise()
    advance(29)
    ok.push(!!p.cruise && p.v > 0.24)
    advance(21, 'Space')
    ok.push(!p.cruise)
    tap('elevator')
    ok.push(p.mode === 'walk' && Math.hypot(p.x - tractor.x, p.z - tractor.z) > 1.6)
    tap('elevator')
    ok.push(p.mode === 'tractor' && Math.abs(tractor.z - z0) < 2.9)
    mode('fly')
    ok.push(p.mode === 'fly' && p.y > tractor.y + 13)
    return ok
  })
  console.log('Farm, throttle, reverse, dismount and recovery', farm)
  assert(farm.every(Boolean))
  const secondLevel = await page.evaluate(() => {
    const { p, landAt, frame, settings, move, keys } = check
    const ok = []
    const tick = (n) => {
      for (let j = 0; j < n; j++) move(1 / 90)
    }
    const show = () => frame(performance.now(), undefined, p.now)
    const btn = document.getElementById('elevator')
    landAt(46.23, -25260.71, 0.093, 0.249)
    show()
    const base = p.y
    ok.push(!btn.hidden && document.getElementById('liftlabel').innerText === 'Climb to loft')
    btn.click()
    tick(184)
    ok.push(p.climb?.sign === 1 && p.y > base + 0.83 && p.y < base + 3.57)
    tick(147)
    show()
    ok.push(!p.climb && Math.abs(p.y - base - 3.8755) < 0.02 && !btn.hidden)
    btn.click()
    tick(352)
    show()
    ok.push(!p.climb && Math.abs(p.y - base) < 0.02 && !btn.hidden)
    btn.click()
    tick(25)
    btn.click()
    tick(16)
    ok.push(!p.climb && p.y > base + 3.85)
    p.yaw = -Math.PI / 2
    keys.add('KeyW')
    tick(112)
    keys.clear()
    ok.push(p.x < 44.17 && p.y > base + 3.85)
    p.yaw = Math.PI
    keys.add('KeyW')
    tick(126)
    keys.clear()
    ok.push(p.z < -25262.53 && p.y > base + 3.85)
    landAt(-8.56, -25174.244, -0.941, 0)
    show()
    ok.push(!!p.stock && p.stock.distance < 14)
    return ok
  })
  console.log('Ladder, hayloft, safety railing and pasture', secondLevel)
  assert(secondLevel.every(Boolean))
  console.log('interface verified', errors)
  assert.equal(errors.length, 0)
  assert(checks.every(Boolean))
} finally {
  await browser.close()
}
