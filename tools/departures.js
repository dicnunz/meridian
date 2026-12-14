import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [build = 'dist', out = 'qa/departures'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1186, height: 692 } })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: build + '/index.html', contentType: 'text/html' }),
  )
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1360))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.addInitScript(() => {
    const start = OscillatorNode.prototype.start
    window.tones = []
    OscillatorNode.prototype.start = function () {
      window.tones.push(this.frequency.value)
      return start.apply(this, arguments)
    }
  })
  const key = (k) => page.keyboard.press(k)
  await page.goto('http://127.0.0.1:3000/?still&site=32')
  await page.waitForFunction(() => window.ready)
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  const frame = async (name, params = {}) => {
    const m = await page.evaluate(
      ({
        dt = 0,
        at,
        mode,
        keys: input,
        scale = '.65',
        hour = 16.31,
        weather = 0,
        fov = 64,
        floor = false,
      }) => {
        const { settings, p, places, move, keys, landAt, renderer, frame, U } = check
        const door = places[32]
        Object.assign(settings, { scale, hour, weather, fov })
        if (at) {
          const [u, v, yaw, pitch] = at
          const z = 49930 + v
          if (floor) landAt(door.x + u, z, yaw, pitch)
          else Object.assign(p, { x: door.x + (u * 15000) / 10440, z, yaw, pitch })
        }
        if (mode) check.mode(mode)
        for (const k of input || []) keys.add(k)
        for (let n = Math.ceil(dt * 60), j = 0; j < n; j++) move(dt / n)
        keys.clear()
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const $ = (i) => document.getElementById(i)
        return {
          mode: p.mode,
          at: p.deck?.id,
          lift: !!p.lift,
          sat: !!p.cafeSeat,
          time: p.now,
          door: p.pod?.gate?.lock,
          vessel: p.pod?.terminal,
          x: (p.x - door.x) * (p.deck?.id === 'south' ? 10440 / 15000 : 1),
          z: p.z - 49930,
          y: p.y,
          label: $('liftlabel').textContent,
          hello: !$('hello').hidden,
          who: $('neighbour').textContent,
          words: $('reply').textContent,
          pin: $('greeting').textContent,
          bearing: $('bearing').textContent,
          people: U.terminalGuests.value,
          gl: gl.getError(),
          mirror: U.deckMirror.value,
          tones: window.tones,
        }
      },
      params,
    )
    console.log(
      name,
      JSON.stringify([
        m.mode,
        m.at,
        m.label,
        m.people,
        m.hello,
        m.who,
        m.pin,
        m.words,
        m.x.toFixed(2),
        m.z.toFixed(2),
        m.y.toFixed(2),
        m.gl,
      ]),
    )
    assert.deepEqual(errors, [])
    assert.equal(m.gl, 0)
    if (name) await snap(name)
    return m
  }
  await key('b')
  await key('m')
  const target = page.locator('#destinations button').filter({ hasText: 'South Terminal' })
  assert.equal(await target.count(), 1)
  await target.first().click()
  await snap('terminal-map')
  await page.click('#travel')
  let m = await frame('concourse', { scale: '1' })
  assert(m.at === 'south' && m.people === 14 && m.label === 'Launch' && m.mirror)
  m = await frame('officer', { at: [6.108, 0.548, 2.905, -0.093], scale: '1', dt: 0.483 })
  assert(m.hello && m.at === 'south')
  await key('e')
  m = await frame('directions', { dt: 1.22, scale: '1' })
  assert(m.who && m.words.includes('Cassini Hall') && m.hello)
  await key('e')
  m = await frame('', { dt: 0.29 })
  assert(m.pin.includes('Pinned') && m.bearing.includes('Cassini Hall'))
  await page.evaluate(() => document.getElementById('bearing').click())
  m = await frame('seating', { at: [18.7, -8.335, 0, -0.081], dt: 11, weather: 5 })
  assert(m.label === 'Sit' && m.people === 14)
  await key('x')
  m = await frame('lounge', { dt: 1, scale: '1', weather: 5 })
  assert(m.sat && m.label === 'Stand up' && Math.abs(m.y - 4561.271) < 0.001)
  await key('x')
  m = await frame('', { dt: 0.75 })
  assert(!m.sat && m.label === 'Sit')
  m = await frame('walkway', { at: [0, -18.84, 0, 0.081] })
  assert(m.label === 'Ground lift')
  await key('x')
  m = await frame('lowering', { dt: 19.8 })
  assert(m.lift && m.y > 2000 && m.y < 2600)
  await key('x')
  m = await frame('exit', { dt: 1, scale: '1' })
  assert(!m.lift && !m.at && m.y < 65 && m.label === 'Terminal lift')
  m = await frame('road', { floor: true, at: [-21.73, -35.2, Math.PI * 0.5, 0.146], dt: 0.447, scale: '1' })
  m = await frame('entrance', { dt: 6.47, keys: ['KeyW'] })
  assert(m.x > -0.953 && m.label === 'Terminal lift')
  await key('x')
  m = await frame('lift', { dt: 9.21 })
  assert(m.lift)
  m = await frame('overlook', { dt: 22.03 })
  assert(m.lift)
  m = await frame('bridge', { dt: 8.4, scale: '1' })
  assert(!m.lift && m.at === 'south' && Math.abs(m.z + 31.4) < 0.001)
  m = await frame('boarding', { dt: 8.925, keys: ['KeyW'], scale: '1' })
  assert(m.label === 'Launch' && m.z > -1.05)
  m = await frame('guardrail', { dt: 4, keys: ['KeyW', 'ShiftLeft'] })
  assert(m.z > 4.1 && m.z <= 4.31)
  await key('x')
  m = await frame('flight', { dt: 0.049 })
  assert(m.vessel && m.door === 0)
  m = await frame('opening', { dt: 2.08 })
  assert(m.door > 0.6 && m.door < 1)
  await frame('', { dt: 1.2 })
  m = await frame('hands', { dt: 0.559, keys: ['ArrowDown'], scale: '1' })
  assert(m.tones.includes(109.73) || m.tones.some((n) => Math.abs(n - 109.73) < 0.01))
  assert(m.tones.includes(124))
  await key('o')
  m = await frame('instant-return')
  assert(!m.vessel && m.at === 'south' && m.label === 'Launch')
  await key('f')
  m = await frame('free-flight')
  assert(!m.at && m.mode === 'fly' && m.label === 'Land here')
  await key('x')
  m = await frame('', { dt: 0.61 })
  assert(m.at === 'south' && m.mode === 'walk')
  assert.deepEqual(errors, [])
  console.log(
    'Checked map, chat, bearings, seats, rainy day, lift, ground approach, boarding, audio and shortcuts',
  )
} finally {
  await browser.close()
}
