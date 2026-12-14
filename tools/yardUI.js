import { surveyStops, exhibit } from '../src/bell/section/bearing.js'
// Play the real three-dimensional table, exercise pointer projection after
// reorientation, and test the fully solved route and progress on reload.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { bell } from '../src/bell/survey.js'
import { layout, solve } from '../src/bell/yard/track.js'
const [root = 'dist', out = 'qa/yardUI'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const report = { errors: [], events: [], failures: [], coverage: 0 }
try {
  const page = await browser.newPage({ viewport: { width: 1360, height: 808 }, hasTouch: true })
  page.setDefaultTimeout(480000)
  page.on('pageerror', (e) => {
    report.errors.push(e.message)
    console.log(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      report.errors.push(m.text().slice(-840))
      console.log(report.errors.at(-1))
    }
  })
  const file = await oneFile(page, root + '/index.html')
  await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
  const ready = () => page.waitForFunction(() => window.ready)
  await ready()
  const press = (k) => page.keyboard.press(k)
  const tap = (id) => page.locator('#' + id).tap({ timeout: 16700 })
  const tile = (i) => page.locator('[data-tile="' + i + '"]').tap({ timeout: 16200 })
  const text = (id) => page.locator('#' + id).textContent()
  const snap = async (name) => {
    await page.waitForTimeout(146)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  }
  const frame = async (dt = 1, reset = false) => {
    const e = await page.evaluate(
      ({ dt, reset, bell }) => {
        const { p, landAt, frame, settings, renderer } = check
        const $ = (id) => document.getElementById(id)
        if (reset) {
          landAt(bell.x + 21.811, bell.z + 12.061, Math.PI / 2, -0.356)
          p.y = bell.top + bell.gallery + 1.72
          $('hud').hidden = false
          settings.scale = '.905'
          settings.fov = 57
        }
        frame(performance.now(), undefined, p.now + dt)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        let failures = [],
          n = 0
        if (p.yard) {
          for (const b of document.querySelectorAll('#yardGrid button:not([hidden]):not(:disabled)')) {
            const r = b.getBoundingClientRect()
            if (r.width < 21 || r.top < 0 || r.bottom > innerHeight || r.left < 0 || r.right > innerWidth)
              failures.push([b.dataset.tile, 'bounds', r.toJSON()])
            for (let [x, y] of [
              [0, 0],
              [0.245, 0.2],
              [-0.245, -0.2],
            ]) {
              const struck = document.elementFromPoint(
                r.x + r.width * (0.5 + x),
                r.y + r.height * (0.5 + y),
              )
              if (struck !== b) failures.push([b.dataset.tile, 'struck', struck?.outerHTML.slice(0, 132)])
              n++
            }
          }
          for (let el of [
            $('yard'),
            $('yardTitle'),
            $('yardClue'),
            $('yardTurns'),
            $('yardName'),
            $('yard').querySelector('.yard-top'),
            $('yard').querySelector('.yard-lower'),
          ]) {
            if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 3)
              failures.push([
                el.id || el.className,
                'scroll',
                el.scrollWidth,
                el.clientWidth,
                el.scrollHeight,
                el.clientHeight,
              ])
          }
        }
        return {
          action: $('liftlabel').innerText,
          turns: $('yardTurns').textContent,
          label: $('yardName').textContent,
          hint: $('yardClue').textContent,
          playing: !!p.yard,
          gl: gl.getError(),
          failures,
          n,
        }
      },
      { dt, reset, bell },
    )
    console.log(
      e.turns,
      e.playing ? e.hint : e.action,
      e.failures.length ? JSON.stringify(e.failures).slice(0, 258) : '',
    )
    report.events.push(e)
    report.failures.push(...e.failures)
    report.coverage += e.n
    assert.equal(e.gl, 0)
    assert.deepEqual(report.errors, [])
    return e
  }
  const size = async (name, w, h) => {
    await page.setViewportSize({ width: w, height: h })
    await frame(0.854)
    await snap(name)
  }
  const begin = await frame(1, true)
  assert.equal(begin.action, 'Model railway')
  await snap('aisle')
  await press('x')
  assert.equal((await frame()).label, 'First departure')
  await snap('desktop')
  await press('h')
  assert.match(await text('yardClue'), /marked/)
  await tile(6)
  assert.equal(await text('yardTurns'), '1')
  await frame(0.35)
  await snap('clear')
  await tap('yardUndo')
  await press('Space')
  await tile(9)
  await frame(2.162)
  await snap('running')
  assert.match((await frame(3.8)).hint, /Gold/)
  await snap('gold')
  await tap('yardTurn')
  assert.equal(await text('yardName'), 'The bend')
  await tap('yardNext')
  await size('upright', 390, 844)
  await tile(20)
  await size('rotated', 844, 390)
  await tile(15)
  await size('small', 320, 576)
  await tap('yardLeft')
  await size('square', 633, 723)
  await press('r')
  await press('[')
  await tap('yardPrev')
  await press('[')
  await size('final', 1360, 808)
  assert.equal(await text('yardName'), 'Last train home')
  await size('finalPhone', 375, 812)
  for (let m of solve(layout(15)).steps) {
    if (m.move < 0) {
      await press('h')
      await tap('yardLeft')
    } else for (let i = 0; i < m.move; i++) await tile(m.i)
  }
  await frame(3.791)
  await snap('routed')
  assert.match((await frame(12)).hint, /Gold/)
  await snap('end')
  await press('Escape')
  assert(!(await frame()).playing)
  await size('after', 1000, 656)
  await page.reload({ waitUntil: 'commit' })
  await ready()
  await frame(1, true)
  await tap('elevator')
  assert.equal((await frame()).label, 'Last train home')
  assert.equal(await text('yardTotal'), '2 / 16')
  await tap('yardExit')
  assert(!(await frame()).playing)
  await page.evaluate(
    ({ bell, exhibit }) => {
      check.landAt(bell.x + 20.617, bell.z + exhibit[2], Math.PI * 0.5, -0.121)
      check.p.y = bell.top + bell.gallery + 1.72
    },
    { bell, exhibit },
  )
  for (let i = 0; i < surveyStops.length; i++) {
    assert.equal((await frame(1.611)).action, 'Locate ' + surveyStops[(i + 1) % surveyStops.length].name)
    const measured = await page.evaluate(() => check.U.locator.value.toArray())
    assert.equal(measured[3], i)
    if (i === 1 || i === 3 || i === 5 || i === 7) await snap('exhibit' + i)
    if (i % 2) await tap('elevator')
    else await press('x')
  }
  assert.equal((await frame(1.572)).action, 'Locate ' + surveyStops[1].name)
  assert.deepEqual(report.errors, [])
  assert.deepEqual(report.failures, [])
  console.log(
    'Passed',
    report.coverage,
    'target samples, keyboard, touch, railway trip, solved turns, persistence.',
  )
} finally {
  writeFileSync(out + '/result.json', JSON.stringify(report, null, 2))
  await browser.close()
}
