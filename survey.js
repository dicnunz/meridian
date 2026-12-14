// Each orbit visits 64 longitudes on one axial band. Alternate directions to
// exercise both periodic seams and unload/rebuild every neighborhood cache.
import { chromium } from 'playwright'
import { launchOptions } from './tools/chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [
  label = 'roads',
  passes = '1',
  width = '512',
  scale = '0.55',
  limit = '2099-01-01T00:00:00Z',
  bands = '64',
  offset = '0',
] = process.argv.slice(2)
const W = +width,
  H = Math.round(W * 0.625)
const dir = 'qa/' + label
fs.mkdirSync(dir, { recursive: true })
const path = dir + '/results.ndjson'
let stop = Date.parse(limit),
  start = Date.now()
let index = fs.existsSync(path)
  ? fs.readFileSync(path, 'utf8').trim().split('\n').filter(Boolean).length
  : 0
const selection = process.env.MERIDIAN_SELECTION
const clearDay = process.env.MERIDIAN_CLEAR === '1'
if (clearDay && !selection) throw Error('Provide MERIDIAN_SELECTION to recheck low visibility in daylight.')
const selected = selection
  ? fs
      .readFileSync(selection, 'utf8')
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s))
      .filter((r) => r.sd < 3 || r.error || r.failures || r.context || r.black > 0.5 || r.white > 0.5)
      .map((r) => r.n)
  : null
let failures = [],
  n = index
