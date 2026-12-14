import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/tvUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1184, height: 716 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 740))
      errors.push(m.text().slice(0, 700))
    }
  })
  await page.addInitScript(() => {
    const connect = AudioContext.prototype.createMediaElementSource
    window.analyzers = []
    AudioContext.prototype.createMediaElementSource = function () {
      const source = connect.apply(this, arguments)
      const listener = this.createAnalyser()
      listener.fftSize = 512
      source.connect(listener)
      window.analyzers.push(listener)
      return source
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=21')
  await page.waitForFunction(() => window.ready)
  const snap = async (key) => page.screenshot({ path: out + '/' + key + '.jpg', quality: 97 })
  const click = (id) => page.tap('#' + id),
    press = (key) => page.keyboard.press(key)
  const tune = async () => page.waitForFunction(() => check.tv.failed || check.tv.video?.readyState >= 2)
  const view = async (name, pos, zoom = 1, n = 0, scale = '1', hour = 14.5) => {
    const stats = await page.evaluate(
      ([pos, zoom, n, scale, hour]) => {
        const { p, settings, move, frame, tv, visit, places, renderer } = check
        if (typeof pos === 'number') visit(places[pos])
        else if (pos) {
          const [u, v, yaw = 0, pitch = -0.17] = pos
          visit({ x: 77.82311294471583 - v, z: -24907.0625 + u, yaw: Math.PI * 0.5 + yaw, pitch })
        }
        p.zoom = zoom
        settings.scale = scale
        settings.hour = hour
        for (let i = 0; i < n; i++) move(0.0125)
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const el = (k) => document.getElementById(k)
        const data = new Float32Array(512)
        window.analyzers[0]?.getFloatTimeDomainData(data)
        return {
          x: p.x,
          z: p.z,
          gl: gl.getError(),
          power: tv.on,
          signal: tv.signal.value,
          failed: tv.failed,
          time: tv.video?.currentTime,
          paused: tv.video?.paused,
          muted: tv.video?.muted,
          seconds: tv.video?.duration,
          energy: Math.sqrt(data.reduce((s, v) => s + v * v, 0) / 512),
          control: el('cockpit').hidden ? '' : el('changeview').textContent,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
        }
      },
      [pos, zoom, n, scale, hour],
    )
    await snap(name)
    console.log(name, stats)
    assert.equal(errors.length, 0)
    assert.equal(stats.gl, 0)
    return stats
  }
  const location = [-3.096, -2.344, 0, -0.337]
  let v = await view('off', location, 1.823)
  assert(!v.power && v.action === 'TV on')
  await press('x')
  await tune()
  v = await view('first', null, 1.823)
  assert(v.power && v.signal === 2 && v.action === 'TV off' && v.muted)
  await press('b')
  const heard = await view('sound', null, 2.65, 8, '1', 22)
  assert(!heard.muted && heard.time !== v.time)
  assert(Math.abs(heard.seconds - 175) < 0.05)
  for (let t of [1, 2, 5, 8, 12, 18, 19, 21, 23, 24]) {
    await page.evaluate(
      (t) => {
        check.tv.video.currentTime = t
      },
      t * 7 + 0.55,
    )
    await page.waitForFunction(() => !check.tv.video.seeking && check.tv.video.readyState > 1)
    v = await view('program' + t, null, 2.65, 9, t === 1 ? '1' : '.53', 22)
    assert.equal(v.signal, 2)
    assert(v.energy > 0 || heard.energy > 0)
  }
  await click('elevator')
  v = await view('dark', null, 2.65, 0, '1', 22)
  assert(!v.power && v.paused)
  v = await view('chair', [-1.554, 1.327])
  assert.equal(v.action, 'Sit on sofa')
  await click('elevator')
  v = await view('seated', null, 1, 84)
  assert(v.control === 'TV on' && v.action === 'Stand up')
  await press('c')
  await tune()
  v = await view('seatedTV', null, 1, 4, '1', 21)
  assert(v.power && v.control === 'TV off')
  await view('zoom', null, 4, 9, '1', 21)
  await page.setViewportSize({ width: 370, height: 688 })
  await view('portrait', null, 2.7, 6, '.88', 21)
  await click('cockpit')
  v = await view('pocket', null, 1, 6, '.51', 14)
  assert(!v.power)
  await click('cockpit')
  await press('x')
  v = await view('return', null, 1, 7, '.51', 14)
  assert(v.power && v.action === 'Sit on sofa')
  v = await view('home', 0, 1, 0, '.46', 14)
  assert(!v.power && v.paused)
  assert(!errors.length)
  console.log('OK')
} finally {
  await browser.close()
}
