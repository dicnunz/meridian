import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/portUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  failures = []
const sizes = [
  [390, 844],
  [844, 390],
  [720, 480],
  [320, 568],
  [360, 740],
  [1024, 768],
  [1280, 720],
  [1365, 540],
  [653, 331],
  [1180, 458],
  [620, 534],
  [568, 320],
  [331, 624],
  [551, 394],
  [375, 541],
  [499, 332],
  [480, 320],
  [320, 444],
  [1560, 320],
  [1920, 403],
  [412, 915],
]
try {
  const page = await browser.newPage({
    viewport: { width: 820, height: 480 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1560))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=32')
  await page.waitForFunction(() => window.ready)
  const tap = async (id) => {
    assert(await page.locator('#' + id).isVisible(), id + ' hidden')
    await page.locator('#' + id).tap({ timeout: 20000 })
  }
  const view = async (name, dt = 0, at = null, full = false) => {
    const info = await page.evaluate(
      ({ dt, at, full }) => {
        const { frame, settings, p, places, move, renderer } = check
        const $ = (id) => document.getElementById(id)
        if (at)
          Object.assign(p, {
            x: places[32].x + (at[0] * 15000) / 10440,
            z: 49930 + at[1],
            yaw: at[2],
            pitch: at[3],
          })
        Object.assign(settings, { hour: 14.71, weather: 0, scale: full ? '.83' : '.425' })
        for (let i = 0, n = Math.ceil(dt * 60); i < n; i++) move(dt / n)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const visible = (id) => $(id)?.getClientRects().length > 0
        const buttons = [
          'elevator',
          'cockpit',
          'cruise',
          'hello',
          'walk',
          'drive',
          'rail',
          'fly',
          'atlasBtn',
          'helpBtn',
          'audio',
          'settingsBtn',
          'fullscreen',
          'stick',
          'up',
          'down',
          'fast',
        ]
        const issues = []
        for (let id of buttons) {
          if (!visible(id)) continue
          const r = $(id).getBoundingClientRect()
          if (!r.width || !r.height || getComputedStyle($(id)).visibility !== 'visible') continue
          const x = r.left + r.width * 0.5,
            y = r.top + r.height * 0.5
          const hit = document.elementFromPoint(x, y)
          if (!hit || (!$(id).contains(hit) && getComputedStyle($(id)).pointerEvents !== 'none'))
            issues.push(id + ' blocked by ' + (hit?.closest('[id]')?.id || 'outside window'))
        }
        const q = p.pod
        return {
          hall: p.deck?.id,
          gate: q?.gate?.stage,
          manual: !!q && !q.gate,
          cabin: q?.cabin,
          hello: visible('hello'),
          metres: $('alt').textContent,
          speed: $('speed').firstElementChild.textContent,
          unit: $('unit').textContent,
          label: $('liftlabel').textContent,
          range: $('sector').textContent,
          place: $('place').textContent,
          action: $('cruiselabel').textContent,
          issues,
          gl: gl.getError(),
        }
      },
      { dt, at, full },
    )
    if (info.issues.length || info.gl) failures.push([name, info.issues, info.gl])
    console.log(name, info.label, info.range, info.place, info.issues)
    assert.deepEqual(errors, [])
    if (name) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
    return info
  }
  let m = await view('terminal', 0.21, [6.108, 0.548, 2.905, -0.093], true)
  assert(m.hall === 'south' && m.hello)
  await tap('hello')
  m = await view('talk', 1.34)
  assert(m.hello)
  await tap('elevator')
  m = await view('launch', 0.637, null, true)
  assert(m.gate && m.cabin && !m.hello)
  await tap('cockpit')
  m = await view('window', 2.12)
  assert(!m.cabin && !m.hello)
  let j = 0
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    m = await view('gate-' + width + 'x' + height, j++ === 0 ? 0.421 : 0.4111)
    assert(m.gate && m.label === 'Return' && m.action === 'Skip' && !m.hello)
    assert(m.unit === 'M/S' && m.metres === m.speed + ' m/s')
  }
  await tap('cruise')
  m = await view('free', 0.47)
  assert(m.manual && m.label === 'Dock' && m.unit === 'KM/S' && !m.hello)
  await tap('elevator')
  m = await view('approach', 1.205, null, true)
  assert(m.cabin && m.gate === 'Rendezvous')
  await tap('cruise')
  m = await view('returned', 0.1, null, true)
  assert(m.hall === 'south' && m.label === 'Launch')
  await tap('elevator')
  await view('aborted', 1)
  await tap('elevator')
  m = await view('back', 0.24)
  assert(m.hall === 'south')
  console.log(JSON.stringify({ sizes: sizes.length, failures }))
  assert.deepEqual(failures, [])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
