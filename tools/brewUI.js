import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
await excursion('brewUI', async ({ page, key, get, click, inspect, shot, report, options }) => {
  const cafe = 311488,
    oven = 311424,
    orchard = 405568
  const basic = options.includes('brief')
  async function draw(name, delta = 0.5, over = {}, expect = null) {
    const state = await page.evaluate(
      ({ delta, over }) => {
        const { frame, scene, p, settings, U } = check
        settings.scale = '1'
        Object.assign(p, over)
        frame(performance.now(), undefined, p.now + delta)
        const t = p.tasting
        const item = (k) => scene.children.find((v) => v.userData.kind === k)
        return {
          stamp:
            JSON.parse(localStorage.getItem('meridian.tastes.1'))?.filter((v) => v !== null).length || 0,
          label: document.getElementById('liftlabel').textContent,
          now: p.now,
          kind: t?.kind,
          sips: t?.sips,
          lowered: t?.biteAt === null,
          wet: !!p.wet,
          mode: p.mode,
          sight: !!p.walkRig,
          cup: item('hall-sample-cup')?.visible,
          food: !!p.serving?.food,
          steam: item('steam-cup')?.visible,
          dish: item('hall-sample-dish')?.visible,
          slope: p.serving?.slope,
          height: p.serving?.height,
          tint: p.serving?.tint,
          store: check.trading().current?.inside,
        }
      },
      { delta, over },
    )
    if (name) await shot(name, state)
    if (expect)
      for (let [k, v] of Object.entries(expect))
        assert.deepEqual(
          state[k],
          v,
          'Expected ' + k + ' ' + JSON.stringify(v) + ' at ' + name + ' ' + JSON.stringify(state),
        )
    assert.equal(state.mode, 'walk')
    return state
  }
  const phone = () => page.setViewportSize({ width: 390, height: 834 })
  const desktop = () => page.setViewportSize({ width: 1240, height: 778 })
  await inspect(cafe, 'cup')
  assert.equal(await get('caseDo'), 'Pour latte')
  await page.locator('.testTiles button').nth(1).click()
  await click('caseKeep')
  await shot('order')
  await phone()
  await shot('orderPhone')
  await desktop()
  await click('caseDo')
  const carried = await draw(
    'counter',
    0.83,
    { pitch: -0.623, footView: false },
    { kind: 13, cup: true, steam: true, dish: true, label: 'Sip latte' },
  )
  assert.deepEqual(carried.tint, [0.188, 0.499, 0.501])
  await draw('top', 0.066, { pitch: -0.981 })
  await key('x')
  await draw('lift', 0.631)
  await draw('drink', 0.489, {}, { stamp: 1 })
  await draw('return', 0.578)
  await draw('after', 0.7, {}, { sips: 1, label: 'Finish latte', cup: true })
  await key('x')
  await draw('second', 1.327, {}, { stamp: 1 })
  await draw('empty', 1.05, {}, { stamp: 1, dish: false, cup: false, steam: false })
  await key('1')
  assert.equal(await get('caseDo'), 'Pour latte')
  await page.locator('.seeTastes').click()
  assert.equal(await page.locator('.tasteItem').count(), 16)
  assert.equal(await page.locator('.tasteItem.tasted').count(), 1)
  await page.locator('.tasteItem.tasted .tasteOffer').click()
  await shot('tastes')
  await phone()
  await page.locator('.tasteOffer').nth(14).click()
  await shot('tastesPhone')
  const layout = await page.evaluate(() => {
    const menu = document.getElementById('menu')
    return [menu.scrollWidth - menu.clientWidth, menu.scrollHeight - menu.clientHeight]
  })
  console.log('phone layout', layout)
  assert.ok(layout[0] < 3)
  await desktop()
  await click('tastingBack')
  await click('tastingLink')
  assert.equal(await get('tasteCount'), '1 / 16 tasted')
  await click('browseCase')
  await click('caseDo')
  await page.evaluate(() => {
    const { trading, p, landAt } = check
    trading().shut()
    const save = p.tasting
    landAt(-18407.7, 8657, 0.186, -0.077)
    p.tasting = save
    p.hiker = { heading: 3.208, gait: 0.173, speed: 0, air: 0, turn: 0, pace: 0 }
  })
  await draw('terrace', 0.782, { footView: true }, { cup: true, sight: true })
  await key('x')
  await draw('shoulder', 1.146, {}, { cup: true, sight: true })
  await draw(null, 1.4)
  await key('x')
  await draw(null, 2.7)
  if (!basic) {
    for (let [kind, id, name, drink, warm] of [
      ['espresso', cafe, 'crema', true, true],
      ['cider', orchard, 'orchard', true, false],
      ['preserve', orchard, 'jam'],
      ['rye', oven, 'rye'],
      ['cake', oven, 'cake'],
      ['tart', oven, 'berry'],
      ['loaf', oven, 'butter'],
      ['teaTin', oven, 'tea', true, true],
    ]) {
      await inspect(id, kind, false)
      await click('caseDo')
      const s = await draw(
        name,
        0.616,
        { footView: false, pitch: -0.91 },
        { cup: !!drink, steam: !!warm, food: !drink },
      )
      await key('x')
      await draw(null, 2.66, {}, { stamp: s.stamp + 1 })
      if (drink) {
        await key('x')
        await draw(null, 2.66, {}, { stamp: s.stamp + 1, cup: false })
      }
    }
  }
  await key('1')
  await click('browseShops')
  await click('tastingLink')
  await page.locator('.tasteOffer').nth(2).click()
  await page.locator('.tasteDetails:visible button').last().click()
  await draw('visit', 0.321, {}, { cup: false, food: false, steam: false })
  assert.deepEqual(report.errors, [])
})
