import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
await excursion('clubUI', async ({ page, shot, key, click, options }) => {
  const view = async (name, times = 0) => {
    const state = await page.evaluate((times) => {
      const { frame, p, move, settings, U } = check
      for (let i = 0; i < times; i++) move(1 / 60)
      frame(performance.now(), undefined, p.now + 0.03)
      const box = (id) => document.getElementById(id)?.getBoundingClientRect()
      const words = (id) => document.getElementById(id)?.textContent
      let q = p.sailing,
        boat = q?.fleet[0]
      const ui = p.pastime?.state
      const pressed = ui?.phase === 'race'
      const overlap =
        pressed && (box('rcTiller').right > box('rcSheet').left || box('rcPilot').right > innerWidth)
      const board =
        ui?.phase === 'choose' ? box('rcStart') : ui?.phase === 'results' ? box('rcAgain') : null
      return {
        control: !!ui,
        prompt: words('liftlabel'),
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        pitch: p.pitch,
        phase: ui?.phase,
        paused: ui?.paused,
        auto: ui?.auto,
        view: ui?.mode,
        course: q?.race,
        heat: q?.t,
        marks: boat?.target,
        angle: boat?.a,
        t: boat?.finish,
        helm: boat?.helm,
        record: ui?.record?.time,
        progress: ui ? words('rcEvent') : '',
        overlap,
        cut: board && board.bottom > innerHeight,
      }
    }, times)
    await shot(name, state)
    assert(!state.overlap, name + ' overlaps')
    assert(!state.cut, name + ' cut')
    return state
  }
  const size = (width, height) => page.setViewportSize({ width, height })
  await page.evaluate(({ x, z }) => {
    const { p, settings, landAt, move } = check
    document.getElementById('hud').hidden = false
    Object.assign(settings, { weather: 0, scale: '.96', hour: 14.51, fov: 61 })
    landAt(x - 1086.047, z + 44.591, 0.013, -0.124)
    for (let i = 0; i < 20; i++) move(0.016)
  }, bell)
  const original = await view('walk')
  await key('b')
  assert(/sailboats/i.test(original.prompt))
  await key('x')
  assert.equal((await view('pick')).phase, 'choose')
  await key('ArrowRight')
  assert.equal((await view('next')).course, 1)
  await page.locator('[data-course="2"]').click()
  await size(390, 844)
  assert.equal((await view('choose')).course, 2)
  await size(812, 375)
  await view('choices')
  if (!options.includes('fine')) {
    await click('rcStart')
    await size(320, 640)
    await view('third', 205)
    const a = await page.locator('#rcTiller').boundingBox()
    await page.mouse.move(a.x + a.width * 0.5, a.y + a.height * 0.5)
    await page.mouse.down()
    await page.mouse.move(a.x + a.width * 0.8, a.y + a.height * 0.3)
    const turn = await view('tack', 38)
    assert(turn.helm > 0.39 && !turn.auto)
    await page.mouse.up()
    await click('rcReset')
  }
  await size(1240, 778)
  await key('1')
  await key('Enter')
  assert.equal((await view('count', 33)).phase, 'race')
  await view('go', 156)
  await page.keyboard.down('Space')
  const pilot = await view('sail', 226)
  assert(pilot.heat > 2.8)
  await key('v')
  assert.equal((await view('rig', 72)).view, 1)
  await key('v')
  assert.equal((await view('chart', 54)).view, 2)
  await key('v')
  await size(390, 844)
  await view('phone', 173)
  await size(320, 640)
  await view('compact', 41)
  await size(812, 375)
  await view('widephone', 112)
  await view('finish', 60 * 39)
  await page.keyboard.up('Space')
  await size(1240, 778)
  const result = await view('finishCard')
  assert(result.record && result.t && result.phase === 'results')
  await click('rcAgain')
  assert.equal((await view('again', 16)).phase, 'race')
  await page.keyboard.down('s')
  await page.keyboard.down('d')
  const changed = await view('trim', 182)
  await page.keyboard.up('s')
  await page.keyboard.up('d')
  assert(!changed.auto && changed.helm > 0.278)
  await key('p')
  const held = await view('pause', 64)
  assert(held.paused && Math.abs(changed.heat - held.heat) < 0.093)
  await key('p')
  await key('t')
  await key('g')
  assert((await view('resume', 14)).auto)
  await click('rcReset')
  await view('best')
  await key('Escape')
  let edge = await view('leave')
  assert(!edge.control)
  for (let label of ['x', 'y', 'z', 'yaw', 'pitch'])
    assert(Math.abs(original[label] - edge[label]) < 0.035, label)
  await page.evaluate(({ x, z }) => {
    Object.assign(check.settings, { hour: 20.78 })
    check.landAt(x - 1072.137, z + 5.61, -Math.PI * 0.5, 0.051)
    for (let i = 0; i < 20; i++) check.move(0.016)
  }, bell)
  let side = await view('night')
  assert(/sailboats/i.test(side.prompt))
  await click('elevator')
  await page.locator('[data-course="1"]').click()
  await click('rcStart')
  const assist = await page.locator('#rcPilot').boundingBox()
  await page.mouse.move(assist.x + 20, assist.y + 30)
  await page.mouse.down()
  const heat = await view('nightheat', 520)
  assert(heat.marks >= 1)
  await page.mouse.up()
  await click('rcLeave')
  assert(!(await view('end')).control)
})
