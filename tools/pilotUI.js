import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { platforms } from '../src/borough/line.js'
import { bell } from '../src/bell/survey.js'
import { depotPosition } from '../src/borough/lakeside/platform.js'
const d = platforms[1],
  [x, z] = depotPosition(d, 4.297, 2.274)
const base = { x: bell.x + x, z: bell.z + z, yaw: Math.atan2(d.v[0], -d.v[1]) - Math.PI / 2, pitch: -0.141 }
await excursion('pilotUI', async ({ page, key, click, shot, out, options }) => {
  const fine = options.includes('fine')
  async function certificate(name, count) {
    const file = page.waitForEvent('download')
    await click('logSave')
    const result = await file
    assert.equal(result.suggestedFilename(), 'Lakeside-line-' + count + '-trips.png')
    await result.saveAs(out + '/' + name + '.png')
  }
  const names = options[0]?.split(',') ?? []
  const size = (width = 1240, height = 778) => page.setViewportSize({ width, height })
  const tick = (sec = 0, until = '') =>
    page.evaluate(
      ({ sec, until }) => {
        const { p, move } = check
        const n = Math.ceil(sec * 51)
        for (let i = 0; i < n; i++) {
          move(sec / n)
          const u = p.streetcar?.training
          if (until && (!u || u.advice === until || (until === 'dock' && u.report))) return
        }
        if (until) throw Error('Missed ' + until + ' ' + p.streetcar.training.advice)
      },
      { sec, until },
    )
  const snap = async (name, paint = true) => {
    const info = await page.evaluate((paint) => {
      const { p, frame } = check
      if (paint) frame(performance.now(), undefined, p.now)
      const q = p.streetcar,
        u = q?.training,
        e = q?.event,
        $ = (id) => document.getElementById(id)
      const w = [
        'lineGuide',
        'menu',
        'takeCar',
        'tramSeat',
        'meterFace',
        'orderNote',
        'orderGuide',
        'orderSpan',
        'stopList',
        'ratingName',
        'lineHeading',
        'driveTip',
        'logTotal',
        'lineOptions',
        'place',
      ]
      const over = w.filter((id) => $(id).scrollWidth - $(id).clientWidth > 3)
      return {
        id: q?.id,
        view: q?.view,
        at: e?.here?.index,
        mode: p.mode,
        info: $('orderNote').innerText,
        desc: $('orderGuide').innerText,
        hdr: $('place').innerText,
        action: $('liftlabel').innerText,
        rating: $('ratingName').innerText,
        active: u?.active,
        hold: u?.command,
        dt: e?.departure,
        vel: e?.velocity,
        d: u?.remaining,
        call: u?.bellTime,
        score: u?.report?.score,
        n: p.cabBook?.count,
        step: q?.transfer?.time,
        hidden: $('meterRail').hidden,
        over,
      }
    }, paint)
    if (!names.length || names.includes(name)) await shot(name, info)
    else console.log(name, info.at, info.action, info.view, info.vel, info.over)
    return info
  }
  await page.evaluate((at) => {
    const { p, landAt, frame, settings, move } = check
    document.getElementById('hud').hidden = false
    landAt(at.x, at.z, at.yaw, at.pitch)
    Object.assign(settings, { scale: '1', hour: 8.72, weather: 0, fov: 64 })
    frame(performance.now(), undefined, 18)
    for (let i = 0; i < 9; i++) move(0.012)
  }, base)
  let q = await snap('plinth')
  if (q.action.includes('Wait')) {
    await key('x')
    q = await snap('steps')
  }
  assert.match(q.action, /Board/)
  await key('x')
  await tick(0.56)
  q = await snap('transfer')
  await key('3')
  assert(!(await page.evaluate(() => check.p.streetcar?.training)))
  await tick(0.98)
  q = await snap('rider')
  assert.equal(q.mode, 'streetcar')
  assert.equal(q.step, undefined)
  await key('3')
  await tick(0.04)
  q = await snap('duty')
  assert.equal(q.view, 1)
  assert(q.active && !q.hidden)
  assert.match(q.action, /Hand back/)
  await tick(Math.max(0.1, q.dt + 0.7))
  q = await snap('stand')
  assert(q.vel < 0.01)
  await page.keyboard.down('w')
  await tick(4.619)
  q = await snap('roll')
  assert(q.vel > 3)
  await key('c')
  await tick(5.8)
  q = await snap('reverse')
  assert.equal(q.view, 2)
  await page.keyboard.up('w')
  await key('c')
  await tick(3.784)
  q = await snap('coast')
  await page.keyboard.down('w')
  await tick(80, 'Sound bell')
  await tick(0.194)
  q = await snap('call')
  await key('Space')
  await tick(0.12)
  q = await snap('bell')
  assert(q.call != null)
  await tick(26, 'Brake')
  await tick(0.207)
  q = await snap('brake')
  await page.keyboard.up('w')
  await page.keyboard.down('s')
  await tick(2.44)
  q = await snap('slower')
  await page.keyboard.up('s')
  await page.evaluate(() => {
    const { p, move, keys } = check
    for (let j = 0; j < 6000; j++) {
      const u = p.streetcar.training
      keys.clear()
      if (u.report) break
      if (u.velocity < 0.46) keys.add('KeyW')
      else if (u.remaining < 0.42 + 0.235 * u.velocity + u.velocity ** 2 / 3.374) keys.add('KeyS')
      move(0.017)
    }
    keys.clear()
  })
  await tick(1.11)
  q = await snap('score')
  assert(q.n === 1 && q.score >= 60)
  await key('q')
  q = await snap('record', false)
  assert(q.rating && q.over.length === 0)
  await certificate('log', 1)
  await click('cabLog')
  await snap('ticket', false)
  await click('cabLog')
  await size(390, 844)
  await snap('logPhone', false)
  await size(320, 623)
  await snap('logSmall', false)
  await key('q')
  q = await snap('small')
  await size(390, 844)
  await tick(q.dt + 0.62)
  if (fine) {
    await page.keyboard.down('w')
    await tick(6.71)
    await page.keyboard.up('w')
    await snap('fine')
  } else {
    const box = await page.locator('#openPower').boundingBox()
    assert(box)
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5)
    await page.mouse.down()
    await tick(5.88)
    q = await snap('thumb')
    assert(q.hold === 1 && q.vel > 2.8)
    await page.mouse.up()
    await tick(0.623)
    q = await snap('touch')
    assert.equal(q.hold, 0)
  }
  await size(844, 390)
  await click('cockpit')
  await tick(0.54)
  q = await snap('mobileLandscape')
  await size(559, 327)
  await tick(0.34)
  await snap('short')
  await size(710, 610)
  await snap('tablet')
  await size()
  await key('x')
  await tick(0.055)
  q = await snap('back')
  assert(q.hidden && !q.active && q.view === 0)
  await click('lineQ')
  await click('cabLog')
  await click('logTake')
  await tick(0.288)
  q = await snap('occupy')
  assert.equal(q.view, 1)
  assert(q.active && q.n === 1)
  await key('r')
  await tick(0.16)
  q = await snap('skip')
  assert(!q.active && q.at === 3 && q.n === 1)
  await click('takeCar')
  await tick(0.13)
  q = await snap('fromSeat')
  assert(q.active)
  await key('3')
  await tick(0.16)
  q = await snap('finish')
  assert(q.hidden && !q.active)
  await click('takeCar')
  const results = await page.evaluate(() => {
    const { p, move, keys } = check,
      dt = 1 / 57,
      stops = []
    for (let j = 0; j < 57400 && stops.length < 8; j++) {
      const q = p.streetcar,
        u = q.training
      if (u.approach && u.bellTime == null && u.remaining < 80) document.getElementById('tramSeat').click()
      const v = u.velocity,
        d = 0.24 * v + (0.5 * v * v) / 1.534
      let drive = u.remaining > d + 1.48
      if (u.remaining < 5.17 && v < 0.698) drive = true
      if (u.remaining < 0.685) drive = false
      keys.clear()
      if (drive || j % 7 !== 1) keys.add(drive ? 'KeyW' : 'KeyS')
      move(dt)
      if (u !== q.training) stops.push(q.training.report.score)
    }
    keys.clear()
    return { stops, best: p.cabBook.best }
  })
  console.log('Circuit', results)
  assert.equal(results.stops.length, 8)
  assert(results.best.every((s) => s >= 80))
  await tick(1.97)
  q = await snap('eight')
  await key('q')
  q = await snap('roster', false)
  assert.equal(q.n, 9)
  await certificate('certificate', 9)
})
