import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { excursion } from '../shops/outing.js'
import { fairTools } from './checks.js'
import { bench } from '../../src/peach/table.js'
import { stalls } from '../../src/peach/sites.js'
import { marks } from '../../src/peach/throw.js'
import { invitations } from '../../src/peach/sunday.js'
import { common } from '../../src/peach/bearings.js'
await excursion('midway', async (env) => {
  const { page, key, out } = env
  const { stand, snap, press, click, step, walk, touch, resize, fine } = fairTools(env)
  const mouse = page.mouse,
    kbd = page.keyboard
  const location = async (n) => {
    const q = invitations[n]
    await stand(q.x - common.x, q.z - common.z, q.yaw, q.pitch, 16.41)
  }
  async function enter(n, first = true) {
    await location(n)
    const initial = await snap((first ? 'start' : 'again') + n, 26, 0.875)
    assert(!initial.wall)
    assert.equal(initial.label, n ? 'Play Lucky Star' : 'Play Ring Toss')
    if (fine) await key('x')
    else await touch('elevator')
    const ready = await snap((first ? 'entered' : 'opened') + n, 13, 0.913)
    assert.equal(ready.contest, 4 + n)
    assert.equal(ready.remaining, 5 + n)
    return { initial, ready }
  }
  async function point(star, id) {
    const { width, height } = page.viewportSize()
    const q = { ...stalls[star ? 5 : 4], y: 110.52 }
    let pose = bench(star, q, width / height).screen(marks(star)[id])
    return [pose.u * width, pose.v * height]
  }
  async function aim(star, id) {
    let xy = await point(star, id)
    if (fine) await mouse.click(...xy)
    else await page.touchscreen.tap(...xy)
  }
  async function prize(name) {
    const [download] = await Promise.all([page.waitForEvent('download'), press('Ticket', 'w')])
    const file = out + '/' + name + '.png'
    await download.saveAs(file)
    const png = readFileSync(file)
    assert.equal(png.readUInt32BE(16), 2000)
    assert.equal(png.readUInt32BE(20), 850)
    assert(png.length > 140000)
    console.log('coupon', download.suggestedFilename(), png.length)
  }
  for (let n = 0; n <= 1; n++) {
    const star = !!n
    const { initial } = await enter(n)
    if (!n) {
      // Normal play. Aim at the central bottle and release by hand.
      await kbd.down('Space')
      let tension = await snap('half', 17, 0.889)
      assert.equal(tension.holding, 'Space')
      assert(Math.abs(tension.energy - 0.228) < 0.02)
      let target = await snap('gold', 20, 0.96)
      assert(Math.abs(target.energy - 0.496) < 0.02)
      await kbd.up('Space')
      const air = await snap('up', 26, 0.931)
      assert(air.live > 0.36)
      await snap('drop', 21, 0.879)
      const score = await snap('first', 42, 0.75)
      assert.equal(score.points, 1)
      assert.equal(score.recent, 10)
      await mouse.move(...(await point(false, 8)))
      await mouse.down()
      await step(38)
      await mouse.up()
      await snap('flight', 26, 0.9)
      const second = await snap('two', 73, 0.95)
      assert.equal(second.points, 4)
      assert.equal(second.recent, 8)
    } else {
      const pos = await page.evaluate(() => {
        const { list } = check.p.pastime.throwing
        return list[8]
      })
      const { width, height } = page.viewportSize()
      const mark = bench(true, { ...stalls[5], y: 110.54 }, width / height).screen(pos)
      await mouse.move(mark.u * width, mark.v * height)
      await mouse.down()
      const state = await snap('target', 6, 1)
      assert(state.holding != null)
      await mouse.up()
      await snap('release', 9, 0.81)
      const hit = await snap('confetti', 12, 0.97)
      assert.equal(hit.points, 3)
      assert.equal(hit.recent, 8)
      await snap('crack', 15, 0.82)
    }
    await press('Replay', 'r')
    await press('Assist', 'v')
    const easy = await snap('help' + n, 17, 0.72)
    assert(easy.assisted && easy.points === 0)
    const choices = star ? [1, 5, 8, 12, 17, 0] : [4, 8, 16, 19, 11]
    const threshold = star ? 16 : 13
    for (let j = 0; j < choices.length; j++) {
      const id = choices[j],
        last = j === choices.length - 1
      await aim(star, id)
      if (j === 1) await snap('strike' + n, star ? 22 : 42, 0.784)
      const state = await snap('lean' + n + j, star ? 62 : 127, 0.805)
      assert.equal(state.recent, id)
      assert.equal(state.points, Math.min(3 * (j + 1), threshold))
      if (last) assert(state.done && state.high === threshold && state.award === 3)
    }
    await prize('print' + n)
    await press('Hide', 'h')
    await snap('prizes' + n, 19, 0.917)
    await press('Show', 'h')
    await press('Replay', 'r')
    await click('Sun')
    await snap('glow' + n, 16, 1)
    await press('Photo', 'k')
    await resize(390, 844)
    const small = await snap('mobile' + n, 29, 0.94)
    assert.equal(small.photos, n + 1)
    await aim(star, 8)
    const result = await snap('small' + n, 129, 0.837)
    assert.equal(result.points, 3)
    await resize(844, 390)
    await snap('wide' + n, 12)
    await resize(1240, 778)
    await press('End', 'x')
    const left = await snap('leave' + n, 31, 0.796)
    assert(!left.open && left.hour === initial.hour && left.weather === initial.weather)
    assert.equal(left.x, initial.x)
    await walk('w', 119)
    const wall = await snap('stop' + n, 6, 0.682)
    assert(!wall.wall)
    assert(Math.abs(wall.x - left.x) < 2.594)
  }
  await location(0)
  await snap('resume', 18)
  await key('x')
  await click('Assist')
  const saved = await snap('best', 13, 0.827)
  assert.equal(saved.high, 13)
  await prize('saved')
  await key('Escape')
  await snap('home', 27)
})
