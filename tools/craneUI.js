import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
await excursion('craneUI', async ({ page, shot, key, click, options }) => {
  const view = async (name, n = 0, add = 0.04) => {
    const r = await page.evaluate(
      ({ n, add }) => {
        let { frame, p, move, settings, U } = check
        for (let i = 0; i < n; i++) move(1 / 60)
        frame(performance.now(), undefined, p.now + add)
        const byId = (id) => document.getElementById(id)
        const box = (id) => byId(id)?.getBoundingClientRect()
        let q = p.hoist
        const overlap =
          q && !q.finished
            ? box('winchDown').left < box('gantryPlan').right ||
              (box('hoistStick').right > box('gantryPlan').left && box('hoistStick').top < box('gantryPlan').bottom) ||
              document.querySelector('.winch-print').getBoundingClientRect().right >
                document.querySelector('.winch-side').getBoundingClientRect().left
            : false
        return {
          prompt: byId('liftlabel').textContent,
          control: !!p.pastime,
          step: q?.stage,
          i: q?.i,
          score: q?.total,
          fail: q?.fail,
          t: q?.clock,
          overlap,
          x: q?.x,
          z: q?.z,
          finished: q?.finished,
          pos: [p.x, p.z, p.yaw, p.pitch],
        }
      },
      { n, add },
    )
    if (name) await shot(name, r)
    assert(!r.overlap, name)
    return r
  }
  const size = (width, height) => page.setViewportSize({ width, height })
  await page.evaluate(({ x, z }) => {
    const { p, settings, landAt, move } = check
    document.getElementById('hud').hidden = false
    Object.assign(settings, { weather: 0, scale: '.92', hour: 14.09, fov: 61 })
    landAt(x - 800, z - 27.06, -0.224, 0.194)
    for (let i = 0; i < 20; i++) move(0.016)
  }, bell)
  await view('wide')
  await page.evaluate(({ x, z }) => {
    check.landAt(x - 805, z - 39.083, 0, 0.124)
    for (let i = 0; i < 20; i++) check.move(0.016)
  }, bell)
  const street = await view('approach')
  assert(/crane/i.test(street.prompt))
  await key('x')
  assert.equal((await view('join')).i, 0)
  await page.keyboard.down('Space')
  const miss = await view('miss', 104)
  assert(miss.fail > 0)
  await page.keyboard.up('Space')
  await key('v')
  await view('high', 117)
  await key('v')
  await page.keyboard.down('a')
  let left = await view('left', 106)
  await page.keyboard.up('a')
  assert(left.x < -0.984, left.x)
  const stick = await page.locator('#hoistStick').boundingBox(),
    y = stick.y + stick.height * 0.5,
    x = stick.x + stick.width * 0.5
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 63, y - 31)
  let right = await view('stick', 63)
  await page.mouse.up()
  assert(right.x > left.x + 0.917)
  const pilot = async () =>
    await page.evaluate(() => {
      const { move, p } = check
      let q = p.hoist,
        target = q.stage + 1
      let axis = []
      for (let j = 0; j < 2000 && q.stage < target; j++) {
        const hx = q.tx - q.x,
          hz = q.tz - q.z,
          armed =
            Math.hypot(hx, hz) < 0.152 &&
            Math.hypot(q.tx - q.u, q.tz - q.v) < 0.17 &&
            Math.hypot(q.du, q.dv) < 0.256
        const lower = (!q.contact && armed) || !!axis[2]
        axis = [Math.max(-1, Math.min(1, 1.204 * hx)), Math.max(-1, Math.min(1, 1.204 * hz)), lower]
        p.pastime.pad(
          () => false,
          (k) => k === 0 && lower,
          ...axis.slice(0, 2),
          0,
          0,
          0,
          0,
        )
        move(1 / 72)
      }
      p.pastime.pad()
      return q.stage
    })
  assert.equal(await pilot(), 1)
  await view('accepted')
  await size(390, 844)
  await view('portable', 192)
  await size(320, 640)
  await view('compact')
  await size(812, 375)
  await view('widephone')
  for (let i = 2; i < 7; i++) assert.equal(await pilot(), i)
  const done = await view('win')
  assert(done.score > 470 && done.finished)
  assert(await page.evaluate(()=>document.getElementById('winchReplay').getBoundingClientRect().bottom<=innerHeight))
  await size(1200, 718)
  await view('report')
  await page.locator('#winchReplay').click()
  const restart = await view('again')
  assert.equal(restart.score, 0)
  await key('Escape')
  const back = await view('exit')
  assert(!back.control)
  for (let i = 0; i < 4; i++) assert(Math.abs(street.pos[i] - back.pos[i]) < 0.018)
  await page.evaluate(({ x, z }) => {
    Object.assign(check.settings, { hour: 19.815 })
    check.landAt(x - 509.13, z + 42.961, 0, 0.318)
    for (let i = 0; i < 20; i++) check.move(0.016)
  }, bell)
  await view('smith')
  await click('elevator')
  assert.equal((await view('night')).i, 1)
  await click('winchEye')
  await view('nightHigh')
  await click('winchExit')
  assert(!(await view('nightWalk')).control)
})
