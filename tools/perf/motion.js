// Compare a slow pan through the ironwork with the same pan under
// each resolve. Register the images by the actual change of view before
// measuring shimmer. Motion on the floor is excluded from the sample.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { oneFile } from '../isolated.js'
import { launchOptions } from '../chromium.js'

const [
  root = 'dist',
  out = 'qa/motion',
  size = '.4',
  n = '18',
  pan = '.00169',
  cases = 'spatial,history,samples',
  reference = '',
] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
try {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-1800))
      console.error(errors.at(-1))
    }
  })
  const server = await oneFile(page, root + '/index.html')
  await page.goto(server.root + '?still&site=34', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const rows = []
  const referenceImage = reference ? readFileSync(reference).toString('base64') : ''
  for (let option of cases.split(',')) {
    const data = await page.evaluate(
      async ({ option, n, pan, size, referenceImage }) => {
        const { camera, p, U, lens, settings, visit, places, frame, renderer: r } = check
        const gl = r.getContext()
        visit(places[34])
        Object.assign(settings, { scale: size, hour: 15.5, weather: 1, fov: 65 })
        U.motionSamples.value = option === 'samples' || option === 'combined'
        U.motionHistory.value = option === 'history' || option === 'combined'
        const u = lens.uniforms,
          initial = p.yaw
        let last = null,
          previous = null
        const frames = [],
          stats = { option, n, pan, size },
          photos = []
        function draw(t) {
          const start = performance.now()
          frame(start, undefined, t)
          const w = gl.drawingBufferWidth,
            h = gl.drawingBufferHeight
          const raw = new Uint8Array(4 * w * h)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw)
          if (gl.getError() || gl.isContextLost()) throw Error('WebGL failed')
          for (let i = 3; i < raw.length; i += 16)
            if (raw[i] !== 255) throw Error('History depth leaked to display alpha: ' + raw[i])
          const link = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse)
          if (camera.projectionMatrix.elements[8] || camera.projectionMatrix.elements[9])
            throw Error('Jitter escaped')
          return { w, h, link, raw, t, weight: u.historyWeight.value, ms: performance.now() - start }
        }
        function yOf(buf, i) {
          return buf[4 * i] * 0.261 + buf[4 * i + 1] * 0.641 + buf[4 * i + 2] * 0.098
        }
        draw(2)
        draw(2)
        for (let i = 0; i < n; i++) {
          const tick = i + 1 - n
          p.yaw = initial + tick * pan
          const img = draw(8.26 + tick / 60)
          const { raw, w, h, link, ms, t, weight } = img
          const summary = { ms, t, weight, width: w, height: h, phase: u.motionPhase.value.toArray() }
          if (i >= 3 && U.motionHistory.value && !weight) throw Error('History inactive')
          if ((!U.motionHistory.value || i < 2) && weight) throw Error('Old frame accepted')
          if (previous && i > 2) {
            const m = previous.link.clone().multiply(link.clone().invert()).elements
            let changed = 0,
              sharp = 0,
              miss = 0,
              count = 0,
              square = 0
            for (let y = Math.floor(h * 0.614); y < h - 5; y += 2) {
              const v = ((y + 0.5) * 2) / h - 1
              for (let x = 5; x < w - 5; x += 2) {
                const u = ((x + 0.5) * 2) / w - 1
                const k = 0.5 / (m[3] * u + m[7] * v + m[15])
                const px = ((m[0] * u + m[4] * v + m[12]) * k + 0.5) * w - 0.5
                const py = ((m[1] * u + m[5] * v + m[13]) * k + 0.5) * h - 0.5
                if (px < 0 || px >= w - 1 || py < 0 || py >= h - 1) continue
                const a = px | 0,
                  b = py | 0,
                  dx = px - a,
                  dy = py - b,
                  offset = b * w + a,
                  pos = y * w + x
                const v0 = yOf(last, offset) * (1 - dx) + yOf(last, offset + 1) * dx
                const v1 = yOf(last, offset + w) * (1 - dx) + yOf(last, offset + w + 1) * dx
                const value = yOf(raw, pos)
                const e = Math.abs(value - (v0 * (1 - dy) + v1 * dy))
                changed += e
                square += e * e
                sharp += Math.hypot(yOf(raw, pos - 1) - value, yOf(raw, pos - w) - value)
                if (e > 36) miss++
                count++
              }
            }
            Object.assign(summary, {
              mae: changed / count,
              rmse: Math.sqrt(square / count),
              edges: sharp / count,
              miss: (100 * miss) / count,
            })
          }
          if (i === 0 || i === 2 || i === 9 || i >= n - 2)
            photos.push({ index: i, img: r.domElement.toDataURL('image/png').split(',')[1] })
          previous = img
          last = raw
          frames.push(summary)
        }
        if (referenceImage) {
          const image = new Image()
          image.src = 'data:image/png;base64,' + referenceImage
          await image.decode()
          const { w, h } = previous
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.drawImage(image, 0, 0, w, h)
          const ref = ctx.getImageData(0, 0, w, h).data
          let complete = 0,
            err = 0,
            top = 0,
            all = 0
          for (let y = 0; y < h; y++)
            for (let x = 0; x < w; x++) {
              const d = Math.abs(yOf(ref, y * w + x) - yOf(last, w * (h - 1 - y) + x))
              complete += d
              if (y < h * 0.39) {
                top += d
                err += d * d
                all++
              }
            }
          Object.assign(stats, {
            final: complete / (w * h),
            roof: top / all,
            roofRMS: Math.sqrt(err / all),
          })
        }
        const measured = frames.slice(4)
        for (const key of ['mae', 'rmse', 'miss', 'edges', 'ms'])
          stats[key] = measured.reduce((a, b) => a + b[key], 0) / measured.length
        p.yaw += Math.PI * 0.869
        if (draw(8.279).weight) throw Error('Camera jump carried an old frame')
        return { stats, photos, frames }
      },
      { option, n: +n, size, pan: +pan, referenceImage },
    )
    for (const { index, img } of data.photos)
      writeFileSync(out + '/' + option + '-' + index + '.png', Buffer.from(img, 'base64'))
    delete data.photos
    rows.push(data)
    writeFileSync(out + '/report.json', JSON.stringify(rows, null, 2))
    console.log(option, JSON.stringify(data.stats))
    assert.deepEqual(errors, [])
  }
  assert.deepEqual(server.requests, [server.root])
} finally {
  await browser.close()
}
