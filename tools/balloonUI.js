// Inspect both input paths, auto-reeling in both directions, the landing,
// mid-air bookmarks and exits to each form of nearby transport.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [root = 'dist', out = 'qa/balloonUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = [],
  clips = []
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 591 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.log(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const msg = m.text().slice(0, 991)
      console.log(msg)
      errors.push(msg)
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=33')
  await page.waitForFunction(() => window.ready)
  const frame = async (name, t = 0, hour = 15.58, scale = '.54', pose = null) => {
    const state = await page.evaluate(
      ({ t, hour, scale, pose }) => {
        const { p, move, frame, settings, renderer, U } = check
        Object.assign(settings, { hour, scale })
        if (pose) Object.assign(p, pose)
        for (let i = 0; i < Math.round(t * 60); i++) move(1 / 60)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const q = p.aerostat
        const el = (id) => document.getElementById(id)
        const inspect = [
          'elevator',
          'cruise',
          'cockpit',
          'atlasBtn',
          'up',
          'down',
          'stick',
          'alt',
          'place',
          'helpBtn',
        ]
        const boxes = []
        const clips = []
        for (const id of inspect) {
          const elem = el(id)
          if (!elem || !elem.getClientRects().length) continue
          const b = elem.getBoundingClientRect()
          if (!b.width || !b.height) continue
          if (b.x < -0.5 || b.y < -0.5 || b.right > innerWidth + 0.5 || b.bottom > innerHeight + 0.5)
            clips.push(id)
          for (const [n, r] of boxes) {
            if (
              Math.min(r.right, b.right) - Math.max(r.left, b.left) > 2 &&
              Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 2
            )
              clips.push([n, id])
          }
          boxes.push([id, b])
        }
        return {
          mode: p.mode,
          line: q?.line,
          auto: q?.auto,
          turn: q?.walk,
          age: q?.age,
          out: q?.outside,
          indication: U.basketAltitude.value,
          actual: q?.pose?.height,
          action: el('elevator').hidden ? '' : el('elevator').innerText,
          label: el('cruiselabel').textContent,
          gl: gl.getError(),
          clips,
        }
      },
      { t, hour, scale, pose },
    )
    console.log(name, JSON.stringify(state))
    if (state.clips.length) clips.push([name, ...state.clips])
    if (name) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    assert.equal(state.gl, 0)
    assert.equal(errors.length, 0)
    if (state.mode === 'balloon') assert.equal(state.indication, state.actual)
    return state
  }
  const tap = (id) => page.tap('#' + id)
  const key = (k) => page.keyboard.press(k)
  const hold = async (k, t, name) => {
    await page.keyboard.down(k)
    const value = await frame(name, t)
    await page.keyboard.up(k)
    return value
  }
  await key('b')
  let at = await frame('boarding', 0.16)
  assert.match(at.action, /Balloon/)
  await key('x')
  at = await frame('up', 7.76, 15.34, '1')
  assert(at.line > 34 && at.line < 51 && at.auto === 1)
  await key('r')
  at = await frame('hold', 4)
  const rest = await frame('still', 2)
  assert.equal(at.line, rest.line)
  assert.equal(rest.auto, 0)
  at = await hold('d', 1.47, 'walk')
  assert(at.turn > 1.63)
  const down = await hold('q', 3, 'lower')
  assert(down.line < rest.line - 4)
  const up = await hold('w', 18, 'raise')
  assert(up.line > 116 && up.auto === 0)
  await key('r')
  at = await frame('max', 63, 10.47, '1')
  assert.equal(at.line, 612)
  assert.equal(at.label, 'Descend')
  await key('c')
  at = await frame('aerial', 3.7, 16.31, '1')
  assert(at.out)
  await tap('atlasBtn')
  await tap('save')
  await key('Escape')
  await key('f')
  at = await frame('free', 0.1)
  assert(at.mode === 'fly' && at.line == null)
  await tap('atlasBtn')
  await tap('recall')
  at = await frame('recall', 0)
  assert.equal(at.mode, 'balloon')
  assert(at.out && at.line === 612)
  await tap('cockpit')
  await tap('cruise')
  at = await frame('descent', 69, 19.04, '1')
  assert(!at.out && at.line < 148 && at.line > 38 && at.auto === -1)
  at = await frame('alight', 24, 20.36, '1')
  assert(at.line === 0 && at.auto === 0)
  await tap('elevator')
  at = await frame('back', 0.21)
  assert.equal(at.mode, 'walk')
  await tap('elevator')
  for (let [width, height] of [
    [844, 390],
    [641, 359],
    [525, 327],
    [393, 851],
    [343, 692],
    [320, 569],
  ]) {
    await page.setViewportSize({ width, height })
    at = await frame('layout' + width, 4.81, 12.31)
    assert.equal(at.mode, 'balloon')
  }
  await tap('cruise')
  const paused = await frame('mobileHold', 6)
  assert.equal(paused.auto, 0)
  await tap('cockpit')
  const mobile = await frame('mobile', 2, 18.049)
  assert(mobile.out && mobile.line === paused.line)
  await tap('elevator')
  at = await frame('stepoff', 0.5)
  assert.equal(at.mode, 'walk')
  await page.setViewportSize({ width: 924, height: 505 })
  for (const [code, mode] of [
    ['k', 'boat'],
    ['g', 'walk'],
    ['v', 'drive'],
    ['n', 'rail'],
    ['o', 'fly'],
    ['u', 'dive'],
  ]) {
    await page.evaluate(() => check.visit(check.places[33]))
    await frame(null, 0.092)
    await key('x')
    await frame(null, 3.85)
    await key(code)
    const q = await frame('switch' + code, 0.12)
    assert.equal(q.mode, mode)
    assert(q.line == null)
  }
  console.log({ errors, clips })
  assert.deepEqual(errors, [])
  assert.deepEqual(clips, [])
} finally {
  await browser.close()
}
