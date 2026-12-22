import assert from 'node:assert/strict'
import { audit as doors } from './doors.js'
import { walkTest } from './foot.js'
import { tractor as shed } from '../../src/tiller.js'
export async function audit(page) {
  const results = {}
  // This test deliberately drives the tractor out of the barn. Restore
  // the shed placement between runs so its collision can be checked again.
  await page.evaluate(initial=>Object.assign(check.tractor,initial),shed)
  const steps = await page.evaluate(() => {
    // Restart the driving checks on the same dry tarmac and traffic
    // phase even when the previous run ended at night in the rain.
    Object.assign(check.p,{now:0,snow:false,rainLevel:0})
    Object.assign(check.settings,{hour:16.11,cycle:3,weather:0})
    check.keys.clear()
    check.landAt(6.1, -25180, -0.12, 0.115)
    // A preceding sweep can end on the far side of the station. Stream
    // and settle the arrival just as a player would, before advancing
    // the next minute of input without any intermediate draw calls.
    check.frame(performance.now(), undefined, 0)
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
    // The no-steering departure from the barn now leaves the bending
    // road and descends a steep grass bank. Keep that physical test.
    p.model = 6
    mode('drive')
    step('bank pull',180,'KeyW')
    step('bank brake',120,'Space')
    step('bank hold',490,'Space')
    // Repeat the unassisted 3 s pull on actual tarmac. This tangent
    // is station 1518 on the reshaped descent, the same location used
    // by the offline tyre tests in road.js.
    landAt(123.394037938,-25444.80000167,-1.321642858)
    mode('drive')
    const hill = { x: p.x, z: p.z, angle: p.heading }
    step('drive', 180, 'KeyW')
    step('hill brake', 120, 'Space')
    step('hill halt', 270, 'Space')
    landAt(hill.x, hill.z, hill.angle)
    mode('drive')
    step('hill approach', 74, 'KeyW')
    step('brake', 120, 'Space')
    // On level tarmac perform the three-second pull and two-second
    // emergency stop with a front-driven road car.
    landAt(7000, -4687.5, Math.PI / 2)
    p.model = 0
    mode('drive')
    step('level pull', 180, 'KeyW')
    step('level stop', 120, 'Space')
    p.model = 6
    mode('fly')
    step('fly', 60, 'KeyE')
    step('fast', 60, 'KeyW ShiftLeft')
    mode('walk')
    step('land', 5)
    landAt(7000, -20312.5, Math.PI / 2)
    mode('drive')
    cruise()
    // Measure a turn in the unwrapped frame. The curving roads travel
    // farther than the bare circumference. Require a genuine return to
    // the starting point after the full eastbound revolution.
    const C=2*Math.PI*15000, x0=p.x,z0=p.z,lap=p.cruise?.distance
    if(!(lap>C))throw Error('Missing connected eastbound circuit')
    let winding=0,passes=0
    for (let i = 0; i < 155000 && p.trip < lap+735; i++) {
      const x=p.x,z=p.z
      move(.1)
      const turn=Math.round((p.x-x)/C)
      const dx=p.x-x-turn*C
      winding+=dx
      passes+=Math.abs(turn)
      if(p.mode!=='drive'||p.wet||Math.hypot(dx,p.z-z)>2.61||!p.cruise?.survey)
        throw Error('Lost the road at '+JSON.stringify([p.trip,p.mode,p.x,p.z,p.y]))
      if(p.trip>=lap&&p.trip-lap<2.62){
        if(Math.abs(winding-C)>3||Math.hypot(p.x-x0,p.z-z0)>3)throw Error('Open route at lap '+[winding,p.x,p.z])
      }
    }
    if (p.trip < lap+735 ||passes<1||p.cruise.crossings<30||Math.abs(winding-C)>742)
      throw Error('Circumference drive stalled at '+[p.trip,winding,passes])
    check.lapReport={km:lap/1000, winding,passes,crossings:p.cruise.crossings}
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
  const lap=await page.evaluate(()=>check.lapReport)
  console.log('Completed', steps.length, 'traversal scenarios',lap)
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
    result['bank pull'].v>19 && result['bank brake'].v<result['bank pull'].v && Math.abs(result['bank hold'].v)<.1,
    Math.abs(result.brake.v) < 0.1 && result['hill approach'].v > 10,
    result.drive.v > 19 && Math.abs(result['hill brake'].v) < result.drive.v * 0.64 &&
      Math.abs(result['hill halt'].v) < 0.1,
    result['level pull'].v > 15 && Math.abs(result['level stop'].v) < 0.1,
    result.fly.y > 200,
    result.fast.v > 700,
    result.land.mode === 'walk',
    result.circle.c === false && Math.abs(result.circle.x - 7000) < 744,
    result.release.c === null,
    result.road.c === true,
    result.pilot.v > 100,
    result.seam.x < 0,
  ]
  console.log('Motion checks', checks)
  if (!checks.every(Boolean))console.log('Unmet travel check',result)
  console.log('Braking runs (m/s)', ['bank pull','bank brake','bank hold','drive', 'hill brake', 'hill halt', 'hill approach', 'brake', 'level pull', 'level stop'].map(k=>result[k].v.toFixed(2)))
  const contacts = await doors(page)
  console.log('Parking, nearby actions and direct links', contacts.summary)
  await page.evaluate(() => {
    const { p, landAt, settings } = check
    Object.assign(settings, { scale: 0.4, weather: 3, cycle: 0 })
    landAt(6.1, -25180, -0.12, 0.115)
    check.frame(performance.now())
  })
  assert(await page.locator('#rain').isVisible())
  await page.evaluate(() => {
    check.mode('drive')
    check.frame(performance.now())
  })
  assert(await page.evaluate(() => check.U.rearMap.value?.image.width > 300))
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
  await page.evaluate(() => check.mode('walk'))
  const extra = await page.evaluate(() => {
    let { p, keys, frame, settings, move, visit, places, takeLift, mode } = check
    const ok = []
    function tick(n, key = '') {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 60)
      keys.clear()
    }
    const draw = () => frame(performance.now())
    document.getElementById('sound').click()
    visit(places[3])
    draw()
    ok.push(p.snow && p.rainLevel === 1)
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
    // Leave the observation window, walk down the aisle and face the
    // vacant booth. Reserved seats must stay with their passengers.
    tick(185,'KeyS')
    tick(18,'KeyD')
    tick(15)
    check.nearby()
    document.getElementById('use').click()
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
    document.getElementById('sound').click()
    return ok
  })
  console.log('Train, glass lifts, skywalk, café, weather and sound checks', extra)
  results.extra = extra
  const boating = await page.evaluate(() => {
    const { p, frame, settings, move, visit, places, keys, ground } = check
    const ok = []
    check.landAt(100, -25839, 0, 0)
    check.nearby()
    document.getElementById('use').click()
    ok.push(p.mode === 'boat' && !!p.boat && ground(p.x, p.z) < -0.42)
    let z = p.z
    check.cruise()
    for (let i = 0; i < 500; i++) move(1 / 60)
    frame(performance.now())
    ok.push(p.v > 8 && Math.abs(p.z - z) > 30 && !!p.cruise)
    keys.add('Space')
    for (let i = 0; i < 190; i++) move(1 / 60)
    keys.clear()
    ok.push(!p.cruise && Math.abs(p.v) < 0.1)
    check.mode('walk')
    move(1 / 60)
    ok.push(p.mode === 'walk' && p.wet)
    check.landAt(100, -25839, 0, 0)
    check.nearby()
    document.getElementById('use').click()
    check.nearby()
    document.getElementById('use').click()
    frame(performance.now())
    ok.push(p.mode === 'walk' && !p.boat && !p.wet && p.y > 2)
    return ok
  })
  console.log('Skiff, steering, swimming and pier checks', boating)
  results.boating = boating
  const orbit = await page.evaluate(() => {
    const { p, frame, move, visit, places, keys, mode } = check
    const ok = []
    const interact = () => document.getElementById('use').click()
    const changeView = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' }))
    function advance(n, key) {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 60)
      keys.clear()
    }
    visit(places[9])
    frame(performance.now())
    ok.push(p.mode === 'walk' && p.deck?.id === 'helios' && Math.abs(p.y - 14461.72) < 1e-5)
    let x = p.x
    interact()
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
    const saved = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, deck: p.deck.id }
    mode('fly')
    ok.push(!p.deck && p.y > 14470)
    interact()
    ok.push(p.deck?.id === 'helios' && p.z === 0)
    p.yaw = -1.57
    interact()
    let reverse = p.x
    advance(lap)
    ok.push(p.belt === -1 && p.v > 10 && Math.abs(p.x - reverse) < 3)
    mode('walk')
    ok.push(!p.deck && !p.belt && p.y < 990)
    visit(saved)
    ok.push(p.deck?.id === 'helios' && p.z > 7.59 && Math.abs(p.z - z) < 0.02)
    mode('fly')
    mode('walk')
    ok.push(p.deck?.id === 'helios')
    interact()
    check.landAt(100, -25839, 0, 0)
    interact()
    ok.push(!p.deck && !p.belt && p.mode === 'boat')
    return ok
  })
  console.log('Helios circuit, jumping, edges, landing and return point checks', orbit)
  results.orbit = orbit
  const polar = await page.evaluate(() => {
    const { p, visit, places, keys, move, frame, mode, landAt } = check
    const ok = []
    const interact = () => document.getElementById('use').click()
    const changeView = () => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' }))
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
    interact()
    ok.push(p.scope?.index === 0 && p.zoom > 1.5)
    changeView()
    ok.push(p.scope?.index === 1 && p.zoom > 3.3)
    changeView()
    ok.push(p.scope?.index === 2 && p.zoom > 6)
    advance(10, 'KeyD')
    ok.push(!p.scope && p.zoom === 1 && p.x > d.x - 36 * d.scale)
    interact()
    interact()
    ok.push(!p.scope && p.zoom === 1 && p.deck === d)
    visit(places[10])
    const saved = { x: p.x, z: p.z, yaw: p.yaw, pitch: p.pitch, deck: p.deck.id }
    mode('fly')
    ok.push(p.mode === 'fly' && p.y > 9390 && !p.deck)
    mode('walk')
    ok.push(p.deck === d && p.y === start.y)
    check.takeLift(p)
    advance(1490)
    ok.push(!!p.lift && p.y < 4850 && p.y > 4580)
    advance(1530)
    ok.push(!p.deck && !p.lift && p.y < 110)
    interact()
    advance(3001)
    ok.push(!p.lift && p.deck === d && p.y === start.y)
    p.yaw = 0
    advance(451, 'KeyW')
    ok.push(p.z - d.z > 14.46 && p.z - d.z < 14.66)
    check.takeLift(p)
    advance(3001)
    ok.push(!p.deck && !p.lift && p.y < 100)
    visit(saved)
    ok.push(p.deck === d && p.x === start.x && p.z === start.z && p.y === start.y)
    p.x = d.x + 11.46 * d.scale
    p.z = d.z - 15.41
    interact()
    check.landAt(100, -25839, 0, 0)
    interact()
    ok.push(p.mode === 'boat' && !p.scope && !p.deck)
    return ok
  })
  console.log('Observatory deck, scopes and radial lift', polar)
  results.polar = polar
  const farm = await page.evaluate(() => {
    const { p, landAt, mode, keys, move, frame, tractor, settings, cruise } = check
    const ok = []
    const advance = (n, key) => {
      if (key) keys.add(key)
      for (let i = 0; i < n; i++) move(1 / 90)
      keys.clear()
    }
    const use = () => document.getElementById('use').click()
    const show = () => frame(performance.now(), undefined, p.now)
    settings.scale = '.49'
    landAt(40, -25257, 1.61, -0.14)
    show()
    ok.push(!document.getElementById('use').hidden)
    use()
    ok.push(p.mode === 'tractor' && p.x === tractor.x && p.y > 128.7)
    show()
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' }))
    ok.push(Math.cos(p.yaw - p.heading) < -0.99)
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyC' }))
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
    use()
    ok.push(p.mode === 'walk' && Math.hypot(p.x - tractor.x, p.z - tractor.z) > 1.6)
    use()
    ok.push(p.mode === 'tractor' && Math.abs(tractor.z - z0) < 2.9)
    mode('fly')
    ok.push(p.mode === 'fly' && p.y > tractor.y + 13)
    return ok
  })
  console.log('Farm, throttle, reverse, dismount and recovery', farm)
  results.farm = farm
  await page.evaluate(initial=>Object.assign(check.tractor,initial),shed)
  const secondLevel = await page.evaluate(() => {
    const { p, landAt, frame, settings, move, keys } = check
    const ok = []
    const tick = (n) => {
      for (let j = 0; j < n; j++) move(1 / 90)
    }
    const show = () => frame(performance.now(), undefined, p.now)
    const btn = document.getElementById('use')
    landAt(46.23, -25260.71, 0.093, 0.249)
    show()
    const base = p.y
    ok.push(!btn.hidden && document.getElementById('verb').innerText === 'Climb up')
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
    show()
    ok.push(btn.hidden && !!p.climb)
    tick(326)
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
  results.secondLevel = secondLevel
  results.motion = checks
  const failed = Object.entries(results).flatMap(([group, row]) =>
    row.map((v, i) => (v ? null : group + '[' + i + ']')).filter(Boolean),
  )
  assert.deepEqual(failed, [])
  const walk = await walkTest(page)
  return {
    summary: { scenarios: steps.length, groups: Object.keys(results).length, walks: walk.length,lap },
    steps,
    results,
    walk,
  }
}
