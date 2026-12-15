import { runTraffic } from './motoringTest.js'
import assert from 'node:assert/strict'
await runTraffic('laneUI', async ({ page, press, frame }) => {
  async function sky(id, range, lane, speed = 0) {
    await page.evaluate(
      ({ id, range, lane }) => {
        const { motorway, p, landAt, pose } = check
        const l = motorway.lanes[id].link
        const r = l.from.road,
          side = l.from.side
        const pt = pose(r, l.from.s - range * side, side * [2.67, 6.4, 10.13][lane])
        landAt(pt.x, pt.z, Math.atan2(side * pt.dx, -side * pt.dz), -0.079, 2.17)
        p.y = pt.y + 4.1
      },
      { id, range, lane },
    )
    await press('v')
    await page.evaluate((speed) => {
      check.p.v = speed
      check.p.driveCam = 3
    }, speed)
  }
  const until = (id, station = -1) =>
    page.evaluate(
      ([id, station]) => {
        const { p, move, motoring, keys } = check
        keys.add('KeyW')
        keys.add('ShiftLeft')
        let q
        for (let n = 0; n < 72 * 66; n++) {
          move(1 / 72)
          q = motoring(p)
          if (!q) throw Error('Lost pavement')
          if (q.r.id === id && q.s > station) break
        }
        keys.clear()
        return q.r.id
      },
      [id, station],
    )
  const options = { hud: true, hour: 16.6 }
  const steering = () =>
    page.evaluate(() => {
      const a = check.p.assist
      return (
        a && {
          lane: a.lane,
          wish: a.wish,
          waiting: a.waiting,
          open: a.open,
          tag: a.exitLabel,
          signal: a.action,
        }
      )
    })
  await sky(4, 1202, 1, 31)
  let q = await frame('middle', 0.1, 'KeyW', options)
  assert(q.route === 0 && !q.way && q.mode === 'drive')
  assert.equal((await steering()).lane, 1)
  await frame('turn', 0.208, 'KeyA KeyW', options)
  assert.equal((await steering()).wish, 0)
  q = await frame('left', 2.45, 'KeyW', options)
  assert(Math.abs(q.offset - 2.67) < 0.17)
  await page.locator('#rcLanes button').nth(2).click()
  q = await frame('cross', 1.321, 'KeyW ShiftLeft', options)
  assert.equal((await steering()).wish, 2)
  q = await frame('right', 5.11, 'KeyW ShiftLeft', options)
  assert(Math.abs(q.offset - 10.13) < 0.11)
  await frame('open', 6.01, 'KeyW ShiftLeft', options)
  if (!(await steering()).open) await frame('closer', 2.61, 'KeyW ShiftLeft', options)
  assert((await steering()).open)
  await page.locator('#rcBranch').click()
  await frame('exit', 0.46, 'KeyW ShiftLeft', options)
  assert((await steering()).lane === 3)
  assert.equal(await until(4, 66), 4)
  q = await frame('bend', 5.4, 'KeyW ShiftLeft', options)
  assert(q.route === 4 && !q.gaps)
  assert.equal(await until(3), 3)
  q = await frame('merge', 5.95, 'KeyW ShiftLeft', options)
  assert(q.route === 3 && !q.gaps)
  await sky(5, 366, 2, 49)
  await page.setViewportSize({ width: 390, height: 844 })
  await frame('mobile', 0.12, 'KeyW', options)
  q = await frame('chosen', 0.65, 'KeyW KeyD', options)
  assert((await steering()).lane === 3)
  await page.setViewportSize({ width: 816, height: 375 })
  await frame('landscape', 4.8, 'KeyW', options)
  await page.setViewportSize({ width: 1272, height: 716 })
  assert.equal(await until(5), 5)
  q = await frame('hairpin', 6.81, 'KeyW ShiftLeft', options)
  assert(q.route === 5 && !q.gaps)
  assert.equal(await until(3), 3)
  q = await frame('newRoad', 8.13, 'KeyW ShiftLeft', options)
  assert(q.route === 3 && !q.gaps)
  const select = async (v) =>
    page.evaluate((v) => {
      const el = document.getElementById('laneAssist')
      el.value = v
      el.onchange()
    }, v)
  await select('direct')
  q = await frame('direct', 0.12, 'KeyA', options)
  assert.equal(await steering(), null)
  await select('tour')
  q = await frame('recover', 2.21, 'KeyW', options)
  assert((await steering()) && !q.gaps)
  await press('r')
  q = await frame('cruise', 1.7, '', options)
  assert(!(await steering()) && q.way)
  await press('r')
  await frame('retake', 0.41, 'KeyW', options)
  assert(await steering())
  console.log('Passed lane control')
})
