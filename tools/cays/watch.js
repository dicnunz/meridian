import assert from 'node:assert/strict'
import { canalVisit } from './walk.js'
import { bell } from '../../src/cays/sunken.js'
import { global, beacon } from '../../src/cays/book.js'
import { watch } from '../../src/cays/calls.js'
import { scopes, safety } from '../../src/cays/signal.js'
import { readFileSync } from 'node:fs'
await canalVisit('watch-light', async ({ out, page, land, tap, use, hold, snap, step, config }) => {
  const visit = async (name, n) => {
    const q = await snap(name, n)
    const s = await page.evaluate(() => {
      const { U, p, settings } = check
      const c = p.pastime?.sea
      if (!c) return null
      const v = c.observed
      return {
        eye: U.eye.value.toArray(),
        fov: v?.fov,
        bearing: v?.bearing,
        r: v?.range,
        fits: v?.fits,
        s: c.s,
        hour: settings.hour,
        weather: settings.weather,
        photos: p.photoCount || 0,
        hidden: c.hidden,
        auto: c.auto,
        rate: c.rate,
        zoom: c.zoom,
        pan: c.pan,
        pitch: c.pitch,
        log: document.querySelector('#pkLog span')?.textContent,
        index: c.selected,
        view: c.view,
      }
    })
    console.log('watch', name, s)
    return { ...q, ...s }
  }
  const press = (id, k) => tap('pk' + id, k)
  await config({ hour: 15.28, weather: 0, scale: '.863' })
  await land({ ...global(bell.x + 2.215, bell.z + 2.215), yaw: -0.7854, pitch: -0.07 })
  const here = await snap('keeper', 27)
  assert.match(here.prompt, /Ring the watch/i)
  await use()
  const hit = await snap('ring', 24)
  assert.match(hit.prompt, /1\s?\/\s?6/)
  await config({ weather: 1 })
  await land(watch)
  const base = await snap('tower', 19)
  assert.equal(base.place, 'Watch Light')
  assert.equal(base.prompt, 'Climb Watch Light')
  await use()
  const enter = await visit('board', 12)
  assert.equal(enter.act, 'watch')
  assert.equal(enter.s, 0)
  await hold('w', 138)
  const taken = await visit('stair', 4)
  assert(taken.s > 5 && !taken.auto)
  await press('Pause', 'Space')
  const rise = await visit('auto', 612)
  assert(rise.s > 49 && rise.auto)
  await press('Gear', 'r')
  const end = await visit('deck', 1933)
  assert(!end.auto && end.s === safety)
  assert(end.eye[1] > beacon.foot + 49 && end.eye[1] < beacon.foot + 50)
  await hold('w', 133)
  const around = await visit('around', 29)
  assert(around.s > safety + 6)
  await press('View', 'v')
  for (let j = 0; j < scopes.length; j++) {
    const mark = await visit('s' + j, 25)
    assert.equal(mark.view, 1)
    assert.equal(mark.index, j)
    assert(mark.fits)
    if (j === 0) {
      await press('Gear', 'r')
      assert((await visit('zoom', 32)).zoom > 1.4)
      await hold('d', 51)
      assert(!(await visit('drift', 4)).fits)
      await press('Center', 'c')
      assert((await visit('centre', 3)).fits)
    }
    await press('Photo', 'k')
    await step(5, false)
    assert.equal(await page.evaluate(() => check.p.photoCount), j + 1)
    await page.waitForFunction(
      (n) => document.querySelector('#pkLog span').textContent === n + '/6',
      j + 1,
      { timeout: 5800 },
    )
    if (j < scopes.length - 1) await press('Next', 'e')
  }
  const photo = await visit('log', 10)
  assert.equal(photo.log, '6/6')
  const saved = page.waitForEvent('download')
  await press('Log', 'j')
  const result = await saved
  const file = out + '/watch-log.jpg'
  await result.saveAs(file)
  assert(readFileSync(file).length > 173000)
  await press('Sun', 'l')
  await press('View', 'v')
  const lens = await visit('optic', 85)
  assert(lens.view === 2 && lens.hour > 19 && lens.weather === 0)
  await press('Hide', 'h')
  assert((await visit('prism', 130)).hidden)
  await press('Show', 'h')
  await press('View', 'v')
  await press('Pause', 'Space')
  await visit('orbit', 253)
  await press('View', 'v')
  const over = await visit('crown', 71)
  assert.equal(over.view, 4)
  await page.evaluate(() =>
    check.p.pastime.pad(
      (i) => i === 2,
      () => 0,
      0,
      0,
      -0.6,
      0.48,
      0,
      0,
    ),
  )
  const controller = await visit('pad', 40)
  assert(controller.view === 0 && controller.pan < -0.52 && controller.pitch < -0.31)
  await page.evaluate(() => check.p.pastime.pad(() => false, null))
  await press('View', 'v')
  for (let [w, h] of [
    [390, 844],
    [844, 390],
    [320, 520],
    [568, 320],
    [1240, 778],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await visit('portrait' + w, 18)
  }
  await press('View', 'v')
  await press('Prev', 'q')
  const foot = await visit('bottom', 6)
  assert.equal(foot.s, 0)
  await press('End', 'x')
  const back = await snap('back', 24)
  assert(!back.act && back.prompt === 'Climb Watch Light')
  assert(Math.hypot(back.x - base.x, back.z - base.z) < 0.005)
  const climate = await page.evaluate(() => [check.settings.hour, check.settings.weather])
  assert.deepEqual(climate, [15.28, 1])
})
