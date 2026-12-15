import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
const address = 409602
await excursion('outfitUI', async ({ page, key, click, get, inspect, shot, report }) => {
  async function preview() {
    await click('caseDo')
    await page.waitForFunction(() => document.getElementById('caseWait').hidden)
    assert.equal(await get('caseDo'), 'Wear outfit')
  }
  const choose = async (n) => {
    await page.locator('.tailorTiles button').nth(n).click()
    await page.evaluate(
      () => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))),
    )
  }
  async function model(name, opt = {}) {
    const data = await page.evaluate((state) => {
      const { p, settings, frame, scene, renderer } = check
      Object.assign(p, state)
      settings.scale = '1'
      frame(performance.now(), undefined, 23.3)
      const actor = scene.children.find((o) => o.userData?.kind === 'traveller')
      const vest = JSON.parse(localStorage.getItem('meridian.fitting.1'))
      return {
        vest,
        walk: p.mode,
        rig: !!p.walkRig,
        active: actor?.visible,
        trainee: actor?.geometry.attributes.position.count,
        full: scene.children.filter((o) => o.userData?.kind === 'traveller').length,
        foot: !!p.footView,
        gear: renderer.info.memory.geometries,
      }
    }, opt)
    assert.equal(data.full, 1)
    assert.equal(data.walk, 'walk')
    assert.ok(data.active)
    await shot(name, data)
    return data
  }
  await inspect(address, 'mannequin')
  await click('caseKeep')
  await preview()
  await shot('fitted')
  await page.locator('#jacketCut').selectOption('1')
  await choose(14)
  await shot('printed')
  await page.setViewportSize({ width: 388, height: 808 })
  await choose(12)
  const scroll = await page.evaluate(() => {
    const m = document.getElementById('menu')
    return { overflow: m.scrollWidth - m.clientWidth, scroll: m.scrollHeight - m.clientHeight }
  })
  assert.ok(scroll.overflow < 2)
  assert.ok(scroll.scroll < 20)
  await shot('phone', scroll)
  await page.setViewportSize({ width: 1260, height: 784 })
  await click('caseDo')
  let data = await model('inside')
  assert.ok(data.foot)
  assert.equal(data.vest.top.cut, 1)
  assert.equal(data.vest.top.fabric, 12)
  await inspect(address, 'straw', false)
  await click('caseKeep')
  await preview()
  await choose(1)
  await shot('crown')
  await click('caseDo')
  data = await model('boater')
  assert.deepEqual(data.vest, { top: { cut: 1, fabric: 12 }, hat: { kind: 'straw', dye: 1 } })
  await page.evaluate(() => {
    const { p, landAt, trading } = check
    trading().shut()
    landAt(-18407.7, 8657, 0.077, -0.091)
    p.hiker = { heading: 3.06, gait: 0.173, speed: 0.12, air: 0, turn: 0, pace: 0 }
  })
  data = await model('outside', { footView: true })
  assert.ok(data.rig)
  await model('inPerson', { footView: false, pitch: -1.36 })
  await key('1')
  await preview()
  await page.locator('#jacketCut').selectOption('2')
  await choose(7)
  await click('caseDo')
  await model('blazer')
  await key('1')
  await preview()
  await page.locator('.tailorActions button').last().click()
  data = await model('pack')
  assert.ok(!data.vest.top)
  await key('1')
  await click('foundNext')
  await preview()
  await page.locator('.tailorActions button').last().click()
  data = await model('reset')
  assert.deepEqual(data.vest, { top: null, hat: null })
  assert.deepEqual(report.errors, [])
})
