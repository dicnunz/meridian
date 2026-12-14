import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { labDoor, room, tuningPosition, programmes, consolePin, dishes } from '../src/receiver.js'
const [root = 'dist', out = 'qa/listen'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 864, height: 524 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const snap = async (name) =>
    page.screenshot({ type: 'jpeg', quality: 92, path: out + '/' + name + '.jpg' })
  await page.evaluate(({ x, z, yaw, pitch }) => {
    let { settings, landAt, frame } = check
    settings.scale = '.45'
    settings.hour = 18
    settings.weather = 3
    landAt(x, z, yaw, pitch)
    frame(performance.now(), undefined, 4)
  }, labDoor)
  const walk = async (key) =>
    page.evaluate((key) => {
      let { keys, move, p, frame } = check
      keys.add(key)
      let worst = 0
      for (let j = 0; j < 202; j++) {
        const before = p.y
        move(1 / 60)
        worst = Math.max(worst, Math.abs(p.y - before))
      }
      keys.clear()
      for (let j = 0; j < 22; j++) move(1 / 60)
      p.pitch = -0.192
      frame(performance.now(), undefined, p.now)
      return {
        x: p.x,
        y: p.y,
        z: p.z,
        mode: p.mode,
        sheltered: p.sheltered,
        worst,
        hidden: document.getElementById('elevator').hidden,
        label: document.getElementById('liftlabel').textContent,
      }
    }, key)
  const pos = await walk('KeyW')
  console.log('Desk', pos, room(pos.x, pos.z))
  assert(tuningPosition(pos) && pos.sheltered && !pos.hidden)
  assert.equal(pos.label, 'Listen')
  assert(pos.worst < 0.2)
  await snap('desk')
  let prev = []
  const palettes = []
  for (let i = 0; i < 5; i++) {
    if (i === 1) await page.setViewportSize({ width: 360, height: 728 })
    if (i === 3) await page.setViewportSize({ width: 712, height: 329 })
    if (i === 4) await page.setViewportSize({ width: 1200, height: 633 })
    if (i % 2 === 1) await page.locator('#elevator').tap()
    else await page.keyboard.press('KeyX')
    let state = await page.evaluate((i) => {
      let { frame, p, settings, scene, U } = check
      settings.hour = 15 + i * 1.6
      frame(performance.now(), undefined, p.now + 6.08)
      const matrix = scene.children
        .filter((o) => o.visible && o.userData.kind === 'dish')
        .map((o) => o.rotation.toArray().slice(0, 2))
      const g = U.spectra.value.image.getContext('2d')
      const rgb = Array.from(g.getImageData(7, 960 - 480 + 90 + (i % 4) * 94, 1, 1).data)
      let accent = Array.from(g.getImageData(29, 570 + (i % 4) * 94, 1, 1).data)
      const b = document.getElementById('elevator').getBoundingClientRect()
      return {
        matrix,
        rgb,
        accent,
        accessible:
          b.width > 10 && b.x >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && b.top >= 0,
        enabled: document.getElementById('sound').checked,
        label: document.getElementById('liftlabel').textContent,
      }
    }, i)
    console.log(programmes[i % 4].name, state)
    assert(state.enabled && state.accessible)
    assert.equal(state.matrix.length, 4)
    if (prev.length)
      for (let j = 0; j < 4; j++)
        assert(Math.hypot(...prev[j].map((x, k) => x - state.matrix[j][k])) > 0.14)
    prev = state.matrix
    assert.equal(state.label, 'Next signal')
    const accent =
      '#' +
      state.accent
        .slice(0, 3)
        .map((c) => c.toString(16).padStart(2, '0'))
        .join('')
    assert.equal(accent, programmes[i % 4].colour)
    palettes.push(accent)
    await snap('channel' + i)
  }
  assert.equal(new Set(palettes).size, 4)
  const exit = await walk('KeyS')
  console.log('Return', exit, room(exit.x, exit.z))
  assert(exit.hidden && !exit.sheltered)
  assert(Math.hypot(exit.x - labDoor.x, exit.z - labDoor.z) < 0.092)
  await page.setViewportSize({ width: 366, height: 736 })
  const portrait = await page.evaluate(() => {
    let { visit, places, frame, settings, p } = check
    visit(places.find((o) => o.name === 'Signal room'))
    settings.scale = '1'
    settings.hour = 12
    settings.weather = 0
    frame(performance.now(), undefined, 41)
    return { x: p.x, y: p.y, z: p.z, mode: p.mode }
  })
  assert(tuningPosition(portrait))
  assert(room(portrait.x, portrait.z).v > 0.95)
  await snap('portrait')
  await page.setViewportSize({ width: 776, height: 434 })
  for (let i = 0; i < 4; i++) {
    const entry = await page.evaluate(
      ({ x, z, i }) => {
        let { p, frame, landAt, keys, move, settings } = check
        settings.scale = '.66'
        settings.hour = i === 0 ? 5.8 : 14
        landAt(x, z + 25, 0, 0.21)
        frame(performance.now(), undefined, 48)
        let startY = p.y
        keys.add('KeyW')
        for (let j = 0; j < 206; j++) move(1 / 60)
        keys.clear()
        for (let j = 0; j < 40; j++) move(1 / 60)
        p.pitch = -0.17
        frame(performance.now(), undefined, 55)
        return { i, x: p.x - x, z: p.z - z, rise: p.y - startY }
      },
      { ...dishes[i], i },
    )
    console.log('Dish', entry)
    assert(entry.z < 13.24 && entry.z > 12.9)
    if (i === 0 || i === 3) await snap('steps' + i)
  }
  await page.keyboard.press('KeyB')
  assert(!(await page.locator('#sound').isChecked()))
  assert(!errors.length, errors.join('\n').slice(0, 600))
  const code = (
    await build({
      stdin: {
        contents: `import {labAudio} from './src/radioSound.js'
      import {radio,observatory} from './src/receiver.js'
      window.labSounds={labAudio,radio,observatory}`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    })
  ).outputFiles[0].text
  await page.addScriptTag({ content: code })
  const result = await page.evaluate(async (pos) => {
    const { labAudio, radio, observatory } = window.labSounds
    const seconds = 25,
      rate = 48000
    const ctx = new OfflineAudioContext(2, seconds * rate, rate)
    const play = labAudio(ctx, ctx.destination)
    radio.active = true
    for (let j = 0; j < seconds * 8; j++) {
      const t = j / 8
      radio.index = Math.min(3, Math.floor(t / 5))
      play({ ...pos, now: t, x: pos.x + (t >= 20 ? 21 : 0) }, t)
    }
    const buffer = await ctx.startRendering()
    return [0, 1].map((c) => {
      const s = buffer.getChannelData(c)
      const rms = []
      let peak = 0
      for (let j = 0; j < seconds; j++) {
        let sum = 0
        for (let k = j * rate; k < (j + 1) * rate; k++) {
          sum += s[k] * s[k]
          peak = Math.max(peak, Math.abs(s[k]))
        }
        rms.push(Math.sqrt(sum / rate))
      }
      return { c, peak, active: Math.min(...rms.slice(1, 20)), residual: Math.max(...rms.slice(22)) }
    })
  }, pos)
  console.log('25 s offline stereo, 48 kHz', result)
  for (const { peak, active, residual } of result)
    assert(peak < 0.48 && active > 0.02 && residual < 0.00001)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
