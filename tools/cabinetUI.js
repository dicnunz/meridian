import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { suitePoint } from '../src/borough/suites/census.js'
import { cabinetSlot } from '../src/borough/suites/study.js'
import { titleOf } from '../src/borough/stores/ticket.js'

await excursion('cabinetUI', async ({ page, inspect, shot, key, click, get, report }) => {
  const rooms = await page.evaluate(async () => {
    const { trading, p, settings } = check
    await trading().guest.summon()
    Object.assign(settings, { hour: 9.5, fov: 64, weather: 0, scale: '.88' })
    return trading().rooms
  })
  const state = () =>
    page.evaluate(() => {
      const { guest, cabinet } = check.trading()
      return {
        stats: guest.stats,
        loan: guest.loans,
        indices: cabinet.indices(),
        owned: cabinet.owned(),
        stamps: cabinet.stamps,
      }
    })
  async function look(i, at, frame) {
    const r = rooms[i]
    const { y, z } = cabinetSlot(at)
    const pt = suitePoint(r, -3.938, z, -Math.PI * 0.5, Math.atan2(y + 0.154 - 1.72, 1.465))
    const action = await page.evaluate(
      async ({ pt, i }) => {
        const { p, trading, frame, settings } = check
        const t = trading()
        t.shut()
        Object.assign(p, pt, {
          v: 0,
          vx: 0,
          vy: 0,
          vz: 0,
          deck: t.rooms[i],
          landing: false,
          bob: 0,
          roll: 0,
          mode: 'walk',
          cafeSeat: null,
          lift: null,
          walkRig: null,
          zoom: 1,
        })
        document.getElementById('hud').hidden = false
        frame(performance.now(), undefined, p.now + 0.143)
        await t.guest.display
        frame(performance.now(), undefined, p.now + 0.083)
        return document.getElementById('liftlabel').innerText
      },
      { pt, i },
    )
    const now = await state()
    console.log(i, at, action, now.stats.loanMs, now.indices.join(' '))
    if (frame) await shot(frame, { title: action, stats: now.stats })
    return now
  }
  const read = async () => {
    await key('x')
    await page.waitForSelector('#turnRoom', { timeout: 8000 })
    await page.waitForFunction(() => document.getElementById('caseWait').hidden)
    return get('foundTitle')
  }
  let room = 0
  const first = await look(room, 9, 'book')
  const sample = first.loan[9]
  assert.ok(sample)
  assert.equal(await read(), titleOf(sample))
  assert.equal(await get('caseKeep'), 'Visit shop')
  await shot('loan')
  await click('caseKeep')
  assert.deepEqual((await state()).indices, [])
  assert.equal(await page.evaluate(() => !!check.p.deck), false)
  const kept = await inspect(sample.shop, sample.kind)
  await click('caseKeep')
  await key('x')
  assert.deepEqual((await state()).indices, [0])
  const again = await look(room, 0, 'owned')
  assert.equal(titleOf(kept), titleOf(again.owned[0]))
  assert.equal(await read(), titleOf(kept))
  assert.equal(await page.locator('#shelfName').textContent(), 'Shelf 01 · Move')
  await page.locator('#casePosition').selectOption('11')
  assert.equal(await page.locator('#shelfName').textContent(), 'Shelf 12 · Move')
  await shot('moved')
  await key('Escape')
  for (let i = 1; i < 12; i++) {
    let display = await look(i, 11, 'trade' + i)
    assert.deepEqual(display.indices, [11])
    assert.equal(titleOf(display.owned[0]), titleOf(kept))
  }
  assert.equal(await read(), titleOf(kept))
  await page.setViewportSize({ width: 390, height: 844 })
  await shot('phone')
  await page.locator('#casePosition').selectOption('13')
  assert.equal(await page.locator('#shelfName').textContent(), 'Shelf 14 · Move')
  const saved = await state()
  assert.deepEqual(saved.indices, [13])
  assert.equal(saved.stamps, 1)
  await click('caseKeep')
  assert.equal((await state()).stamps, 1)
  assert.deepEqual((await state()).indices, [])
  await shot('returned')
  report.saved = saved
})
