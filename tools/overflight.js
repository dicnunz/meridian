// One continuous in-engine camera journey from Haven to the opposite lake.
// The cross-section uses the same pose as the renderer. No editing between
// locations, screen-space interpolation or generated in-between frames.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'

const [root = 'dist', folder = 'qa/overflight', w = '1280', rate = '24'] = process.argv.slice(2)
const width = Number(w),
  height = (width * 9) / 16,
  fps = Number(rate)
const radius = 15000,
  home = 6.1,
  start = 143.050259299672,
  finish = 8.35
const duration = 36,
  count = fps * duration
assert(width % 16 === 0 && fps > 0 && Number.isInteger(count))
const smooth = (a, b, t) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return u * u * u * (10 + u * (-15 + u * 6))
}
const sample = (i) => {
  const t = i / fps
  const z = -25180
  const a = Math.PI * smooth(10, 26, t)
  const h = smooth(0.18, 14.6, t) ** 1.47
  const d = smooth(35.64, 21.4, t) ** 1.47
  const y = t <= 18 ? start + (13450 - start) * h : finish + (13450 - finish) * d
  const s = (lo, hi) => smooth(lo, hi, t)
  const yaw = -0.12 + 0.42 * s(0, 9) + 0.77 * s(9, 16) - 0.97 * s(17, 29) - 0.22 * s(29, 36)
  const pitch =
    0.108 -
    0.81 * s(0.55, 7.3) +
    0.75 * s(6.4, 13.4) -
    0.52 * s(13.3, 19) -
    0.28 * s(21, 28.6) +
    0.87 * s(28.25, 35.7)
  const roll = -0.19 * s(9.1, 15) + 0.25 * s(17, 26) - 0.06 * s(27, 34)
  const x = ((home + radius * a + Math.PI * radius) % (2 * Math.PI * radius)) - Math.PI * radius
  return { t, x, y, z, a, yaw, pitch, roll, fov: 64 + 5 * s(2, 10) - 6 * s(28, 35.9) }
}
const frames = Array.from({ length: count }, (_, i) => sample(i))
let distance = 0,
  maxStep = 0
for (const [i, s] of frames.entries()) {
  if (i > 0) {
    const p = frames[i - 1]
    const dx = (radius - s.y) * Math.sin(s.a) - (radius - p.y) * Math.sin(p.a)
    const dy = (radius - s.y) * Math.cos(s.a) - (radius - p.y) * Math.cos(p.a)
    const step = Math.hypot(dx, dy, s.z - p.z)
    distance += step
    maxStep = Math.max(maxStep, step)
  }
  s.distance = distance
}
const hash = createHash('sha256')
  .update(fs.readFileSync(root + '/index.html'))
  .digest('hex')
const record = { hash, width, height, duration, fps, radius, distance, maxStep, frames }
const name = folder + '/track.json'
fs.mkdirSync(folder + '/frames', { recursive: true })
if (fs.existsSync(name))
  assert.deepEqual(JSON.parse(fs.readFileSync(name)), JSON.parse(JSON.stringify(record)))
fs.writeFileSync(name, JSON.stringify(record))
console.log(
  'Recording',
  hash,
  count,
  'frames',
  width,
  height,
  'distance',
  distance,
  'peak m/s',
  maxStep * fps,
)
const browser = await chromium.launch(launchOptions(['--disable-background-timer-throttling']))
const errors = []
try {
  const page = await browser.newPage({ viewport: { width, height } })
  const server = await oneFile(page, root + '/index.html')
  page.setDefaultTimeout(480000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 450))
  })
  await page.goto(server.root + '?still', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() => {
    check.landAt(6.1, -25180, -0.12, 0.108, 1.72)
    Object.assign(check.settings, { hour: 15.2, weather: 0, scale: '1', cycle: 0 })
  })
  const capture = async (s, scale) => {
    const data = await page.evaluate(
      ({ s, scale }) => {
        const { p, settings, frame, renderer, U } = check
        Object.assign(p, {
          x: s.x,
          y: s.y,
          z: s.z,
          yaw: s.yaw,
          heading: s.yaw,
          pitch: s.pitch,
          roll: s.roll,
          zoom: 1,
        })
        settings.scale = scale
        settings.fov = s.fov
        frame(performance.now(), undefined, 37 + s.t)
        const gl = renderer.getContext()
        const snapshot = renderer.domElement.toDataURL('image/jpeg', 0.965)
        const origin = U.eye.value
        if (
          gl.isContextLost() ||
          gl.getError() ||
          Math.hypot(origin.x - s.x, origin.y - s.y, origin.z - s.z) > 0.1
        )
          throw Error('Camera failed at ' + s.t)
        return snapshot.split(',')[1]
      },
      { s, scale },
    )
    assert.deepEqual(errors, [])
    const image = Buffer.from(data, 'base64')
    assert(image.length > 3200 && image[0] === 255 && image[1] === 216)
    return image
  }
  console.log('Ready', new Date().toISOString())
  for (let sec = 0; sec <= duration; sec += 2) {
    const i = Math.min(count - 1, sec * fps)
    const path = folder + '/scale-' + String(sec).padStart(2, '0') + '.jpg'
    if (!fs.existsSync(path)) fs.writeFileSync(path, await capture(frames[i], '.62'))
  }
  const then = Date.now()
  for (const [i, s] of frames.entries()) {
    if (fs.existsSync(folder + '/pause')) break
    const path = folder + '/frames/' + String(i).padStart(4, '0') + '.jpg'
    if (!fs.existsSync(path)) {
      const picture = await capture(s, '1')
      fs.writeFileSync(path + '.tmp', picture)
      fs.renameSync(path + '.tmp', path)
    }
    if (i % 12 === 0 || i === count - 1) {
      const timing = {
        frame: i + 1,
        stamp: new Date().toISOString(),
        seconds: +((Date.now() - then) / 1000).toFixed(2),
      }
      fs.appendFileSync(folder + '/progress.ndjson', JSON.stringify(timing) + '\n')
      if (i % 48 === 0 || i === count - 1) console.log(timing)
    }
  }
  assert.deepEqual(errors, [])
  assert.deepEqual(server.requests, [server.root])
} finally {
  await browser.close()
}
