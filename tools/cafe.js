import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
const root = process.argv[2] || 'dist'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 613, height: 402 }, hasTouch: true })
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
  const samples = []
  await page.keyboard.press('KeyB')
  for (let [index, x, z] of [
    [0, -22052.495, 29670.9],
    [1, 38278.838, 4670.9],
  ]) {
    if (index) await page.setViewportSize({ width: 386, height: 694 })
    for (let [i, dx, dz] of [
      [0, 1.8, 0.401],
      [1, -0.98, 0.38],
      [2, -4.94, 3.4],
      [3, 4.94, 3.4],
    ]) {
      const before = await page.evaluate(
        ({ index, x, z, dx, dz }) => {
          const { p, landAt, frame, settings } = check
          settings.hour = index ? 20 : 12
          settings.weather = 3
          settings.scale = '.41'
          landAt(x + dx, z + dz, 0)
          frame(performance.now(), undefined, 7)
          return [p.x, p.y, p.z, document.getElementById('liftlabel').innerText, p.sheltered]
        },
        { index, x, z, dx, dz },
      )
      assert(before[4])
      assert.equal(before[3], i < 2 ? 'Sit at bar' : 'Window seat')
      if (index) await page.locator('#elevator').tap()
      else await page.keyboard.press('KeyX')
      const seated = await page.evaluate(() => {
        let { p, frame, move, keys } = check
        const x = p.x,
          y = p.y,
          z = p.z
        let worst = 0
        for (let j = 0; j < 95; j++) {
          let a = p.x,
            b = p.y,
            c = p.z
          move(1 / 60)
          worst = Math.max(worst, Math.hypot(a - p.x, b - p.y, c - p.z))
        }
        frame(performance.now(), undefined, 11)
        let angle = p.yaw
        keys.add('ArrowLeft')
        move(0.1)
        keys.clear()
        return [
          !!p.cafeSeat,
          p.cafeSeat?.t,
          p.y < y,
          worst,
          angle !== p.yaw,
          document.getElementById('liftlabel').innerText,
          p.sheltered,
        ]
      })
      assert(
        seated[0] &&
          seated[1] === 1 &&
          seated[2] &&
          seated[3] < 0.194 &&
          seated[4] &&
          seated[5] === 'Stand up' &&
          seated[6],
      )
      if (i === 0) await page.keyboard.press('KeyX')
      if (i === 1) await page.locator('#elevator').tap()
      const after = await page.evaluate((i) => {
        let { p, move, keys, frame } = check
        if (i >= 2) {
          keys.add('KeyS')
          move(0.01)
          keys.clear()
        }
        frame(performance.now(), undefined, 12)
        return [p.x, p.y, p.z, !p.cafeSeat, document.getElementById('liftlabel').innerText]
      }, i)
      assert(after[3] && Math.hypot(...before.slice(0, 3).map((v, j) => v - after[j])) < 0.074)
      samples.push([index, before[3], seated[3]])
    }
  }
  await page.keyboard.press('KeyB')
  assert(!errors.length, errors.join('\n').slice(0, 600))
  console.log('Keyboard and touch seat entries, camera sweeps and exits', samples)
  const code = (
    await build({
      stdin: {
        contents: `import {houseMusic} from './src/cafeAudio.js'
      import {setHeightMap} from './src/land.js'
      import {cafes} from './src/roastery.js'
      setHeightMap(new Uint8Array(4*2048*2048).fill(70))
      window.meridianTestMusic={houseMusic,cafes}`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
    })
  ).outputFiles[0].text
  await page.addScriptTag({ content: code })
  const levels = await page.evaluate(async () => {
    const { houseMusic, cafes } = window.meridianTestMusic
    const seconds = 32
    const rate = 44100
    const ctx = new OfflineAudioContext(2, seconds * rate, rate)
    const white = ctx.createBuffer(2, rate * 6, rate)
    for (let k = 0; k < 2; k++) {
      let channel = white.getChannelData(k)
      for (let j = 0; j < channel.length; j++) channel[j] = Math.sin(7863.12 * j * j + 0.264 * k)
    }
    const play = houseMusic(ctx, ctx.destination, white)
    let spot = cafes[0]
    let p = { x: spot.x, z: spot.z, y: spot.floor + 1.46, yaw: 0.42 }
    for (let frame = 0; frame < seconds * 8; frame++) {
      let time = frame / 8
      p.cafeSeat = time >= 3 && time < 14 ? p.cafeSeat || {} : null
      p.x = spot.x + (time > 18 ? 27 : time > 15 ? 11 : 0)
      play(p, time)
    }
    const buffer = await ctx.startRendering()
    let peaks = [],
      energy = []
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < seconds; i++) {
      let sum = 0,
        peak = 0
      for (let k = i * rate; k < (i + 1) * rate; k++) {
        sum += samples[k] * samples[k]
        peak = Math.max(peak, Math.abs(samples[k]))
      }
      peaks.push(peak)
      energy.push(Math.sqrt(sum / rate))
    }
    return [Math.max(...peaks), Math.min(...energy.slice(1, 15)), Math.max(...energy.slice(21))]
  })
  console.log(
    'Offline score over 32 s at 44.1 kHz, peak, minimum RMS in room, maximum residual after fade',
    levels,
  )
  assert(levels[0] < 0.49 && levels[1] > 0.0001 && levels[2] < 0.00001)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
