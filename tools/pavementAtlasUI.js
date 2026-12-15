import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { bell, exchange } from '../src/bell/survey.js'
import { walkFrom, walkTo, advice } from '../src/borough/guides/walking.js'
await excursion('pavementAtlas', async ({ page, key, shot, click, options }) => {
  const loose = options.includes('loose')
  const screen = (width, height) => page.setViewportSize({ width, height })
  const book = async (i, how = 'dayPin') => {
    await key('5')
    await page
      .locator('#dayTopics button')
      .nth(Math.floor(i / 6))
      .click()
    await page
      .locator('#dayList button')
      .nth(i % 6)
      .click()
    await click(how)
  }
  const map = async (name) => {
    const info = await page.evaluate(() => {
      const a = document.getElementById('streetPreview'),
        q = a.getBoundingClientRect(),
        r = document.getElementById('map').getBoundingClientRect()
      return {
        mode: a.querySelector('[aria-pressed=true]')?.id,
        hidden: a.hidden,
        text: a.innerText,
        inside: q.left >= r.left && q.right <= r.right && q.top >= r.top && q.bottom <= r.bottom,
      }
    })
    await shot(name, info)
    if (!loose) assert(info.inside && !info.hidden, name)
    return info
  }
  const view = async (name, t, v = null) => {
    const info = await page.evaluate(
      ({ t, v }) => {
        const { p, frame, landAt } = check
        if (v) landAt(...v)
        frame(performance.now(), undefined, t)
        const dial = document.getElementById('streetDial')
        const q = document.getElementById('bearing')
        const r = dial.getBoundingClientRect(),
          b = document.getElementById('stick').getBoundingClientRect()
        return {
          mode: p.mode,
          position: [p.x, p.y, p.z],
          hiker: !!p.hiker,
          hide: q.hidden,
          bearing: q.innerText,
          street: dial.innerText,
          walk: q.classList.contains('onPavement'),
          status: dial.lastElementChild.dataset.signal,
          hidden: dial.hidden,
          overlap:
            Math.min(r.right, b.right) > Math.max(r.left, b.left) &&
            Math.min(r.bottom, b.bottom) > Math.max(r.top, b.top),
        }
      },
      { t, v },
    )
    await shot(name, info)
    if (!loose) assert(!info.overlap, name)
    return info
  }
  await screen(1360, 770)
  await page.evaluate((site) => {
    document.getElementById('hud').hidden = false
    check.visit(site)
    Object.assign(check.settings, { hour: 13.1, weather: 0, fov: 65, scale: '.93' })
    check.frame(performance.now(), undefined, 1.712)
  }, exchange)
  await book(5)
  const from = await view('aisles', 2.066)
  if (!loose) assert(from.walk && !from.hidden && from.bearing.includes('Upper Gallery'))
  await view('stairs', 2.53, [bell.x + 12.43, bell.z + 33.7, 0.018, 0.26])
  await key('8')
  const simple = await view('bearing', 2.68)
  if (!loose) assert(simple.hidden)
  await key('8')
  await key('m')
  await map('lobby')
  await key('Escape')
  await view('station', 3.97, [exchange.x, exchange.z, exchange.yaw, exchange.pitch])
  await book(6, 'dayMap')
  await click('zoomOut')
  await click('zoomOut')
  await click('zoomOut')
  await map('outside')
  await click('footPreview')
  const t = await map('promenade')
  if (!loose) assert.equal(t.mode, 'footPreview')
  await click('drivePreview')
  const road = await map('road')
  if (!loose) assert.equal(road.mode, 'drivePreview')
  await click('footPreview')
  await screen(390, 844)
  await map('phone')
  await screen(320, 554)
  await map('small')
  await screen(866, 393)
  await map('wide')
  await screen(1386, 767)
  await click('target')
  await view('station2', 5)
  const f = walkTo({ x: bell.x - 1086.047, z: bell.z + 44.592 })
  const path = walkFrom(f, { ...exchange, y: bell.top + 1.72 })
  const mark = path.marks.find((c) => c.l.edge.trunk)
  function pose(s) {
    const [x, z] = path.line.at(s)
    const [u, v] = path.line.at(s + 13.08)
    return [bell.x + x, bell.z + z, Math.atan2(u - x, z - v), -0.021]
  }
  const s = mark.s - 1.72
  await view('junction', 13, pose(s - 75))
  let t0 = 13
  while (t0 < 68 && !advice(path, t0, s).clear) t0 += 0.25
  assert(t0 < 68)
  const wait = await view('wait', t0 - 3, pose(s))
  const open = await view('go', t0 + 0.5)
  if (!loose) {
    assert.equal(wait.status, 'wait')
    assert.equal(open.status, 'go')
  }
  await screen(390, 844)
  await view('cross', t0 + 1.377)
  await screen(1397, 782)
  await view('otherSide', t0 + 5, pose(mark.s + 16))
  const arrived = await view('basin', t0 + 92, pose(path.total - 1.4))
  if (!loose) assert(arrived.hide)
})
