import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { exchange } from '../src/bell/survey.js'
import { writeFileSync } from 'node:fs'
await excursion('roadAtlas', async ({ page, key, shot, click, options, out }) => {
  const loose = options.includes('loose')
  const size = (w, h) => page.setViewportSize({ width: w, height: h })
  await size(1398, 789)
  await page.evaluate((site) => {
    const { p, visit, settings } = check
    document.getElementById('hud').hidden = false
    visit(site)
    Object.assign(settings, { hour: 13.27, weather: 0, fov: 66, scale: '.93' })
    p.driveCam = 0
  }, exchange)
  const route = async (i) => {
    await key('5')
    await page
      .locator('#dayTopics button')
      .nth(Math.floor(i / 6))
      .click()
    await page
      .locator('#dayList button')
      .nth(i % 6)
      .click()
    await click('dayMap')
    assert(await page.locator('#roadTrip').isEnabled())
  }
  const view = async (name, seconds = 0, until = null) => {
    const info = await page.evaluate(
      ({ seconds, until }) => {
        const { p, move, frame } = check,
          $ = (id) => document.getElementById(id)
        const num = Math.ceil(seconds * 70)
        for (let i = 0; i < num; i++) {
          move(seconds / num)
          const g = p.cruise?.guide
          if (until === 'turn' && g?.turning) break
          if (until === 'arrive' && g?.parked) break
          if (until === 'line' && p.cruise?.wait) break
        }
        frame(performance.now(), undefined, p.now)
        const guide = p.cruise?.guide
        const nav = $('streetDial'),
          rect = nav.getBoundingClientRect()
        const overlaps = [
          'place',
          'sector',
          'errand',
          'toast',
          'bearing',
          'speed',
          'stick',
          'thumb',
          'compass',
        ].filter((id) => {
          const b = $(id)
          if (
            !b ||
            b.hidden ||
            !b.getClientRects().length ||
            getComputedStyle(b).visibility === 'hidden' ||
            Number(getComputedStyle(b).opacity) < 0.03
          )
            return false
          const t = b.getBoundingClientRect()
          return (
            Math.min(rect.right, t.right) - Math.max(rect.left, t.left) > 1 &&
            Math.min(rect.bottom, t.bottom) - Math.max(rect.top, t.top) > 1
          )
        })
        return {
          mode: p.mode,
          time: p.now,
          active: !!guide,
          civic: !!guide?.schedule.civic,
          left: Math.round(guide?.remaining || 0),
          parked: guide?.parked,
          step: guide?.index,
          overlaps,
          hidden: nav.hidden,
          street: nav.textContent,
          tip: $('bearing').innerText,
          reach: Math.hypot(p.x - (guide?.schedule.stop.x ?? p.x), p.z - (guide?.schedule.stop.z ?? p.z)),
        }
      },
      { seconds, until },
    )
    if (name) await shot(name, info)
    if (!loose) assert.deepEqual(info.overlaps, [], name)
    return info
  }
  await view('start', 0.1)
  await route(3)
  await click('zoomOut')
  await click('zoomOut')
  await shot('map')
  await click('roadTrip')
  const state = await view('embark', 0.73)
  assert(state.civic && !state.hidden)
  const data = await page.evaluate(
    () => check.U.instruments.value.image.toDataURL('image/png').split(',')[1],
  )
  writeFileSync(out + '/dash.png', Buffer.from(data, 'base64'))
  await key('8')
  assert((await view('', 0.4)).hidden)
  await key('8')
  await key('c')
  await view('hood', 2.563)
  await key('c')
  await key('c')
  await view('follow', 1.07)
  await size(854, 393)
  await view('across', 1.12)
  await size(390, 844)
  await view('phone', 3.55)
  await size(1280, 820)
  const turn = await view('turn', 125, 'turn')
  if (!loose) assert(turn.tip.includes('Turning') || turn.parked)
  await view('next', 3.73)
  const parked = await view('market', 581, 'arrive')
  assert(parked.parked)
  assert(parked.reach < 0.25)
  await key('g')
  const foot = await view('walk', 0.813)
  assert.equal(foot.mode, 'walk')
  await route(18)
  await click('roadTrip')
  assert((await view('meadow', 1.73)).civic)
  await page.keyboard.down('a')
  const released = await view('override', 0.45)
  await page.keyboard.up('a')
  assert.equal(released.active, false)
})
