import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'

await excursion('penaltyUI', async ({ page, key, click, shot, options }) => {
  const size = (width, height) => page.setViewportSize({ width, height })
  async function enter(e) {
    await page.evaluate(
      ({ bell, e }) => {
        const { landAt, move, settings } = check
        Object.assign(settings, { hour: e === 1 ? 16.4 : 20.25, scale: '.985', weather: 0 })
        document.getElementById('hud').hidden = false
        landAt(bell.x - 239.813 + e * 31.18, bell.z - 701, (e * Math.PI) / 2, -0.09)
        for (let i = 0; i < 16; i++) move(1 / 60)
      },
      { bell, e },
    )
  }
  async function view(name, steps = 0) {
    const data = await page.evaluate(
      ({ visible, steps }) => {
        const { p, U, frame, move } = check
        for (let i = 0; i < steps; i++) move(1 / 60)
        if (visible) frame(performance.now(), undefined, p.now + 0.011)
        else p.pastime?.display?.()
        const c = p.pastime,
          l = c?.state,
          b = c?.football?.shot
        const $ = (id) => document.getElementById(id)
        const cut =
          c &&
          [...document.querySelectorAll('#pastime button')]
            .filter((el) => {
              const a = el.getBoundingClientRect()
              return (
                a.width &&
                (a.left < -0.5 ||
                  a.right > innerWidth + 0.5 ||
                  a.top < -0.5 ||
                  a.bottom > innerHeight + 0.5)
              )
            })
            .map((el) => el.id)
        return {
          label: $('liftlabel')?.textContent,
          position: [p.x, p.y, p.z, p.yaw, p.pitch],
          cut,
          net: U.atGoal.value,
          mode: l?.mode,
          turn: l?.turn,
          hold: l?.hold,
          score: l?.score,
          guard: l?.guard,
          aim: l?.aim,
          paused: l?.paused,
          shot: b?.t,
          target: b?.aim,
          dive: b?.dive,
          events: b?.events.map((e) => e.kind),
          best: l?.best,
          goal: b?.goal,
          prompt: $('fcVerdict')?.textContent,
          angle: l?.projection,
        }
      },
      { steps, visible: !!name },
    )
    if (name) await shot(name, data)
    assert(!data.cut?.length)
    return data
  }
  await enter(1)
  const previous = await view('join')
  assert.match(previous.label, /football/i)
  await key('b')
  await key('x')
  let start = await view('take', 2)
  assert.equal(start.mode, 'ready')
  await key('q')
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowUp')
  await view(null, 15)
  await page.keyboard.up('ArrowUp')
  await view(null, 20)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.down('Space')
  let power = await view('power', 46)
  assert(power.hold && power.aim.power > 0.52 && power.aim.bend < 0)
  await page.keyboard.up('Space')
  const run = await view('approach', 37)
  assert.equal(run.mode, 'flight')
  await view('kick', 33)
  let played = await view('line', 35)
  await key('p')
  let held = await view('pause', 36)
  assert(held.paused && Math.abs(played.shot - held.shot) < 0.04)
  await click('fcResume')
  let finish = await view('verdict', 145)
  assert.equal(finish.mode, 'result')
  await key('r')
  assert.equal((await view('repeat', 39)).mode, 'replay')
  let repeat = await view('slow', 94)
  assert.equal(repeat.mode, 'replay')
  let after = await view('again', 233)
  assert.deepEqual(after.score, finish.score)
  await click('fcContinue')
  const guard = await view('defend', 4)
  assert(guard.guard && guard.net === -1)
  await click('fcGo')
  const targeting = await view('tracking', 65)
  assert.equal(targeting.mode, 'flight')
  const { l, r, b, t } = targeting.angle
  await page.mouse.click(
    l + (0.5 - 0.5 * targeting.target.x) * (r - l),
    t + (0.5 - 0.5 * targeting.target.y) * (b - t),
  )
  let ready = await view('gloves', 24)
  if (ready.dive.start > 1) await key('Space')
  let dive = await view('air', 51)
  assert(dive.dive.start < 0.313)
  let second = await view('saves', 156)
  assert.equal(second.mode, 'result')
  await click('fcContinue')
  await size(390, 844)
  const mobile = await view('tap', 4)
  assert(!mobile.guard && mobile.net === 0)
  const tap = options.includes('fine')
    ? (x, y) => page.mouse.click(x, y)
    : (x, y) => page.touchscreen.tap(x, y)
  await tap(106, 410)
  await tap(315, 804)
  const direct = await view('touch', 22)
  assert.equal(direct.mode, 'flight')
  await size(812, 375)
  await view('side', 43)
  await view('sidecap', 166)
  await click('fcContinue')
  await size(320, 640)
  await view('narrow', 3)
  for (let i = 3; i < 10; i++) {
    const before = await view(i === 4 ? 'tiny' : null, 2)
    assert.equal(before.turn, i)
    await key('Space')
    await view(null, 73)
    if (i % 2) await key('Space')
    let result = await view(i === 9 ? 'fulltime' : null, 273)
    assert.equal(result.mode, 'result', i)
    if (i === 9) assert(result.best >= 5 + result.score[0] - result.score[1])
    await click('fcContinue')
  }
  await size(1111, 760)
  const reset = await view('reset', 5)
  assert.equal(reset.turn, 0)
  assert.deepEqual(reset.score, [0, 0])
  await key('Escape')
  const leave = await view('leave')
  assert(!leave.mode && leave.net === 0)
  for (let i = 0; i < 5; i++) assert(Math.abs(leave.position[i] - previous.position[i]) < 0.034)
  await enter(-1)
  assert.match((await view('west')).label, /football/i)
  await click('elevator')
  const blue = await view('westside', 3)
  assert.equal(blue.mode, 'ready')
  await key('Space')
  await view('underlights', 108)
  await click('fcExit')
  assert(!(await view('exit')).mode)
})
