import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { statSync } from 'node:fs'
await excursion('touring', async ({ page, click, key, shot, out, options }) => {
  page.setDefaultTimeout(23000)
  const loose = options.includes('loose')
  const choose = (id) => page.locator('#rbChoices button').nth(id).click()
  const tab = (value) => page.locator('[data-rb-tab="' + value + '"]').click()
  const size = (width, height) => page.setViewportSize({ width, height })
  const state = () =>
    page.evaluate(() => {
      const p = check.p,
        c = p.cruise,
        l = check.roadBook.ledger,
        q = check.motoring(p)
      return {
        mode: p.mode,
        seat: c?.passenger?.seat,
        way: !!c?.motorway,
        finished: c?.finished,
        goal: p.highwayGoal,
        bridges: l.count,
        route: q?.r.id,
        s: q?.s,
        speed: p.v,
        covered: l.coverage,
      }
    })
  const frame = async (name, dt = 0.146, snap = true, hour = 15.739) => {
    const info = await page.evaluate(
      ({ dt, hour }) => {
        const { settings, move, frame, p, roadBook, renderer } = check
        Object.assign(settings, { weather: 0, scale: 0.92, fov: 62, hour })
        for (let k = 0; k < Math.ceil(dt * 72); k++) {
          move(1 / 72)
          roadBook.travel(1 / 72)
        }
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          error: gl.getError(),
          lost: gl.isContextLost(),
          label: document.getElementById('place').textContent,
        }
      },
      { dt, hour },
    )
    assert(!info.error && !info.lost)
    const q = await state()
    if (snap) await shot(name, { ...q, label: info.label })
    return q
  }
  async function inspect(name) {
    const audit = await page.evaluate(async () => {
      await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
      const $ = (v) => document.getElementById(v)
      const overflow = []
      for (let id of [
        'roadBook',
        'rbChoices',
        'rbPlanner',
        'rbCaption',
        'rbFrameLabel',
        'rbName',
        'rbSheet',
        'rbKicker',
        'rbAbout',
        'rbActionsInfo',
      ]) {
        const q = $(id)
        if (!q?.getClientRects().length || id === 'rbChoices') continue
        if (q.scrollWidth > q.clientWidth + 3 || q.scrollHeight > q.clientHeight + 3)
          overflow.push([id, q.scrollWidth - q.clientWidth, q.scrollHeight - q.clientHeight])
      }
      const media = document.querySelector('.rbMedia').getBoundingClientRect().height
      const root = $('roadBook').getBoundingClientRect()
      const body = $('menu')
      const action = document.querySelector('.rbActions')
      const cut = action.scrollWidth > action.clientWidth + 3 || body.scrollWidth > body.clientWidth + 3
      const { from, to, distance } = check.roadBook.plan
      return {
        overflow,
        media,
        width: root.width,
        height: root.height,
        extra: body.scrollHeight - body.clientHeight,
        cut,
        from,
        to,
        distance,
      }
    })
    await shot(name, audit)
    if (!loose)
      assert(
        !audit.overflow.length && !audit.cut && !audit.extra && audit.media >= 60,
        JSON.stringify(audit),
      )
    return audit
  }
  await page.evaluate(() => {
    document.getElementById('hud').hidden = false
  })
  await key('7')
  await page.waitForFunction(
    () => document.getElementById('rbCover').getContext('2d').getImageData(146, 258, 1, 1).data[0] > 0,
  )
  await inspect('start')
  await choose(7)
  await inspect('journey')
  await click('rbView')
  await inspect('journeyMap')
  await tab('plan')
  await page.selectOption('#rbFrom', '16')
  await page.selectOption('#rbTo', '4')
  let q = await inspect('custom')
  assert(q.from === 16 && q.to === 4)
  await click('rbSwap')
  q = await inspect('return')
  assert(q.from === 4 && q.to === 16)
  await click('rbWhole')
  await inspect('all')
  await click('rbA')
  const point = await page.evaluate(() => {
    const el = document.getElementById('rbSheet').getBoundingClientRect()
    const pin = check.roadBook.map.targets.find((d) => d.kind === 'district' && d.t.k === 23)
    return { x: el.x + pin.x, y: el.y + pin.y }
  })
  await page.mouse.click(point.x, point.y)
  assert.equal((await inspect('pin')).from, 23)
  await click('rbZoomIn')
  await click('rbFit')
  await inspect('fit')
  await tab('spans')
  await choose(23)
  q = await inspect('wall')
  await click('rbReverse')
  assert.notEqual((await inspect('back')).to, q.to)
  await choose(7)
  await inspect('narrow')
  for (let [w, h] of [
    [1480, 940],
    [930, 708],
    [390, 844],
    [320, 568],
    [667, 375],
    [852, 393],
  ]) {
    await size(w, h)
    await tab('drives')
    await inspect('drive' + w)
    await tab('plan')
    await inspect('route' + w)
    await tab('spans')
    await inspect('span' + w)
  }
  await size(1328, 754)
  if (options.includes('menus')) return
  await tab('drives')
  await choose(0)
  await click('rbCruise')
  q = await frame('autostart', 3.88, true, 17.63)
  assert(q.way && q.route === 0 && q.goal === 0)
  await key('8')
  assert(
    (await page.locator('#roadCue').isHidden()) ||
      (await page.evaluate(() => document.getElementById('navigation').value === 'off')),
  )
  await key('8')
  assert.notEqual(await page.evaluate(() => document.getElementById('navigation').value), 'off')
  q = await frame('through', 23.61, true, 17.9)
  q = await frame('crossed', 18.31)
  assert.equal(q.bridges, 1)
  await key('7')
  await inspect('active')
  await tab('spans')
  await choose(0)
  await inspect('earned')
  if (!loose) {
    await click('rbPrint')
    await shot('print')
    await page.locator('[data-rb-ink="1"]').click()
    await page.waitForFunction(() => !document.getElementById('rbExport').disabled)
    await shot('triple')
    await page.locator('[data-rb-ink="2"]').click()
    await page.waitForFunction(() => !document.getElementById('rbExport').disabled)
    await shot('blue')
    const dl = page.waitForEvent('download')
    await click('rbExport')
    await (await dl).saveAs(out + '/bridge.png')
    assert(statSync(out + '/bridge.png').size > 100000)
    await click('rbBack')
  }
  await tab('plan')
  await page.selectOption('#rbFrom', '11')
  await page.selectOption('#rbTo', '31')
  await click('rbCoach')
  q = await frame('ticket', 9.314)
  assert(q.way && q.seat === 0 && q.goal === 31)
  assert(!(await page.locator('#sector').innerText()).toLowerCase().includes('undefined'))
  await key('c')
  await frame('ticketSide', 2.474)
  await key('m')
  await click('save')
  await shot('atlas')
  await click('zoomAll')
  await shot('world')
  await click('locate')
  await shot('local')
  await key('Escape')
  await frame('seat', 5.356)
  await key('m')
  await click('recall')
  q = await frame('recalled', 0.144)
  assert(q.way && q.seat === 1 && q.goal === 31)
  await key('v')
  q = await frame('hand', 0.266)
  assert(q.mode === 'drive' && !q.way && q.goal === 31)
  await key('r')
  q = await frame('driveAgain', 2.235)
  assert(q.way && q.goal === 31)
  await click('rcForward')
  q = await frame('junction', 2.505)
  assert(q.way)
  await key('7')
  await tab('spans')
  await choose(11)
  await click('rbSky')
  q = await frame('flight')
  assert(q.mode === 'fly' && !q.way)
  await key('m')
  await click('roadMap')
  await tab('plan')
  await page.selectOption('#rbFrom', '22')
  await page.selectOption('#rbTo', '23')
  await click('rbHand')
  q = await frame('manual')
  assert(q.mode === 'drive' && !q.way && q.goal === 23)
})
