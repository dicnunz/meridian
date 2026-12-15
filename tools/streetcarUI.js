import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { commuters } from '../src/borough/lakeside/passage.js'
import { chairs } from '../src/borough/lakeside/saloon.js'
import { bell } from '../src/bell/survey.js'
import { platforms, schedule } from '../src/borough/line.js'
import { depotPosition } from '../src/borough/lakeside/platform.js'
const base = platforms.map((d) => {
  let [x, z] = depotPosition(d, 4.297, 2.274)
  return { x: bell.x + x, z: bell.z + z, yaw: Math.atan2(d.v[0], -d.v[1]) - Math.PI / 2, pitch: -0.132 }
})
await excursion('streetcarUI', async ({ page, report, key, click, get, shot, options }) => {
  const names = options[0]?.split(',') ?? []
  const tick = async (sec = 0, keys = []) =>
    page.evaluate(
      ({ sec, keys }) => {
        const { p, move } = check
        const n = Math.ceil(sec / 0.014)
        for (let k of keys) check.keys.add(k)
        for (let j = 0; j < n; j++) move(sec / n)
        for (let k of keys) check.keys.delete(k)
      },
      { sec, keys },
    )
  const draw = async (name) => {
    const metrics = await page.evaluate(() => {
      const { p, frame, settings, U } = check
      frame(performance.now(), undefined, p.now)
      const q = p.streetcar
      return {
        action: document.getElementById('liftlabel').innerText,
        mode: p.mode,
        greet: !document.getElementById('hello').hidden,
        conversation: document.getElementById('reply').innerText,
        held: q?.id,
        at: q?.event.here.index,
        next: q?.event.next.index,
        eta: q?.event.eta,
        leave: q?.event.departure,
        step: q?.transfer?.time,
        seat: q?.seat,
        view: q?.view,
        target: q?.ticket,
        z: q?.z,
        x: q?.x,
        cover: p.sheltered,
        number: p.municipal?.rows.length,
        w: [p.x, p.y, p.z],
        yaw: p.yaw,
        eye: U.eye.value.toArray(),
        speed: p.v,
        hd: document.getElementById('tramSeat').hidden,
      }
    })
    if (name && (!names.length || names.includes(name))) await shot(name, metrics)
    else console.log(name, metrics.action, metrics.mode, metrics.held, metrics.at, metrics.next)
    assert.ok(metrics.w.every(Number.isFinite) && metrics.eye.every(Number.isFinite))
    return metrics
  }
  const spawn = async (i) =>
    page.evaluate((at) => {
      const { p, settings, landAt, frame, move } = check
      landAt(at.x, at.z, at.yaw, at.pitch)
      Object.assign(settings, { scale: '1', weather: 0, hour: 8.523, fov: 64 })
      document.getElementById('hud').hidden = false
      frame(performance.now(), undefined, 18)
      for (let i = 0; i < 6; i++) move(0.011)
    }, base[i])
  await spawn(1)
  let d = await draw('island')
  if (d.action.includes('Wait')) {
    await key('x')
    d = await draw('open')
  }
  assert.match(d.action, /Board/)
  await key('x')
  await tick(0.477)
  d = await draw('step')
  assert.equal(d.mode, 'streetcar')
  await tick(1.016)
  d = await draw('passenger')
  assert.equal(d.step, undefined)
  assert.equal(d.at, 1)
  assert.ok(d.cover)
  await tick(1.16, ['KeyW'])
  d = await draw('aisle')
  assert.ok(d.z < 3.31)
  await key('Space')
  await tick(1.534)
  d = await draw('seat')
  assert.ok(d.seat >= 0)
  await tick(d.leave + 8)
  d = await draw('liberty')
  assert.ok(d.speed > 1 && d.seat >= 0)
  await key('c')
  d = await draw('desk')
  assert.equal(d.view, 1)
  assert.equal(d.greet, false)
  await page.evaluate(() => (check.p.pitch = -0.803))
  await draw('motorman')
  await key('c')
  d = await draw('orbit')
  assert.equal(d.view, 2)
  await key('c')
  await click('tramSeat')
  await tick(0.691)
  d = await draw('standing')
  assert.ok(d.seat < 0)
  const seat = commuters(d.held)
    .map((k) => chairs[k])
    .sort((a, b) => Math.abs(a.z - d.z) - Math.abs(b.z - d.z))[0]
  await page.evaluate((c) => {
    const p = check.p,
      q = p.streetcar
    const dx = c.x - q.x,
      dz = c.z - q.z
    p.yaw = q.pose.heading - Math.atan2(dx, dz)
    p.pitch = Math.atan2(2.129 - q.y, Math.hypot(dx, dz))
  }, seat)
  d = await draw('neighbour')
  assert.ok(d.greet)
  await key('e')
  await tick(0.62)
  d = await draw('greet')
  assert.ok(d.conversation.length > 10)
  await key('e')
  assert.match(await get('greeting'), /Pinned/)
  await key('x')
  await tick(0.295)
  d = await draw('pulled')
  assert.equal(d.target, 2)
  await key('x')
  d = await draw('cancel')
  assert.equal(d.target, null)
  await key('r')
  d = await draw('market')
  assert.equal(d.at, 2)
  assert.match(d.action, /Step off/)
  await click('elevator')
  await tick(0.413)
  await draw('stepOff')
  await tick(1)
  d = await draw('exit')
  assert.equal(d.mode, 'walk')
  assert.equal(d.number, 1)
  assert.ok(d.hd)
  // Approach from the street, walk over the actual threshold.
  await page.evaluate(() => {
    let p = check.p
    p.yaw = Math.PI
  })
  await tick(0.337, ['KeyW'])
  await tick(1.416)
  d = await draw('foot')
  assert.equal(d.mode, 'streetcar')
  await tick(d.leave + 12)
  await page.evaluate(() => Object.assign(check.settings, { weather: 3, hour: 18.773 }))
  await key('c')
  d = await draw('storm')
  assert.ok(d.cover)
  await page.setViewportSize({ width: 390, height: 844 })
  await click('cockpit')
  d = await draw('phone')
  assert.equal(d.view, 2)
  await click('elevator')
  await click('cruise')
  await tick(1.751)
  d = await draw('alightPhone')
  assert.equal(d.mode, 'walk')
  await page.setViewportSize({ width: 1240, height: 778 })
  await spawn(0)
  d = await draw('platform')
  if (d.action.includes('Wait')) {
    await key('x')
    d = await draw('doors')
  }
  await click('elevator')
  await tick(1.525)
  d = await draw('cabin')
  assert.equal(d.at, 0)
  await key('r')
  await tick(0.113)
  d = await draw('return')
  assert.equal(d.at, 1)
  await key('g')
  d = await draw('leave')
  assert.equal(d.mode, 'walk')
})