let browser
async function init() {
  browser = await chromium.launch(launchOptions(['--disable-background-timer-throttling']))
  let page = await browser.newPage({ viewport: { width: W, height: H } })
  page.on('pageerror', (e) => failures.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') failures.push(m.text().slice(0, 750))
  })
  if (process.env.MERIDIAN_BUILD)
    await page.route('http://127.0.0.1:3000/**', (route) =>
      route.fulfill({ path: process.env.MERIDIAN_BUILD + '/index.html', contentType: 'text/html' }),
    )
  await page.goto('http://127.0.0.1:3000/?still', { timeout: 420000 })
  await page.waitForFunction(() => window.ready, {}, { timeout: 420000 })
  return page
}
try {
  let page = await init(),
    retries = 0
  for (; index < (selected?.length ?? Number(passes) * Number(bands) * 64) && Date.now() < stop; index++) {
    n = selected?.[index] ?? index
    if (fs.existsSync(dir + '/pause')) break
    let tick = Date.now()
    try {
      let result = await page.evaluate(
        ({ n, scale, bands, offset, clearDay }) => {
          let { frame, settings, landAt, p, renderer, ground } = check
          let row = Math.floor(n / 64) % bands,
            j = ((row * 17) % 64) - 32,
            i = (row % 2 ? 63 - (n % 64) : n % 64) - 32
          let pass = offset + Math.floor(n / (bands * 64)),
            angle = Math.PI * 0.5 * (pass % 4)
          let z = j * 1562.5 + (j === -32 ? 30 : 0)
          let t = z + 25180
          let x =
            (i * Math.PI * 30000) / 64 +
            57 * Math.sin(t * 0.0027) +
            16 * Math.sin(t * 0.009) +
            7 * Math.sin(t * 0.017)
          let h = ground(x, z)
          // Ground-level topological checks, then low approaches, altitude and dusk.
          let alt = [0, 0, 6000, 0, 0, 350, 2350, 82, 0, 620, 0, 1][pass % 12]
          let hour = [10, 17.4, 10.5, 21, 7, 15.5, 22, 14, 13, 16, 15, 12][pass % 12]
          let weather = [1, 2, 0, 0, 1, 3, 0, 0, 0, 4, 0, 1][pass % 12]
          if (pass < 12) {
            angle = Math.PI * 0.5 * [1, 2, 0, 3, 0, 1, 2, 3, 2, 0, 3, 1][pass]
            if (pass === 10) angle += Math.PI * 0.25
            if (pass === 11) {
              alt = 11500
              angle += Math.cos(n * 0.145)
            }
          }
          if (pass >= 12 && pass < 20) {
            angle += Math.sin(n * 0.21)
            z += Math.cos(n * 0.5) * 470
            x += Math.sin(n * 0.63) * 600
            alt = 200 + 2400 * Math.abs(Math.sin(0.74 * n))
          }
          if (j === -32 && Math.cos(angle) > 0.5) angle = Math.PI
          let pitch = alt ? -0.32 : 0.09
          if (pass === 11) pitch = 0.63
          if (pass === 9) pitch = -0.72
          if (pass >= 12) pitch = Math.sin(n * 0.197) * 0.94
          // Release sweeps vary the exposure, altitude and angle at every
          // sector. Preserve the sector centre even during oblique flyovers.
          if (pass >= 20) {
            const rowNumber = Math.floor(n / 64),
              cell = n % 64
            const pick = (cell * 7 + rowNumber * 13 + pass * 17) % 24
            weather = [3, 5, 1, 2, 0, 4, 0, 1, 0, 3, 2, 5][pick % 12]
            hour = [5.95, 8.2, 11.3, 14.7, 16.1, 18.3, 19.7, 21.4][(pick + 3 * rowNumber + pass) % 8]
            alt = [0, 71, 1320, 0, 870, 0, 3900, 130, 0, 0, 94, 0][
              (pick + cell * 2 + pass + rowNumber) % 12
            ]
            if (alt > 0 && pick < 6 && pass % 2) alt += 4601
            if (pick === 23) alt = 6830
            angle = (n * 2.3999632297 + pass * 0.31) % (Math.PI * 2)
            if (j === -32 && Math.cos(angle) > -0.08) angle = Math.PI + 0.883 * Math.sin(n)
            pitch =
              alt > 2950
                ? -0.315 - 0.59 * Math.sin(n * 0.786)
                : alt
                  ? -0.296 - 0.337 * (0.5 + 0.5 * Math.sin(0.724 * n))
                  : 0.138 * Math.sin(n * 1.65)
            if (alt === 0 && h < 0.1) alt = 3.2
          }
          // Compare the same position, pitch and heading in clear weather at midday.
          if (clearDay) {
            hour = 13
            weather = 1
          }
          landAt(x, z, angle, pitch, alt)
          settings.hour = hour
          settings.weather = weather
          settings.scale = scale
          frame(performance.now(), undefined, pass >= 20 ? n * 0.51 + 9.9 : undefined)
          let gl = renderer.getContext(),
            w = gl.drawingBufferWidth,
            hg = gl.drawingBufferHeight
          let pixels = new Uint8Array(w * hg * 4)
          gl.readPixels(0, 0, w, hg, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
          let min = 255,
            max = 0,
            total = 0,
            count = 0,
            black = 0,
            bright = 0,
            sq = 0
          for (let b = 0; b < pixels.length; b += 4 * 17) {
            let y = (pixels[b] + pixels[b + 1] * 2 + pixels[b + 2]) / 4
            total += y
            count++
            sq += y * y
            min = Math.min(y, min)
            max = Math.max(y, max)
            if (y < 2) black++
            if (y > 254) bright++
          }
          let m = total / count,
            sd = Math.sqrt(Math.max(0, sq / count - m * m))
          return {
            n,
            i,
            j,
            pass,
            h: +h.toFixed(2),
            alt,
            eye: +p.y.toFixed(2),
            hour,
            weather,
            mean: +m.toFixed(2),
            sd: +sd.toFixed(2),
            black: +(black / count).toFixed(3),
            white: +(bright / count).toFixed(3),
            min,
            max,
            width: w,
            heap: Math.round((performance.memory?.usedJSHeapSize || 0) / 1048576),
            tris: renderer.info.render.triangles,
            calls: renderer.info.render.calls,
            mem: renderer.info.memory.geometries,
            textures: renderer.info.memory.textures,
            error: gl.getError(),
            context: gl.isContextLost(),
            horizon: !!document.getElementById('horizon')?.offsetWidth,
            label: document.getElementById('sector')?.textContent,
          }
        },
        { n, scale, bands: +bands, offset: +offset, clearDay },
      )
      result.ms = Date.now() - tick
      if (failures.length) {
        result.failures = failures
        failures = []
      }
      let bad =
        result.error ||
        result.context ||
        result.black > 0.5 ||
        result.sd < 3 ||
        result.white > 0.5 ||
        result.failures ||
        !Number.isFinite(result.eye)
      if (selected && (index % 23 === 0 || (!clearDay && !result.horizon))) {
        await page.screenshot({ path: dir + '/guide-' + n + '.jpg', quality: 92 })
      }
      if (bad || n % 113 === 0 || clearDay) {
        let jpeg = await page.evaluate(
          () => document.getElementById('game').toDataURL('image/jpeg', 0.88).split(',')[1],
        )
        fs.writeFileSync(dir + '/' + n + '.jpg', Buffer.from(jpeg, 'base64'))
      }
      fs.appendFileSync(path, JSON.stringify(result) + '\n')
      if (bad) {
        console.log('Anomaly', result.n, result.pass, result.error, result.sd, result.mean)
        if (result.context) throw Error('WebGL context lost')
      }
      if ((n + 1) % 128 === 0)
        console.log(label, n + 1, Math.round((Date.now() - start) / 1000) + 's', new Date().toISOString())
      retries = 0
    } catch (e) {
      console.warn('retry', n, String(e).slice(0, 200))
      if (++retries > 2) throw e
      await browser.close()
      page = await init()
      index--
    }
  }
} finally {
  if (browser) await browser.close()
}
console.log('survey finished', index, new Date().toISOString())
