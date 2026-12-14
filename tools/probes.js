import { launchOptions } from './chromium.js'
// Capture the station itself for the semigloss paint and glass. Six equal-time
// square views per location are resampled into a single equirectangular atlas.
import { chromium } from 'playwright'
import fs from 'node:fs'
const root = process.argv[2] || 'dist',
  size = +(process.argv[3] || 736)
const file = process.argv[4] || 'assets/gloss.webp'
const sites = [
  [1.25, -25177, 32],
  [-22125, 29693.9, 181],
  [-17646.04, -39062.5, 162],
  [-35390, 9383.3, 89],
]
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.setDefaultTimeout(150000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const payload = await page.evaluate(
    ({ sites, N }) => {
      const { renderer, settings, landAt, frame } = window.check
      Object.assign(settings, { scale: '1', hour: 13.08, weather: 0, fov: 90 })
      const source = document.createElement('canvas'),
        target = document.createElement('canvas')
      source.width = source.height = N
      const W = 1536,
        H = W / 2
      target.width = W
      target.height = H * sites.length
      const sc = source.getContext('2d', { willReadFrequently: true })
      const tc = target.getContext('2d', { alpha: false })
      const result = tc.createImageData(W, H)
      const PI = Math.PI,
        A = PI * 0.5
      function get([x, z, t], yaw, pitch) {
        landAt(x, z, yaw, pitch, 1.41)
        frame(performance.now(), undefined, t)
        sc.drawImage(renderer.domElement, 0, 0, N, N)
        const p = sc.getImageData(0, 0, N, N).data
        const s = Math.sin(yaw),
          c = Math.cos(yaw),
          v = Math.sin(pitch),
          b = Math.cos(pitch)
        return { p, fw: [s * b, v, -c * b], rt: [c, 0, s], up: [-s * v, b, c * v] }
      }
      for (let layer = 0; layer < sites.length; layer++) {
        const frames = [
          [0, 0],
          [A, 0],
          [PI, 0],
          [-A, 0],
          [0, A],
          [0, -A],
        ].map(([a, b]) => get(sites[layer], a, b))
        for (let j = 0; j < H; j++) {
          const lat = (0.5 - (j + 0.5) / H) * PI
          const y = Math.sin(lat),
            r = Math.cos(lat)
          for (let i = 0; i < W; i++) {
            const az = ((i + 0.5) / W - 0.5) * 2 * PI
            const x = r * Math.sin(az),
              z = -r * Math.cos(az)
            const dot = (a) => a[0] * x + a[1] * y + a[2] * z
            let f,
              d = -1
            for (const face of frames) {
              let k = dot(face.fw)
              if (k > d) {
                d = k
                f = face
              }
            }
            const u = Math.max(0, Math.min(N - 1.001, (0.5 + (0.5 * dot(f.rt)) / d) * N - 0.5))
            const v = Math.max(0, Math.min(N - 1.001, (0.5 - (0.5 * dot(f.up)) / d) * N - 0.5))
            const row = v | 0,
              col = u | 0,
              k = 4 * (row * N + col),
              a = u - col,
              b = v - row
            const l = 4 * (j * W + i),
              data = f.p
            for (let channel = 0; channel < 3; channel++) {
              const k1 = k + channel,
                k2 = k1 + 4 * N
              result.data[l + channel] =
                (data[k1] * (1 - a) + a * data[k1 + 4]) * (1 - b) +
                (data[k2] * (1 - a) + a * data[k2 + 4]) * b
            }
            result.data[l + 3] = 255
          }
        }
        tc.putImageData(result, 0, layer * H)
      }
      return target.toDataURL('image/webp', 0.925).split(',')[1]
    },
    { sites, N: size },
  )
  if (errors.length) throw new Error(errors.join('\n').slice(0, 2000))
  fs.writeFileSync(file, Buffer.from(payload, 'base64'))
  console.log(file, fs.statSync(file).size)
} finally {
  await browser.close()
}
