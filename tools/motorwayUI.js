import { runTraffic } from './motoringTest.js'
import assert from 'node:assert/strict'
await runTraffic('motorwayUI', async ({ page, frame, press }) => {
  async function sky(id, s, u = 6.4, h = 6.4) {
    await page.evaluate(
      ([id, s, u, h]) => {
        const { motorway, landAt, p, pose } = check
        const pt = pose(motorway.lanes[id], s, u)
        const side = pt && u < 0 ? -1 : 1
        landAt(pt.x, pt.z, Math.atan2(side * pt.dx, -side * pt.dz), -0.081, 2.3)
        p.y = pt.y + h
      },
      [id, s, u, h],
    )
  }
  await sky(0, 5070)
  await press('v')
  let q = await frame('start', 0, '', { hour: 14.1, hud: true })
  assert(q.route === 0 && q.mode === 'drive')
  await press('r')
  q = await frame('approach', 9.13)
  assert(q.way && q.gaps === 0 && q.high < 0.031)
  await press('c')
  q = await frame('hood', 3.77)
  assert(q.way && q.cam === 1 && q.gaps === 0)
  await press('c')
  await frame('glass', 3.7)
  await press('c')
  q = await frame('chase', 4.66)
  assert(q.cam === 3 && q.route === 0 && q.way)
  q = await frame('hand', 1.03, 'KeyW')
  assert(!q.way && q.route === 0)
  q = await frame('touch', 1.46, 'KeyW KeyD')
  assert(!q.gaps && q.clearance > 1.13)
  q = await frame('brake', 3.42, 'Space')
  assert(q.v < 1)
  await press('v')
  q = await frame('roadside', 0.44)
  assert(q.mode === 'walk' && q.route === 0)
  await page.evaluate(() => document.getElementById('bicycle').click())
  await press('r')
  q = await frame('bike', 7.27)
  assert(q.mode === 'bike' && q.way && q.gaps === 0)
  await frame('cycle', 69.36, '', { hour: 19.1 })
  await page.evaluate(() => document.getElementById('bicycle').click())
  q = await frame('walk', 0.7, 'KeyW')
  assert(q.mode === 'walk' && !q.gaps)
  await press('f')
  assert.equal((await frame('up', 0.5, 'KeyE')).mode, 'fly')
  // A kilometre-high landing and a complete circuit seam.
  await sky(0, -17.3, -6.4, 720)
  await press('v')
  await press('r')
  q = await frame('around', 6.94)
  assert(q.route === 0 && !q.gaps && q.way)
  await sky(0, -26, 10.13, 15)
  await press('v')
  await press('r')
  q = await frame('seam', 5.98)
  assert(q.m < 160 && !q.gaps)
  await page.evaluate(() => {
    const { motorway, between, motorwayTrip } = check
    const get = (name) => motorway.interchanges.findIndex((q) => q.name === name)
    motorwayTrip(between(motorway, get('Bellwether'), get('Linden')))
  })
  q = await frame('starting', 0.14, '', { camera: 3 })
  assert(q.way && q.part === 0 && !q.gaps)
  for (let [j, g] of (await page.evaluate(() => check.p.cruise.plan.legs)).entries()) {
    q = await page.evaluate(
      ([index, n]) => {
        const { p, skipAhead } = check
        return skipAhead(p, index, n)
      },
      [j, g.length * 0.371],
    )
    assert(q)
    q = await frame('segment' + j, 3.3, '', { camera: j % 2 === 1 ? 0 : 3, hour: 15.6 })
    assert(q.way && q.route === g.id && q.gaps === 0 && q.high < 0.059)
  }
  await page.evaluate(() => {
    const { p, skipAhead } = check
    skipAhead(p, 0, 0)
    p.driveCam = 3
  })
  q = await frame('arrived', 316, '', { hud: true })
  assert(q.way && q.complete && !q.v)
  assert(q.gaps === 0 && q.change < 0.031 && q.high < 0.07 && q.jerk < 6.2)
  q = await frame('leave', 1.4, 'KeyW')
  assert(!q.way && q.mode === 'drive' && q.route == null)
  q = await frame('onto', 0.72, 'KeyW')
  assert(!q.way && q.route === 176)
  console.log('Motorway controls passed')
})
