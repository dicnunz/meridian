import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
await excursion('tennisUI', async ({ page, key, click, shot }) => {
  const frame = async (name, steps = 0) => {
    const state = await page.evaluate((steps) => {
      const { p, frame, move, U } = check
      for (let i = 0; i < steps; i++) move(1 / 90)
      frame(performance.now(), undefined, p.now + 0.016)
      const a = p.match,
        el = (k) => document.getElementById(k)
      const target = el('matchBall').getBoundingClientRect()
      return {
        x: p.x,
        z: p.z,
        y: p.y,
        yaw: p.yaw,
        phase: a?.phase,
        pitch: a?.lot.index,
        status: el('courtStatus').textContent,
        along: el('liftlabel').textContent,
        score: a?.score,
        live: Array.from(U.fairScore.value),
        dot: [target.x, target.y],
        inside:
          target.top > 0 && target.left > 0 && target.right < innerWidth && target.bottom < innerHeight,
      }
    }, steps)
    if (name) await shot(name, state)
    return state
  }
  for (let i = 0; i < 2; i++) {
    await page.evaluate(
      ({ i, x, z }) => {
        const { p, move, landAt, settings } = check
        document.getElementById('hud').hidden = false
        Object.assign(settings, { weather: 0, scale: '.988', hour: i ? 17.601 : 12.891, fov: 58 })
        landAt(x - 199 + (i ? 13.72 : -13.72) + 4.77, z + 335 + 6.07, -0.412, -0.167)
        for (let i = 0; i < 19; i++) move(1 / 60)
      },
      { i, ...bell },
    )
    const before = await frame('club' + i)
    assert(/tennis/i.test(before.along))
    await key('x')
    const start = await frame('serve' + i)
    assert.equal(start.pitch, i)
    assert.equal(start.phase, 'ready')
    assert.equal(start.status, 'Your serve')
    assert(Math.abs(start.yaw) < 0.21)
    await click('stroke')
    assert.equal((await frame('over' + i, 72)).phase, 'serve')
    await page.evaluate(() => {
      const { p, move } = check
      for (let j = 0; j < 780; j++) {
        const a = p.match
        if (a.flight?.sign < 0 && a.swing === null && a.flight.hit - a.timer < 0.107) return
        move(1 / 90)
      }
    })
    const q = await frame('receiver' + i)
    assert.equal(q.status, 'Hit now')
    assert(q.inside)
    await key('Space')
    if (i) await page.setViewportSize({ width: 370, height: 760 })
    const step = await frame('stroke' + i, 213)
    assert(step.phase === 'rally' || step.phase === 'point')
    await page.setViewportSize({ width: 1162, height: 709 })
    const final = await frame('won' + i, 333)
    assert.equal(final.score[0] + final.score[1], 1)
    assert.deepEqual(final.live.slice(2 * i, 2 * i + 2), final.score)
    await key('x')
    const out = await frame('out' + i)
    assert.equal(out.x, before.x)
    assert.equal(out.z, before.z)
    assert.equal(out.phase, undefined)
  }
})
