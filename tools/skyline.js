// Check changes of resolution at the same instant and pose. Observing
// the running application also exercises its framebuffer allocation,
// depth decoding and transition between alternative projections.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [root = 'dist', out = 'qa/skyline', projection = 'native'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const scenarios = [
  ['Mailbox', 6.1, -25180, -0.12, 0.115, 0],
  ['Canopy', 6.1, -25180, -0.09, 0.515, 0],
  ['Cloud street', 66, -25678, 1.517, 0.583, 234],
  ['Sea', 6, -27417, -0.092, -0.231, 716],
  ['Cloud edge', 6, -28543, -0.54, -0.248, 1494],
  ['Pilots', 6, -28543, 0.71, -0.12, 3218],
  ['Airway', 6, -28543, 0.71, -0.12, 3218, 8.71],
  ['Backlight', 310, -29156, -0.194, -0.076, 9811],
  ['Spoke', 442, -49419, 0.06, -0.058, 8411],
  ['Collar', 689, 49501, 3.093, 0.074, 4260],
  ['Dawn', 21, -24443, 0.145, 0.532, 1772, 6.47],
  ['Afterglow', 21, -24443, 0.145, 0.532, 1772, 20.23],
  ['Night', 21, -24443, 0.145, 0.532, 1772, 23.71],
  ['Valley', 33643, -248, 1.69, 0.518, 481],
  ['Overhead', 312, -233, 1.75, 1.21, 51],
  ['District', 2192, -641, 0.428, 0.447, 5789, 10],
  ['Shadows', 2192, -641, 0.428, 0.447, 5789, 10, 1],
  ['Overcast', 2192, -641, 0.428, 0.447, 5789, 10, 2],
  ['Fog', 2192, -641, 0.428, 0.447, 5789, 10, 4],
  ['Storm', 2192, -641, 0.428, 0.447, 5789, 10, 5],
  ['Evening', 21, -24443, -0.03, 0.093, 157, 19.841],
  ['Rain', 21, -24443, -0.03, 0.093, 157, 18.592, 3],
  ['Midnight', 0, -48166, 0.114, 0.528, 145, 22.097],
  ['Seal', 36899.842, 49987, Math.PI, 0.07, 0, 14.4, 1],
  ['Navigation', 12, -49900, -0.011, 0.061, 48, 14, 1],
  ['Tidal', 442, -49419, -0.431, 0.126, 0, 14, 1],
  ['Gantry', 36, 48841, 3.1, -0.14, 943, 21.08, 1],
  ['Satellite', 2924, -49645, 0.044, 0.231, 9210.02, 14, 1],
  ['Start', 6.1, -25180, -0.12, 0.115, 0, 15.5, 0],
]
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 2700))
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=22' + (projection === 'log' ? '&logdepth' : ''))
  await page.waitForFunction(() => window.ready)
  const rows = []
  for (const params of scenarios) {
    const data = await page.evaluate(([name, x, z, yaw, pitch, y, hour = 15.5, weather = 0]) => {
      const { p, landAt, frame, settings, renderer, lens } = check
      landAt(x, z, yaw, pitch, y)
      if (y) Object.assign(p, { mode: 'fly', pitch, yaw, y: Math.max(y, check.ground(x, z) + 2) })
      Object.assign(settings, { weather, hour, fov: 65 })
      const gl = renderer.getContext()
      const canvas = document.createElement('canvas')
      canvas.width = 96
      canvas.height = 54
      const ctx = canvas.getContext('2d', { willReadFrequently: true })
      const draw = (scale) => {
        settings.scale = scale
        const t = performance.now()
        frame(performance.now(), undefined, 22.31)
        const v = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, v)
        const time = performance.now() - t
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(renderer.domElement, 0, 0, 96, 54)
        const bytes = ctx.getImageData(0, 0, 96, 54).data
        if (gl.getError() || gl.isContextLost() || lens.uniforms.compactDepth?.value)
          throw Error('Framebuffer invalid')
        return { bytes, time, inverse: lens.uniforms.inverseZ.value, size: renderer.domElement.width }
      }
      function mean(values) {
        return values.reduce((a, b) => a + b, 0) / (values.length || 1)
      }
      function report(a, b) {
        const diffs = []
        for (let n = 0; n < a.bytes.length; n += 4) {
          let x = 0
          for (let i = n; i < n + 3; i++) x += Math.abs(a.bytes[i] - b.bytes[i])
          diffs.push(x / 3)
        }
        return [
          mean(diffs.slice(0, 96 * 26)),
          mean(diffs),
          diffs.sort((a, b) => a - b)[Math.floor(diffs.length * 0.95)],
        ]
      }
      const normal = draw('1'),
        motion = draw('.54'),
        balanced = draw('.72'),
        again = draw('.54')
      const luma = mean(Array.from(normal.bytes).filter((_, i) => i % 4 !== 3))
      return {
        name,
        weather,
        inverse: normal.inverse,
        luma,
        full: normal.time,
        fast: again.time,
        motion: report(normal, motion),
        balanced: report(normal, balanced),
        repeat: report(motion, again),
        sizes: [normal.size, motion.size, balanced.size, again.size],
      }
    }, params)
    assert.deepEqual(errors, [])
    assert(data.luma > 1 && data.luma < 254, JSON.stringify(data))
    if (projection === 'log') assert(!data.inverse)
    assert(
      data.sizes[0] > data.sizes[2] && data.sizes[2] > data.sizes[1] && data.sizes[1] === data.sizes[3],
    )
    rows.push(data)
    fs.writeFileSync(out + '/values.json', JSON.stringify(rows, null, 1))
    console.log(
      data.name,
      'luma',
      data.luma.toFixed(2),
      'top',
      data.motion[0].toFixed(2),
      'frame',
      data.motion[1].toFixed(2),
      'repeat',
      data.repeat[1].toFixed(2),
      'ms',
      Math.round(data.fast),
    )
  }
  const summary = { projection: rows[0].inverse ? 'reversed' : 'logarithmic', scenarios: rows.length }
  for (const key of ['motion', 'balanced', 'repeat'])
    for (const k of [0, 1]) {
      const points = rows.map((r) => r[key][k])
      summary[key + (k === 0 ? 'Upper' : 'Overall')] = points.reduce((a, b) => a + b) / points.length
    }
  console.log(JSON.stringify(summary))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
