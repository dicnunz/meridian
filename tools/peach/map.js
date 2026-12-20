import assert from 'node:assert/strict'
import { excursion } from '../shops/outing.js'
import { fairTools } from './checks.js'
import { invitations } from '../../src/peach/sunday.js'
import { planCenter, planScale } from '../../src/peach/survey.js'
import { C, L } from '../../src/land.js'
import { common } from '../../src/peach/bearings.js'
await excursion('fairMap', async (env) => {
  const { page, shot, key } = env
  const { snap, touch, resize, fine } = fairTools(env)
  const go = async (q) => {
    const map = page.locator('#map')
    const b = await map.boundingBox()
    const x = b.x + b.width * (0.5 + ((q.x - planCenter.x) * planScale) / C)
    const y = b.y + b.height * (0.5 + ((q.z - planCenter.z) * planScale) / L)
    if (fine) await page.mouse.click(x, y)
    else await page.touchscreen.tap(x, y)
    const name = await page.textContent('#selected')
    assert(name.includes(q.name), [q.name, name])
  }
  await page.evaluate(() => (document.getElementById('hud').hidden = false))
  await touch('atlasBtn')
  const fair = page.locator('#destinations button').nth(39)
  assert.match(await fair.textContent(), /Peach Oaks/)
  await fair.click()
  await shot('entrance')
  const checkPlan = async (w, h) => {
    await resize(w, h)
    await page.waitForFunction((w) => innerWidth === w, w)
    await touch('findChoice')
    for (let i = 0; i < invitations.length; i++) {
      await go(invitations[i])
      await shot('plan' + w + '_' + i)
    }
    await fair.click()
  }
  await checkPlan(1440, 786)
  await checkPlan(390, 844)
  await checkPlan(704, 396)
  await checkPlan(320, 568)
  await resize(1013, 576)
  await touch('travel')
  const open = await snap('here', 21)
  assert.equal(open.place, 'Peach Oaks Fair')
  const act = ['Play Ring Toss', 'Play Lucky Star', 'Ride wheel', 'Ride carousel', 'Watch trapeze']
  for (let i = 0; i < invitations.length; i++) {
    const where = invitations[i]
    await touch('atlasBtn')
    await go(where)
    await touch('travel')
    const on = await snap('step' + i, 23)
    assert.equal(on.label, act[i])
    assert.equal(on.wall, false)
    assert(Math.hypot(on.x + common.x - where.x, on.z + common.z - where.z) < 0.08)
    if (fine) await key('x')
    else await touch('elevator')
    const active = await snap('on' + i, 37)
    assert(active.open)
    await touch('pkEnd')
    const out = await snap(null, 5)
    assert(!out.open)
  }
})
