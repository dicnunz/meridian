// Commission a roll, take actual WebGL photos on the walk, develop a
// contact sheet, reload and check the customer's work in the window.
import { walks } from '../src/bell/lucent/walks.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { bell } from '../src/bell/survey.js'
import { leads } from '../src/bell/market/library.js'
const [root = 'dist', out = 'qa/darkroom'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const report = { errors: [], events: [], failures: [], views: 0 }
try {
  const page = await browser.newPage({ viewport: { width: 1334, height: 784 }, hasTouch: true })
  page.setDefaultTimeout(420000)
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
  await page.waitForFunction(() => window.ready)
  const press = (k) => page.keyboard.press(k)
  const tap = (id) => page.locator('#' + id).tap({ timeout: 16400 })
  const snap = async (name) => {
    await page.waitForTimeout(213)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  }
  const view = async (spot) => {
    const e = await page.evaluate((q) => {
      const { p, landAt, frame, settings, renderer } = check
      if (q) {
        landAt(q.x, q.z, q.yaw, q.pitch)
        if (q.h) p.y = 43.57 + q.h + 1.72
      }
      document.getElementById('hud').hidden = false
      settings.scale = '.869'
      settings.fov = 56
      frame(performance.now(), undefined, p.now + 0.729)
      const gl = renderer.getContext()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      return {
        hint: document.getElementById('errandDistance').textContent,
        label: document.getElementById('errandName').textContent,
        shown: !document.getElementById('errand').hidden,
        action: document.getElementById('elevator').hidden
          ? ''
          : document.getElementById('liftlabel').innerText,
        location: document.getElementById('place').innerText,
        pin: document.getElementById('bearing').innerText,
        gl: gl.getError(),
        menu: document.getElementById('menu').open,
      }
    }, spot)
    report.events.push(e)
    console.log(e.action, e.label, e.hint)
    assert.equal(e.gl, 0)
    assert.equal(report.errors.length, 0)
    return e
  }
  const at = (s, k = 0) => {
    const [x, h, z] = s.point,
      [u, y, v] = s.subject
    return {
      x: bell.x + x,
      z: bell.z + z,
      h,
      yaw: Math.atan2(u - x, z - v) + k,
      pitch: Math.atan2(y - h - 1.72, Math.hypot(u - x, v - z)),
    }
  }
  const text = (id) => page.locator('#' + id).innerText()
  const ready = () => page.waitForFunction(() => !document.getElementById('clubAction').disabled)
  const walk = walks[0]
  const checkSize = async (name, width, height) => {
    await page.setViewportSize({ width, height })
    await snap(name)
    const fails = await page.evaluate(() => {
      const A = [
        'club',
        'clubTitle',
        'clubScenes',
        'clubGuide',
        'clubStory',
        'clubName',
        'menu',
        'clubReview',
        'clubAction',
        'clubFoot',
      ].map((k) => document.getElementById(k))
      const b = document.getElementById('clubIllustration').getBoundingClientRect()
      const out = []
      for (let elem of A) {
        if (elem.scrollWidth > elem.clientWidth + 2) out.push([elem.id, elem.clientWidth, elem.scrollWidth])
        if (['clubTitle', 'clubStory', 'clubScenes'].includes(elem.id)) {
          const u = elem.getBoundingClientRect()
          if (u.right > b.x && u.x < b.right && u.y < b.bottom && u.bottom > b.y) out.push([elem.id, 'art'])
        }
      }
      return out
    })
    if (fails.length) {
      report.failures.push([name, fails])
      console.log(name, fails)
    }
  }
  const begin = await view(leads.lucent)
  assert.equal(begin.action, 'Photo walks')
  await snap('store')
  await press('x')
  await ready()
  assert.equal(await text('clubTitle'), walk.title)
  await checkSize('first', 1334, 784)
  await press('ArrowRight')
  await checkSize('phone', 390, 844)
  await tap('clubNext')
  await checkSize('postcard', 320, 632)
  await checkSize('sideways', 840, 390)
  await checkSize('tablet', 560, 676)
  await tap('clubNext')
  await page.setViewportSize({ width: 1334, height: 784 })
  await tap('clubAction')
  let state = await view(at(walk.scenes[0], Math.PI))
  assert(state.shown && state.action !== 'Take photo')
  await snap('backwards')
  for (const [i, s] of walk.scenes.entries()) {
    const hit = await view(at(s))
    assert.equal(hit.label, s.title)
    assert.equal(hit.action, 'Take photo')
    await snap('subject' + i)
    if (i % 2) await tap('elevator')
    else await press('x')
  }
  let step = await view(leads.lucent)
  assert.equal(step.action, 'Photo walks')
  await press('x')
  await ready()
  assert.equal(await text('clubAction'), 'Save sheet')
  await checkSize('proof', 1334, 784)
  await checkSize('pocket', 375, 812)
  await page.setViewportSize({ width: 1334, height: 784 })
  const fileEvent = page.waitForEvent('download', { timeout: 20000 })
  await tap('clubAction')
  const download = await fileEvent
  await download.saveAs(out + '/souvenir.jpg')
  await tap('clubReview')
  await snap('developed')
  await tap('clubAction')
  await snap('replace')
  await tap('clubReview')
  await press('Escape')
  let spot = { x: bell.x + 21.086, z: bell.z - 23.971, yaw: Math.PI * 0.5, pitch: 0 }
  let e = await view(spot)
  assert.equal(e.action, 'View print 03')
  await snap('newFrames')
  await press('x')
  assert.equal(await text('albumName'), walk.scenes[2].title)
  await snap('gallery')
  await press('Escape')
  await page.reload({ waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await view(leads.lucent)
  await press('x')
  await ready()
  await snap('reloaded')
  assert.equal(await text('clubAction'), 'New roll')
  await tap('clubNext')
  await tap('clubAction')
  assert.equal((await view(at(walks[1].scenes[1]))).label, walks[1].scenes[0].title)
  await press('Backspace')
  assert(!(await view(leads.lucent)).shown)
  assert.deepEqual(report.errors, [])
  assert.deepEqual(report.failures, [])
  console.log('Passed keyboard, touch, exposure, contact print, gallery, pause and storage.')
} finally {
  writeFileSync(out + '/result.json', JSON.stringify(report, null, 2))
  await browser.close()
}
