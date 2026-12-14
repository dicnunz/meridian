import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'

// A field interpolation error is easiest to see underfoot. Count isolated
// black texels in a dry, sunlit patch and repeat the view at other scales.
const [folder = 'dist', out = 'qa/nearby'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1040, height: 642 } })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 760))
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: folder + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  await page.keyboard.press('KeyB')
  const poses = [
    ['pump', 28.24, -25244.62, -1.42, -0.605, 53, 11.86, 0],
    ['drive', 11.71, -25189.42, 1.2, -0.817, 65, 14.9, 0],
    ['wet', 18.01, -25198, 0.15, -0.8, 55, 14.9, 3],
    ['porch', 31.71, -25206, -0.073, -1.291, 63, 10.71, 1],
    ['highway', -4.59, -25191, 1.227, -0.768, 57, 12, 1],
    ['urban', -22199, 30024, 1.261, -0.867, 58, 12.5, 0],
    ['sunset', 14.5, -25212, -0.227, -0.248, 58, 17.673, 2],
    ['evening', 31.76, -25209.1, -0.11, -0.52, 60, 21.3, 0],
    ['ridge', 6.1, -25180, -0.12, 0.115, 65, 15.5, 0],
    ['court', -22192, 30032, -0.37, -0.15, 63, 15.5, 1],
  ]
  let peak = 0
  for (const scale of [1, 0.82, 0.49])
    for (let pose of poses) {
      const [name] = pose
      const sample = await page.evaluate(
        ({ pose, scale }) => {
          const [name, x, z, yaw, pitch, fov, hour, weather] = pose
          const { landAt, frame, settings, renderer } = check
          landAt(x, z, yaw, pitch)
          Object.assign(settings, { fov, hour, weather, scale: String(scale) })
          frame(performance.now(), undefined, 13.49)
          const gl = renderer.getContext()
          const { width: w, height: h } = renderer.domElement
          const a = new Uint8Array(w * h * 4)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, a)
          const d = (i) => Math.max(a[i], a[i + 1], a[i + 2])
          let dark = 0,
            sparkle = 0,
            under = 0
          const offsets = [-4, 4, -w * 4, w * 4, -4 - w * 4, 4 - w * 4, -4 + w * 4, 4 + w * 4]
          for (let y = 1; y < h - 1; y++)
            for (let x = 1; x < w - 1; x++) {
              const i = (y * w + x) * 4
              const v = d(i)
              if (x / w > 864 / 1040 && x / w < 1024 / 1040 && y / h < 146 / 642 && v < 50) dark++
              if (v < 12) {
                let n = 0
                for (let offset of offsets) if (d(i + offset) > 51) n++
                if (n >= 6) sparkle++
                if (y * 3 < h && n >= 6) under++
              }
            }
          return {
            dark,
            sparkle,
            under,
            height: h,
            image: renderer.domElement.toDataURL('image/jpeg', 0.955).split(',')[1],
          }
        },
        { pose, scale },
      )
      const { image, ...stats } = sample
      writeFileSync(out + '/' + name + scale + '.jpg', Buffer.from(image, 'base64'))
      console.log(name, scale, JSON.stringify(stats))
      if (name === 'pump' && scale === 1) assert(stats.dark < 6)
      if (!['evening', 'sunset', 'court', 'ridge'].includes(name)) peak = Math.max(peak, stats.under)
    }
  console.log('Peak isolated dark pixels on ground', peak)
  assert(peak < 65)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
