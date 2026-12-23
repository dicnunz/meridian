// These links do not board or reposition a vehicle. Check the chosen
// standing spot against the normal boarding and driving controllers.
import assert from 'node:assert/strict'
import { test } from './slipTrial.js'
import { bay } from './road.js'
import { matchingView } from '../../lookouts/locations.js'
const seats = ['pier', 'yard'].map((k) => matchingView(new URLSearchParams({ look: k })))
await test(async (page) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  for (const s of seats) {
    const boat = s.slug === 'pier'
    const before = await page.evaluate((s) => {
      const { p, stand, nearby, settings, blocked } = check
      stand(s)
      settings.hour = s.hour
      nearby()
      return {
        at: [p.x, p.y, p.z],
        mode: p.mode,
        clear: !blocked(p.x, p.y, p.z),
        offer: document.getElementById('verb').textContent,
      }
    }, s)
    console.log(s.slug, before)
    assert(before.clear && Math.hypot(before.at[0] - s.at[0], before.at[2] - s.at[1]) < 0.004)
    assert.equal(before.mode, 'walk')
    assert.equal(before.offer, boat ? 'Board skiff' : 'Get in')
    await page.keyboard.press('e')
    const now = await page.evaluate(
      (path) => {
        const { p, move, keys } = check
        const load = p.borrow?.id || p.boat?.name || null
        const start = !!p.carStep || !!p.slip
        const startAt = p.now
        for (let i = 0; i < 347; i++) move(1 / 120)
        const seated = !p.carStep && !p.slip
        const initial = [p.x, p.y, p.z]
        let shock = 0
        // The visitor bay faces the brick wall. Drive out of it in an S.
        for (const [n, set] of path) {
          for (const k of set) keys.add('Key' + k.toUpperCase())
          for (let i = 0; i < n * 2; i++) {
            move(1 / 120)
            shock = Math.max(shock, p.dynamics?.impact || 0, p.boat?.fender?.speed || 0)
          }
          keys.clear()
        }
        return {
          mode: p.mode,
          load,
          start,
          seated,
          elapsed: p.now - startAt,
          speed: p.v,
          distance: Math.hypot(p.x - initial[0], p.z - initial[2]),
          damage: shock,
        }
      },
      boat ? [[202, 'w']] : bay,
    )
    console.log(s.slug, now)
    assert.equal(now.mode, boat ? 'boat' : 'drive')
    if (!boat) assert.equal(now.load, 'intake-visitor')
    assert(now.start && now.seated && now.distance > 8 && now.speed > 3 && now.damage === 0)
  }
  assert.deepEqual(errors, [])
})
