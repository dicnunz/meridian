import { runTraffic } from './motoringTest.js'
import assert from 'node:assert/strict'
await runTraffic('coachUI', async ({ page, frame, press }) => {
  async function launch(a, b) {
    return await page.evaluate(
      ([from, to]) => {
        const { motorway, motorwayTrip, between } = check
        const plan = between(motorway, from, to)
        motorwayTrip(plan, 'coach')
        return plan
      },
      [a, b],
    )
  }
  await page.waitForFunction(() => check.fleetStock() >= 45, {}, { timeout: 50000 })
  let plan = await launch(4, 19)
  let q = await frame('front', 0.2)
  assert(q.stock === 45 && q.riding === 0 && q.mode === 'drive' && q.service === 'Port Aurora')
  await page.evaluate(() => {
    let { p, skipAhead } = check
    skipAhead(p, 1, 15308)
  })
  q = await frame('up', 23.37, 'KeyW Space', { hour: 14.68 })
  assert(q.way && !q.gaps && q.v > 15 && q.v < 27 && q.riding === 0)
  await press('x')
  q = await frame('rise', 0.09, '', { hud: true })
  assert(q.standing)
  q = await frame('reader', 1.86, 'KeyW')
  assert(q.inAisle < 2.176)
  await page.evaluate(() => {
    let p = check.p
    p.yaw = p.heading
  })
  q = await frame('rearRow', 6.2, 'KeyS')
  assert(q.inAisle < -4.61)
  q = await frame('rearDark', 0.35, '', { hour: 22 })
  await press('x')
  q = await frame('backseat', 0.47)
  assert(!q.standing && q.riding === 3)
  for (let i = 0; i < 4; i++) await press('c')
  await page.evaluate(() => {
    let { p } = check
    p.yaw = p.heading + Math.PI - 0.41
  })
  q = await frame('aisle', 0.7, '', { fov: 69 })
  for (let i = 1; i < 7; i++) {
    await press('c')
    q = await frame('seat' + i, 2.32, '', { hour: 15.37 })
    assert(q.riding === i)
  }
  await page.evaluate(() => {
    let p = check.p
    p.yaw = p.heading - 2.452
    p.pitch = -0.017
  })
  await frame('hood', 0.5)
  await frame('night', 0.4, '', { hour: 22.25 })
  await press('c')
  q = await frame('afterDark', 1.3, '', { hour: 22.25, hud: true })
  assert(q.riding === 0)
  await press('r')
  q = await frame('skipped', 0.61)
  assert(q.riding === 0 && q.part === 1 && q.distance > plan.legs[1].at + plan.legs[1].length - 1370)
  await press('r')
  q = await frame('northway', 1.28, '', { hour: 18.63 })
  assert(q.part === 3)
  await press('v')
  q = await frame('wheel', 0.61, 'KeyW')
  assert(q.mode === 'drive' && q.cam === 0 && q.riding == null && q.v > 10 && !q.way)
  plan = await launch(11, 31)
  await press('c')
  q = await frame('till', 422.1, '', { hud: true })
  assert(q.mode === 'drive' && q.way && q.complete && q.riding === 1 && !q.gaps && q.v === 0 && q.jerk < 6)
  await press('r')
  q = await frame('stop', 0.14)
  assert(q.mode === 'walk' && !q.way)
  plan = await launch(19, 33)
  for (let i = 0; i < 5; i++) {
    await press('r')
    q = await frame('advance' + i, 0.11, '', { hud: true })
    if (q.complete) break
  }
  assert(q.complete && q.riding === 0 && q.v === 0)
  await press('f')
  q = await frame('above', 0.31)
  assert(q.mode === 'fly' && !q.way)
  console.log('Cross-country coach checked')
})
