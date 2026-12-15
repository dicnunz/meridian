import { excursion } from './shops/outing.js'
import { strict as assert } from 'node:assert'
import { statSync } from 'node:fs'
await excursion('motorClubUI', async ({ page, key, click, shot, out, options }) => {
  const diagnostic = options.includes('proof')
  page.setDefaultTimeout(30000)
  await page.evaluate(() => {
    document.getElementById('hud').hidden = false
    check.settings.scale = 0.87
    check.settings.cycle = 12
    check.settings.weather = 0
    check.settings.hour = 15.384
  })
  const size = (width, height) => page.setViewportSize({ width, height })
  const pick = (index) => page.locator('#rbChoices button').nth(index).click()
  const tab = (name) => page.locator('[data-rb-tab="' + name + '"]').click()
  async function audit(name) {
    const info = await page.evaluate(async () => {
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      const $ = (id) => document.getElementById(id)
      const extra = []
      const menu = $('menu')
      const result = !$('rbPodium').hidden
      const view = result
        ? ['rbPodium', 'mcTable', 'mcElapsed']
        : [
            'roadBook',
            'rbRallyDetails',
            'rbText',
            'rbFrameLabel',
            'rbCaption',
            'rbAbout',
            'rbName',
            'rbTimeTrial',
          ]
      for (let id of view) {
        const el = $(id)
        if (
          el.scrollWidth > el.clientWidth + 3 ||
          (id !== 'mcTable' && el.scrollHeight > el.clientHeight + 3)
        )
          extra.push([id, el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])
      }
      const action = document.querySelector('.rbActions')
      if (!result && action.scrollWidth > action.clientWidth + 2)
        extra.push(['actions', action.scrollWidth - action.clientWidth])
      const h = document.querySelector('.rbMedia').getBoundingClientRect().height
      return {
        index: check.roadBook.club.selected,
        extra,
        media: h,
        result,
        root: menu.scrollHeight - menu.clientHeight,
      }
    })
    await shot(name, info)
    if (!diagnostic)
      assert(!info.extra.length && info.root < 3 && (info.result || info.media >= 49), JSON.stringify(info))
    return info
  }
  async function drive(name, target, style = 0) {
    const info = await page.evaluate(
      ([target, style]) => {
        const { p, move, frame, settings, keys, roadBook, renderer } = check
        const r = p.trial
        let k = 0
        while (r && k < 72 * 275 && r.at < target && r.status !== 'out' && r.status !== 'done') {
          keys.clear()
          if (style !== 3) {
            keys.add('KeyW')
            if (style !== 1) keys.add('ShiftLeft')
            const a = p.assist
            const g = r.course.gates[r.next],
              leg = r.course.plan.legs[r.leg],
              next = r.course.plan.legs[r.leg + 1]
            if (style !== 2) {
              let f = 0
              if (g.narrow) {
                if (!a) f = g.lane - 1
                else if (a.id === leg.id && !a.edge) f = Math.sign(g.lane - a.wish)
              } else if ((g.lane === 3 && g.at - r.at < 522) || (leg.id >= 4 && next?.exit)) f = 1
              if (f) keys.add(f > 0 ? 'KeyD' : 'KeyA')
            }
          }
          move(1 / 72)
          k++
          if (k % 10 === 0) roadBook.travel(10 / 72)
          if (style === 3 && k > 16) break
        }
        keys.clear()
        if (k % 10) roadBook.travel((k % 10) / 72)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const panel = document.getElementById('rcTrial')
        return {
          height: panel.clientHeight,
          visible: !!panel.getClientRects().length,
          errors: r?.errors,
          clock: r?.time,
          phase: r?.status,
          model: p.model,
          at: r?.at,
          tape: r?.ghost?.trace?.length,
          menu: document.getElementById('menu').open,
          error: gl.getError(),
          lost: gl.isContextLost(),
          hour: settings.hour,
          weather: settings.weather,
          cycle: settings.cycle,
          route: p.assist?.id,
          heading: document.getElementById('rcDemand').textContent,
        }
      },
      [target, style],
    )
    await shot(name, info)
    assert(!info.error && !info.lost)
    return info
  }
  await key('7')
  await tab('rally')
  await page.waitForFunction(
    () => document.getElementById('rbCover').getContext('2d').getImageData(220, 120, 1, 1).data[0] > 0,
  )
  await audit('opening')
  await pick(9)
  await audit('event')
  await click('rbView')
  await audit('course')
  await click('rbView')
  for (let [w, h] of [
    [901, 633],
    [390, 844],
    [320, 568],
    [667, 375],
    [827, 389],
    [1432, 893],
  ]) {
    await size(w, h)
    await audit('event' + w)
  }
  await size(1280, 758)
  await pick(0)
  await page.selectOption('#rbModel', '5')
  await click('rbTimeTrial')
  let state = await drive('grid', 1, 3)
  assert.equal(state.phase, 'ready')
  assert.equal(state.model, 5)
  assert.equal(state.clock, 0)
  assert(state.visible)
  await key('b')
  state = await drive('go', 85)
  assert(state.phase === 'running' && state.visible)
  state = await drive('second', 367)
  await key('Backspace')
  state = await drive('again', 1, 3)
  assert.equal(state.phase, 'ready')
  state = await drive('cross', 646)
  assert(!state.errors)
  state = await drive('finish', 1857)
  assert(state.visible)
  state = await drive('podium', 10000)
  assert(
    state.menu && !state.errors && state.phase === 'done' && state.hour === 15.384 && state.cycle === 12,
  )
  await audit('results')
  const d = page.waitForEvent('download')
  await click('mcPrint')
  await (await d).saveAs(out + '/card.png')
  assert(statSync(out + '/card.png').size > 200000)
  for (let [w, h] of [
    [390, 844],
    [320, 568],
    [667, 375],
    [827, 389],
  ]) {
    await size(w, h)
    await audit('finish' + w)
  }
  await click('mcBack')
  await size(320, 568)
  await audit('saved')
  await click('rbFollow')
  assert.equal(await page.getAttribute('#rbFollow', 'aria-pressed'), 'false')
  await click('rbBest')
  await audit('record')
  await key('Escape')
  await click('rbFollow')
  await size(1280, 758)
  await click('rbTimeTrial')
  state = await drive('shadow', 154, 1)
  assert(state.tape > 600)
  state = await drive('behind', 487, 1)
  state = await drive('miss', 917, 2)
  await key('r')
  state = await drive('left', 0)
  assert(!state.phase && !state.visible)
  await key('7')
  await tab('rally')
  await pick(3)
  await click('rbTimeTrial')
  state = await drive('lost', 4600, 2)
  assert(state.phase === 'out')
  await click('mcTry')
  state = await drive('hold', 957)
  assert(state.visible)
  await size(390, 844)
  state = await drive('turn', 1270)
  assert(!state.errors)
  await size(832, 385)
  state = await drive('under', 1580)
  await size(1280, 758)
  state = await drive('after', 2900)
  state = await drive('other', 9999)
  assert(state.menu && !state.errors && state.phase === 'done')
  await click('mcNext')
  assert.equal((await audit('next')).index, 4)
  await pick(9)
  await click('rbTimeTrial')
  state = await drive('four', 3882)
  assert(!state.errors)
  state = await drive('round', 12000)
  assert(state.menu && !state.errors && state.phase === 'done')
  await audit('last')
  const long = page.waitForEvent('download')
  await click('mcPrint')
  await (await long).saveAs(out + '/final.png')
  assert(statSync(out + '/final.png').size > 200000)
  await click('mcBack')
  await tab('spans')
  assert(await page.locator('#rbCoach').isVisible())
  await tab('drives')
  assert(await page.locator('#rbChoose').isHidden())
  await key('Escape')
  await key('b')
})
