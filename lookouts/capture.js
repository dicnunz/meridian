// Render six overlapping, rectilinear faces around a fixed eye. Keep the
// post-processing, weather, reflections and time identical on every face.
import fs from 'node:fs'
import path from 'node:path'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { chromium } from 'playwright'
import { launchOptions } from '../tools/chromium.js'
import { oneFile } from '../tools/isolated.js'
import { locations, margin, bearings } from './locations.js'
const [source = 'dist', folder = 'lookouts/plates', resolution = '1792', ...only] = process.argv.slice(2)
const width = Number(resolution)
assert(Number.isInteger(width) && width >= 128 && width <= 3072)
fs.mkdirSync(folder, { recursive: true })
const filename = path.join(source, 'index.html')
const hash = createHash('sha256').update(fs.readFileSync(filename)).digest('hex')
const browser = await chromium.launch(launchOptions())
try {
  const errors = []
  const page = await browser.newPage({ viewport: { width: 512, height: 320 } })
  page.setDefaultTimeout(480000)
  const local = await oneFile(page, filename)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 700))
  })
  await page.goto(local.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('Standalone game loaded', hash)
  for (const source of locations) {
    if (only.length && !only.includes(source.slug)) continue
    const prefix = path.join(folder, source.slug)
    if (fs.existsSync(prefix + '.json')) {
      const previous = JSON.parse(fs.readFileSync(prefix + '.json'))
      if (
        previous.html === hash &&
        previous.width === width &&
        previous.margin === margin &&
        previous.configuration === JSON.stringify(source) &&
        previous.images.length === 7
      ) {
        console.log('Already captured', source.slug)
        continue
      }
    }
    const start = Date.now()
    await page.setViewportSize({ width: 384, height: 256 })
    const state = await page.evaluate((loc) => {
      const { p, landAt, visit, places, settings } = check
      if (loc.seat) visit(loc.seat)
      else if (loc.at) {
        const [x, z, h] = loc.at
        landAt(x, z, loc.yaw, loc.pitch, h)
        if (loc.y !== undefined) p.y = loc.y
      } else visit(places[loc.pin - 1])
      p.zoom = 1
      p.roll = 0
      Object.assign(settings, {
        scale: '1',
        fov: 61,
        weather: loc.weather ?? 0,
        hour: loc.hour,
        lamp: false,
      })
      return { mode: p.mode, yaw: loc.yaw ?? p.yaw, pitch: loc.pitch ?? p.pitch }
    }, source)
    const info = { html: hash, width, margin, configuration: JSON.stringify(source), ...state, images: [] }
    const faces = [[state.yaw, state.pitch], ...bearings]
    for (let i = 0; i < faces.length; i++) {
      const preview = i === 0
      if (i === 1) await page.setViewportSize({ width, height: width })
      const data = await page.evaluate(
        ({ pose, time, fov, preview }) => {
          const { p, settings, renderer, camera, frame, U } = check
          p.yaw = pose[0]
          p.pitch = pose[1]
          // The walking camera normally leans forward to see the player's
          // feet. Use its fixed-eye zoom setting and compensate the lens so
          // that every face has the same centre and angular coverage.
          p.zoom = 1.5
          settings.fov = fov * p.zoom
          frame(performance.now(), undefined, time)
          const gl = renderer.getContext()
          const image = renderer.domElement.toDataURL('image/webp', preview ? 0.9 : 0.943)
          const px = document.createElement('canvas')
          px.width = 64
          px.height = 64
          const ctx = px.getContext('2d')
          ctx.drawImage(renderer.domElement, 0, 0, 64, 64)
          const rgba = ctx.getImageData(0, 0, 64, 64).data
          let sum = 0,
            energy = 0
          for (let k = 0; k < rgba.length; k += 4) {
            const lum = (rgba[k] + 2 * rgba[k + 1] + rgba[k + 2]) / 4
            sum += lum
            energy += lum * lum
          }
          const mean = sum / 4096
          return {
            image,
            yaw: p.yaw,
            pitch: p.pitch,
            roll: p.roll,
            mode: p.mode,
            time: U.clock.value,
            eye: U.eye.value.toArray(),
            forward: camera.getWorldDirection(camera.position.clone()).toArray(),
            width: gl.drawingBufferWidth,
            height: gl.drawingBufferHeight,
            fov: camera.fov,
            aspect: camera.aspect,
            mean,
            spread: Math.sqrt(Math.max(0, energy / 4096 - mean * mean)),
            gl: gl.getError(),
            lost: gl.isContextLost(),
          }
        },
        {
          pose: faces[i],
          time: source.time,
          fov: preview
            ? (2 * Math.atan(Math.tan((source.angle * Math.PI) / 360) / 1.5) * 180) / Math.PI
            : (2 * Math.atan(margin) * 180) / Math.PI,
          preview,
        },
      )
      const { image, ...m } = data
      assert.deepEqual(errors, [])
      assert(!m.gl && !m.lost && m.time === source.time && m.roll === 0)
      assert(image.startsWith('data:image/webp;base64,'))
      assert(m.spread > 0.25 && m.width === (preview ? 384 : width) && m.height === (preview ? 256 : width))
      if (!preview) {
        const [y, p] = faces[i]
        const d = [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)]
        assert(m.forward.every((n, k) => Math.abs(n - d[k]) < 1e-6))
        if (i > 1)
          assert(
            m.eye.every((x, k) => Math.abs(x - info.images[1].eye[k]) < 0.0001),
            JSON.stringify([source.slug, i, m.eye, info.images[1].eye]),
          )
        assert(Math.abs(Math.tan((m.fov * Math.PI) / 360) - margin) < 1e-6)
      }
      const record = Buffer.from(image.split(',')[1], 'base64')
      const label = preview ? 'thumb' : String(i - 1)
      fs.writeFileSync(prefix + '-' + label + '.webp', record)
      info.images.push({
        label,
        bytes: record.length,
        sha256: createHash('sha256').update(record).digest('hex'),
        ...m,
      })
      console.log(
        source.slug,
        label,
        m.width,
        m.mode,
        'mean',
        m.mean.toFixed(1),
        'sd',
        m.spread.toFixed(1),
        'bytes',
        record.length,
        Math.round((Date.now() - start) / 1000) + 's',
      )
    }
    fs.writeFileSync(prefix + '.json', JSON.stringify(info, null, 2) + '\n')
  }
  assert.deepEqual(local.requests, [local.root])
  assert.deepEqual(errors, [])
  console.log('All captures completed')
} finally {
  await browser.close()
}
