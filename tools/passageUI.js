import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { stopOutside } from '../src/borough/suites/census.js'
const { PI } = Math
await excursion('passageUI', async ({ page, key, shot, report, options }) => {
  const rooms = await page.evaluate(async () => {
    const { trading, settings } = check
    Object.assign(settings, { scale: '1', fov: 69, hour: 9.381, weather: 0 })
    await trading().guest.summon()
    return trading().rooms
  })
  const r = rooms[+options[0] || 1]
  async function record(name, dt = 0, yaw = null, pitch = null, hud = false) {
    const data = await page.evaluate(
      ({ dt, yaw, pitch, hud }) => {
        const { move, frame, p, U, scene } = check
        document.getElementById('hud').hidden = !hud
        while (dt > 0.00001) {
          const t = Math.min(dt, 1 / 94)
          dt -= t
          p.now += t
          move(t)
        }
        if (yaw != null) p.yaw = yaw
        if (pitch != null) p.pitch = pitch
        frame(performance.now(), undefined, p.now + 0.001)
        const prompt = document.getElementById('elevator')
        return {
          text: prompt.hidden ? null : prompt.innerText.trim().replaceAll('\n', ' '),
          lift: p.lift?.age,
          deck: p.deck?.id,
          y: p.y,
          gates: U.gates.value.toArray(),
          outside: !p.deck && !p.lift,
        }
      },
      { dt, yaw, pitch, hud },
    )
    if (name) await shot(name, data)
    return data
  }
  async function gate(r, hr = 9.38) {
    await page.evaluate(
      ({ x, z, yaw, pitch, hr }) => {
        document.getElementById('hud').hidden = false
        check.settings.hour = hr
        check.landAt(x, z, yaw, pitch)
      },
      { ...stopOutside(r), hr },
    )
  }
  await gate(r)
  await record('entrance', 0, null, null, true)
  await key('x')
  const valid = await page.evaluate(() => check.p.lift?.house)
  assert.ok(valid)
  let previous = 0
  async function leg(name, time, yaw = null, pitch = null, hud = false) {
    const d = await record(name, time - previous, yaw === null ? null : yaw - r.yaw, pitch, hud)
    previous = time
    return d
  }
  await leg('ajar', 0.643)
  await leg('arcade', 1.658)
  await leg('inside', 2.497)
  await leg('post', 3.076, PI - 0.984, -0.114)
  await leg('lift', r.walk - 0.419, PI, -0.031)
  await leg('buttons', r.rise + 0.035, PI + 0.769, -0.097)
  await leg('brass', r.rise + 0.817, PI, 0.141)
  await leg('panel', r.rise + r.cruise * 0.557, PI / 2, -0.077)
  await leg('up', r.dock - 0.481, PI, 0.051, true)
  await leg('entry', r.dock + 0.649)
  await leg('stepIn', r.dock + 1.804)
  const landed = await leg('arrive', r.span + 0.071, null, null, true)
  assert.equal(landed.deck, r.id)
  await record('residence', 0, -r.yaw, 0.164, true)
  await key('x')
  assert.equal(await page.evaluate(() => check.p.lift?.up), false)
  previous = 0
  await leg('return', 0.777)
  await leg('lower', 2.11)
  await leg('cross', r.span - r.rise)
  await leg('vestibule', r.span - 3.403)
  await leg('leave', r.span - 1.549)
  const court = await leg('court', r.span + 0.016, null, null, true)
  assert.ok(court.outside)
  const doors = options.includes('all') ? rooms : [rooms[4], rooms[3], rooms[11]]
  for (let q of doors) {
    await gate(q, q.trade % 2 === 0 ? 21.34 : 14.667)
    await record('gate-' + q.trade, 0, null, null, true)
    await key('x')
    assert.ok(await page.evaluate(() => check.p.lift?.house))
    await key('x')
    const v = await record(options.includes('all') ? 'window-' + q.trade : null, 0, null, null, true)
    assert.equal(v.deck, q.id)
    await record(null, 0, -q.yaw, 0.038, true)
    await key('x')
    assert.equal(await page.evaluate(() => check.p.lift?.up), false)
    await key('x')
    assert.ok(await page.evaluate(() => !check.p.lift && !check.p.deck))
  }
})
