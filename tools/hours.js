// Test the interactive guide on the real mobile / desktop controls.
// Includes verifiable handovers to the public places that the lenses
// deliberately step outside, e.g. the gallery and the acrobat wire.
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { scenes, span, duration } from '../src/hours.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [root = 'dist', out = 'qa/tomorrow', subset = ''] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 1024, height: 576 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const problems = []
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text().slice(0, 1000))
  })
  const web = await oneFile(page, root + '/index.html')
  await page.goto(web.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const key = (k) => page.keyboard.press(k)
  const tap = (id) => page.tap('#' + id)
  const read = (id) => page.textContent('#' + id)
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  const next = () => page.evaluate(() => check.frame(performance.now()))
  const at = async (index) => {
    assert.equal(await read('shot'), scenes[index])
    assert.equal(await read('tourCount'), String(index + 1).padStart(2, '0') + ' / ' + scenes.length)
    assert.equal(await page.evaluate(() => check.score.time), index * span)
  }
  assert.deepEqual(await page.evaluate(() => [check.duration, check.span]), [duration, span])
  await page.evaluate(() => {
    check.settings.scale = '.51'
    check.settings.fov = 67
    check.settings.cycle = 6
  })
  await key('j')
  await key('Space')
  await at(0)
  await tap('tourPrev')
  await at(24)
  await key('ArrowRight')
  await at(0)
  await key('End')
  await at(24)
  await tap('tourNext')
  await at(0)
  await key('ArrowRight')
  await at(1)
  await key('ArrowLeft')
  await at(0)
  await key('End')
  await key('Home')
  await at(0)
  await tap('tourPlay')
  assert.equal(await page.getAttribute('#tourPlay', 'aria-label'), 'Pause')
  await page.evaluate(() => {
    const el = document.querySelector('#scrub')
    el.value = String(check.duration - check.span * 2 + 1.37)
    el.dispatchEvent(new Event('input'))
  })
  assert.equal(await read('shot'), scenes[23])
  assert.equal(await page.getAttribute('#tourPlay', 'aria-label'), 'Play')
  const sizes = [
    [1440, 810],
    [1152, 720],
    [897, 421],
    [843, 390],
    [744, 380],
    [564, 329],
    [432, 915],
    [390, 844],
    [359, 685],
    [320, 556],
    [300, 544],
  ]
  let frames = 0,
    layouts = 0
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const flaws = await page.evaluate(() => {
      const bad = []
      for (let j = 0; j < 25; j++) {
        check.seekTour((j + 0.353) * check.span)
        const rects = []
        for (const el of document.querySelectorAll('#tourbar button,#scrub,#shot')) {
          const r = el.getBoundingClientRect()
          const collision = rects.find(
            (a) =>
              Math.min(r.right, a.right) - Math.max(r.left, a.left) > 3 &&
              Math.min(r.bottom, a.bottom) - Math.max(r.top, a.top) > 3,
          )
          if (
            collision ||
            r.width <= 0 ||
            r.height <= 0 ||
            r.left < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.top < -0.5 ||
            r.bottom > innerHeight + 0.5 ||
            (el.id === 'shot' && el.scrollWidth > el.clientWidth + 1)
          )
            bad.push([
              el.id,
              j,
              collision?.id,
              r.left,
              r.top,
              r.right,
              r.bottom,
              el.scrollWidth,
              el.clientWidth,
            ])
          rects.push({ ...r.toJSON(), id: el.id })
        }
      }
      return bad
    })
    layouts += 25
    if ([1440, 390, 320, 843].includes(width)) {
      await page.evaluate(() => check.seekTour(23 * check.span + 0.25))
      await next()
      await snap('cover' + width)
    }
    if (flaws.length) problems.push([width, flaws.length, ...flaws.slice(0, 2)])
  }
  await tap('take')
  const after = await page.evaluate(() => [
    check.p.mode,
    check.p.takeTime === undefined,
    check.score.tour,
    check.settings.fov,
    check.settings.cycle,
  ])
  assert.deepEqual(after, ['fly', true, false, 67, 6])
  await page.setViewportSize({ width: 864, height: 486 })
  await page.evaluate(() => {
    check.p.fairOffset = [19, 3, 4]
    check.settings.scale = '.47'
  })
  const logs = []
  for (let index = 0; index < scenes.length; index++) {
    if (subset && !subset.split(',').map(Number).includes(index)) continue
    await key('j')
    await key('Space')
    let result = await page.evaluate((index) => {
      const { p, settings, frame, seekTour, span, blocked, move, keys, finishTour, tour } = check
      const failures = [],
        log = []
      const at = (f) => seekTour((index + f) * span)
      const point = () => [p.x, p.y, p.z, p.yaw, p.pitch, p.roll, p.mode]
      at(0.5)
      frame(performance.now())
      const mode = p.mode,
        target = p.alightAt ? 'walk' : mode
      let before = null,
        longest = 0
      const steps = 250
      for (let k = 0; k <= steps; k++) {
        at(k / (steps + 0.13))
        const pos = point()
        if (
          ![...pos.slice(0, 6), settings.fov, settings.hour, p.now, p.focusPlane, p.filmIris].every(
            Number.isFinite,
          ) ||
          p.mode !== mode ||
          p.takeTime !== p.now
        )
          failures.push(['invalid', k, pos])
        if (before)
          longest = Math.max(longest, Math.hypot(before[0] - p.x, before[1] - p.y, before[2] - p.z))
        before = pos
      }
      const test = [0.001, 0.188, 0.351, 0.5, 0.632, 0.806, 0.999]
      for (let f of test) {
        at(f)
        const c = point()
        finishTour()
        const entry = point()
        if (
          p.mode !== target ||
          p.takeTime !== undefined ||
          p.alightAt !== null ||
          p.focusPlane ||
          p.filmIris
        )
          failures.push(['handover', f, c, entry])
        const hit = p.mode === 'walk' && !p.deck && blocked(p.x, p.y, p.z)
        if (hit) failures.push(['blocked', f, entry])
        for (let j = 0; j < 5; j++) move(1 / 90)
        const settled = point()
        if (p.mode === 'walk' && Math.abs(settled[1] - entry[1]) > 0.732)
          failures.push(['height', f, entry, settled])
        keys.add('KeyW')
        for (let j = 0; j < 38; j++) move(1 / 90)
        keys.clear()
        const dist = Math.hypot(settled[0] - p.x, settled[1] - p.y, settled[2] - p.z)
        if (!point().slice(0, 6).every(Number.isFinite) || p.mode !== target)
          failures.push(['motion', f, point()])
        const row = { f, c, entry, settled, to: point(), dist, hit }
        log.push(row)
        tour()
        document.querySelector('#tourPlay').click()
      }
      at(0.5)
      return { longest, frames: steps + 1, log, target, mode, failures }
    }, index)
    await snap('shot' + index)
    await tap('take')
    await next()
    const land = await page.evaluate(() => {
      const { p, blocked, renderer } = check
      const gl = renderer.getContext()
      if (gl.getError() || gl.isContextLost()) throw Error('WebGL failure')
      return {
        mode: p.mode,
        deck: p.deck?.id,
        y: p.y,
        hit: p.mode === 'walk' && !p.deck && blocked(p.x, p.y, p.z),
      }
    })
    await snap('alight' + index)
    frames += result.frames
    if (land.hit || land.mode !== result.target || result.failures.length)
      problems.push([index, land, ...result.failures.slice(0, 2)])
    logs.push({ index, land, ...result })
    console.log(
      index,
      scenes[index],
      land.mode,
      land.y.toFixed(2),
      result.longest.toFixed(3),
      result.log.map((r) => r.dist.toFixed(1)).join(' '),
      result.failures.length,
      land.hit ? 'BLOCKED' : '',
    )
    fs.writeFileSync(out + '/result.json', JSON.stringify({ problems, logs, frames, layouts }))
  }
  assert.deepEqual(problems, [])
  console.log(frames, 'poses', logs.length * 8, 'takeovers', layouts, 'layouts OK')
} finally {
  await browser.close()
}
