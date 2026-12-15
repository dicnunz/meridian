import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { platforms } from '../src/borough/line.js'
import { cardKey } from '../src/borough/lakeside/punch.js'
await excursion('ticketsUI', async ({ page, key, click, get, report, shot, out }) => {
  await page.evaluate(() => {
    const { p, settings } = check
    document.getElementById('hud').hidden = false
    Object.assign(settings, { scale: '1', weather: 0, hour: 16.781, fov: 63 })
  })
  const state = async (dt = 0.088, draw = true) =>
    page.evaluate(
      ({ dt, draw }) => {
        const { p, frame, move } = check
        const n = Math.ceil(dt / 0.011)
        for (let i = 0; i < n; i++) move(dt / n)
        if (draw) frame(performance.now(), undefined, p.now)
        const q = p.streetcar
        return {
          seat: q?.seat,
          number: q?.id,
          reach: q?.ticket,
          mode: p.mode,
          w: p.municipal?.rows,
          x: p.x,
          z: p.z,
          y: p.y,
          action: document.getElementById('liftlabel').innerText,
        }
      },
      { dt, draw },
    )
  const screen = async (name) => {
    const m = await page.evaluate(() => {
      const $ = (id) => document.getElementById(id)
      const ids = [
        'lineGuide',
        'menu',
        'stopList',
        'lineHeading',
        'stopNotes',
        'stopName',
        'punchCount',
        'receipts',
        'lineOptions',
      ]
      const w = Object.fromEntries(ids.map((id) => [id, $(id).scrollWidth - $(id).clientWidth]))
      return {
        w,
        h: $('menu').scrollHeight - $('menu').clientHeight,
        at: $('stopName').innerText,
        n: $('receipts').querySelectorAll('.redeemed').length,
      }
    })
    await shot(name, m)
    assert.ok(Object.values(m.w).every((v) => v <= 2))
    return m
  }
  const save = async (name) => {
    const file = page.waitForEvent('download')
    await click('saveTicket')
    const value = await file
    assert.match(value.suggestedFilename(), /^Lakeside-line-\d-stops\.png$/)
    await value.saveAs(out + '/' + name + '.png')
  }
  const pick = async (i) => page.locator('#stopList button').filter({ hasText: platforms[i].name }).click()
  const size = async (width = 1240, height = 778) => page.setViewportSize({ width, height })
  await key('2')
  assert.equal(await get('stopName'), platforms[0].name)
  await screen('guide')
  await pick(7)
  await click('pinStop')
  await key('2')
  await pick(0)
  await click('rideLine')
  let d = await state(0.39)
  assert.match(d.action, /Wait|Board/)
  await shot('departure', d)
  await key('q')
  await pick(3)
  await screen('trip')
  await click('rideLine')
  d = await state(1.616)
  assert.equal(d.mode, 'streetcar')
  assert.equal(d.reach, 3)
  await shot('next', d)
  await click('lineQ')
  await pick(4)
  await size(390, 844)
  await screen('phone')
  await size(320, 622)
  await screen('small')
  await size(716, 575)
  await screen('tablet')
  await size()
  await click('rideLine')
  d = await state(0.266)
  assert.equal(d.reach, 4)
  await key('q')
  assert.equal(await get('stopName'), platforms[4].name)
  await click('skipLine')
  d = await state(1.477)
  assert.equal(d.mode, 'walk')
  assert.deepEqual(d.w[0].slice(0, 2), [0, 4])
  await shot('lakeside', d)
  for (let i of [5, 6, 7, 1, 2, 3]) {
    await key('q')
    await pick(i)
    await click('skipLine')
    d = await state(1.551, i === 3 || i === 7)
    assert.equal(d.mode, 'walk')
    assert.equal(d.w[0][1], i)
  }
  await key('q')
  await screen('complete')
  assert.equal(
    await get('punchCount')
      .then((s) => s.toLowerCase())
      .then((s) => s.includes('8 of 8')),
    true,
  )
  await save('eight')
  const stored = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), cardKey)
  assert.equal(stored.on | stored.off, 255)
  assert.equal(stored.rows.length, 7)
  assert.ok(stored.metres > 3400)
  await key('Escape')
  await key('x')
  d = await state(1.48)
  if (!d.mode.includes('streetcar')) {
    await key('x')
    d = await state(1.48)
  }
  assert.equal(d.mode, 'streetcar')
  await click('tramSeat')
  d = await state(1.48)
  assert.ok(d.seat >= 0)
  await size(412, 789)
  await shot('seated', d)
  await key('c')
  await key('r')
  d = await state(0.151)
  assert.equal(d.mode, 'streetcar')
  await shot('nextPhone', d)
  await key('q')
  await pick(6)
  await screen('donePhone')
  await key('Escape')
  await key('m')
  await key('Escape')
  await key('g')
  assert.equal((await state(0.1)).mode, 'walk')
})
