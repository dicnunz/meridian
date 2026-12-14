// Exercise actual key handlers and render the launch without using a second
// pose generator. Step the simulation at 60 Hz between inspection frames.
import fs from 'node:fs'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/orbital'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1148, height: 669 } })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.error(m.text().slice(0, 2100))
      errors.push(m.text())
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=32')
  await page.waitForFunction(() => window.ready)
  const key = (code) => page.keyboard.press(code)
  const pose = async () => {
    const { p } = check
    return [p.mode, p.deck?.id, !!p.pod, !!p.pod?.gate, p.pod?.terminal, p.pod?.cabin]
  }
  const sample = async (name, seconds = 0, options = {}) => {
    const m = await page.evaluate(
      ({ seconds, name, options }) => {
        const { p, settings, renderer, keys, move, frame, camera } = check
        const { turn, scale = '.82', hour = 15, weather = 0, fov = 66, hud = false } = options
        document.getElementById('hud').hidden = !hud
        if (options.set) Object.assign(p, options.set)
        Object.assign(settings, { hour, weather, scale, fov })
        if (turn) keys.add(turn)
        for (let j = 0, n = Math.ceil(seconds * 60); j < n; j++) move(seconds / n)
        if (turn) keys.delete(turn)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        const rgba = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
        const q = p.pod,
          h = q?.gate
        const get = (id) => document.getElementById(id).textContent
        return {
          mode: p.mode,
          time: p.now,
          at: p.deck?.id,
          stage: h?.stage,
          lock: h?.lock,
          age: h?.age,
          total: h?.total,
          speed: h?.speed,
          range: h?.distance,
          remaining: h?.seconds,
          orientation: camera.quaternion.toArray(),
          vessel: !!q,
          door: !!q?.terminal,
          interior: !!q?.cabin,
          cruise: !!p.cruise,
          pitch: p.pitch,
          look: h?.look,
          tilt: h?.tilt,
          trip: !!p.lift,
          seated: !!p.cafeSeat,
          ground: p.y,
          label: get('liftlabel'),
          location: get('place'),
          action: get('cruiselabel'),
          error: gl.getError(),
          calls: renderer.info.render.calls,
          faces: renderer.info.render.triangles,
        }
      },
      { seconds, name, options },
    )
    console.log(
      name,
      JSON.stringify([
        m.time.toFixed(2),
        m.at,
        m.stage,
        m.age?.toFixed(2),
        m.range?.toFixed(2),
        m.label,
        m.location,
        m.action,
        m.interior,
        m.faces,
        m.error,
      ]),
    )
    assert.deepEqual(errors, [])
    assert.equal(m.error, 0)
    assert(m.orientation.every(Number.isFinite))
    if (name) await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94, timeout: 125000 })
    return m
  }
  let m = await sample('01-Gate', 0, { scale: '1', hud: true })
  assert(m.at === 'south' && m.label === 'Launch')
  await key('x')
  m = await sample('02-Sealed', 0, { scale: '1', hud: true })
  assert(m.stage === 'Door cycle' && m.lock === 0 && m.door && m.interior)
  await key('c')
  m = await sample('03-Split', 1.816, { scale: '1' })
  assert(!m.interior && m.lock > 0.38 && m.lock < 0.62)
  m = await sample('04-Doors', 1.592, { scale: '1' })
  await key('c')
  m = await sample('04-Pilot', 1.164, { turn: 'ArrowDown', scale: '1' })
  assert(m.tilt < -1.06)
  await sample('04-Hatch', 1.032, { turn: 'ArrowUp' })
  m = await sample('05-Guideway', 1.525, { scale: '1' })
  assert(m.stage === 'Departure' && m.range > 104 && m.range < 500)
  m = await sample('06-Windows', 1.626, { turn: 'ArrowRight', hud: true })
  assert(m.look > 0.84)
  m = await sample('06-Roof', 0.944, { turn: 'ArrowUp', scale: '1' })
  assert(m.tilt > 0.78)
  m = await sample('06-Rail', 0.814, { turn: 'ArrowDown' })
  m = await sample('07-Exit', 1.823, { scale: '1' })
  m = await sample('08-Beyond', 7.726, { scale: '1' })
  assert(m.stage === 'Separation')
  await key('c')
  m = await sample('09-Bank', 9.7, { scale: '1' })
  m = await sample('10-Horizon', 16.76, { scale: '1' })
  m = await sample('11-Manual', 16.31, { hud: true })
  assert(!m.stage && m.vessel && m.door && m.label === 'Dock')
  await key('x')
  m = await sample('12-Rendezvous', 0.681, { hud: true })
  assert(m.stage === 'Rendezvous' && m.interior)
  await key('c')
  m = await sample('13-Approach', m.total - m.age - 38.1, { scale: '1' })
  m = await sample('14-Descent', 18.8, { scale: '1' })
  m = await sample('15-Outer', 5.15, { scale: '1' })
  m = await sample('16-Collar', 1.486, { scale: '1' })
  await key('c')
  m = await sample('17-Capture', 2.613)
  assert(m.stage === 'Capture')
  m = await sample('18-Berth', 6.912, { scale: '1' })
  assert(m.stage === 'Docking')
  await key('c')
  m = await sample('19-Home', 1.809, { scale: '1' })
  m = await sample('20-Return', 1.707, { hud: true, scale: '1' })
  assert(!m.vessel && m.at === 'south' && m.label === 'Launch')
  await key('x')
  await key('r')
  m = await sample('', 0, { scale: '.46' })
  assert(m.door && !m.stage)
  await key('x')
  await key('r')
  assert.deepEqual((await page.evaluate(pose)).slice(0, 4), ['walk', 'south', false, false])
  await key('x')
  await key('x')
  assert.deepEqual((await page.evaluate(pose)).slice(0, 4), ['walk', 'south', false, false])
  await key('x')
  await key('o')
  assert.deepEqual((await page.evaluate(pose)).slice(0, 4), ['walk', 'south', false, false])
  console.log('Checked automatic departure, undocking, cockpit, manual orbit, return flight and shortcuts')
} finally {
  await browser.close()
}
