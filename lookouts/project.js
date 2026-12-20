// Encode each direction as a colour and read back the reprojected pixels.
// Errors at the top, bottom and twelve joined edges are measured along
// with the centres. This test does not require GPU access or WebGL.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { launchOptions } from '../tools/chromium.js'
import { margin, bearings, locations } from './locations.js'
import { assemble } from './assemble.js'
const [out = 'qa/polar'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--disable-gpu', '--disable-webgl']))
try {
  const page = await browser.newPage({ viewport: { width: 684, height: 410 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const testFaces = await page.evaluate(
    ({ margin, bearings }) => {
      const size = 256
      const c = document.createElement('canvas')
      c.width = c.height = size
      const ctx = c.getContext('2d')
      const pixels = ctx.createImageData(size, size)
      return bearings.map(([y, p]) => {
        for (let i = 0; i < size; i++)
          for (let j = 0; j < size; j++) {
            const u = (((i + 0.5) / size) * 2 - 1) * margin,
              v = (1 - ((j + 0.5) * 2) / size) * margin
            const r = 1 / Math.hypot(1, u, v)
            const forward = Math.cos(p) - v * Math.sin(p)
            const east = r * (forward * Math.sin(y) + u * Math.cos(y))
            const up = r * (Math.sin(p) + v * Math.cos(p))
            const north = r * (forward * Math.cos(y) - u * Math.sin(y))
            const base = 4 * (i + j * size)
            pixels.data[base] = 127.5 + east * 105
            pixels.data[base + 1] = 127.5 + up * 105
            pixels.data[base + 2] = 127.5 + north * 105
            pixels.data[base + 3] = 255
          }
        ctx.putImageData(pixels, 0, 0)
        return c.toDataURL('image/webp', 1).split(',')[1]
      })
    },
    { margin, bearings },
  )
  const poses = [
    [0, 0, 91],
    [0.785, 0.093, 114],
    [2.33, 0.61, 93],
    [0.12, 1.57, 105],
    [-2.27, -1.57, 97],
    [-0.781, -0.61, 109],
    [Math.PI, 0, 76],
    [3.016, -0.362, 43],
  ]
  const collection = locations.slice(0, poses.length).map((v, i) => ({
    ...v,
    yaw: poses[i][0],
    pitch: poses[i][1],
    angle: poses[i][2],
    height: 520,
    preview: testFaces[i % 6],
    faces: testFaces,
  }))
  const html = assemble(collection)
  await page.setContent(html)
  await page.waitForSelector('#box')
  await page.keyboard.press('h')
  const samples = []
  for (const [w, h] of [
    [684, 410],
    [390, 844],
    [1127, 633],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    for (const [i, pose] of poses.entries()) {
      await page.keyboard.press(String(i + 1))
      await page.waitForFunction((name) => document.title.startsWith(name), collection[i].name)
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      )
      await page.waitForFunction(() => document.querySelector('#box').dataset.sharp === 'yes')
      const png = await page.screenshot({ path: out + '/' + w + '-' + i + '.png' })
      const result = await page.evaluate(
        async ({ url, pose, w, h }) => {
          const shot = new Image()
          shot.src = 'data:image/png;base64,' + url
          await shot.decode()
          const c = document.createElement('canvas')
          c.width = w
          c.height = h
          const ctx = c.getContext('2d')
          ctx.drawImage(shot, 0, 0)
          const pixels = ctx.getImageData(0, 0, w, h).data
          const [y, p, a] = pose
          const f = Math.max(
            Math.max(w, h) * 0.232,
            (Math.min(Math.max(w, h), 1.68 * Math.min(w, h)) * 0.5) / Math.tan((Math.PI * a) / 360),
          )
          const sy = Math.sin(y),
            cy = Math.cos(y),
            sp = Math.sin(p),
            cp = Math.cos(p)
          let sum = 0,
            max = 0,
            bad = 0,
            peak = []
          for (let i = 0; i < w; i++)
            for (let j = 0; j < h; j++) {
              const u = (i + 0.5 - w / 2) / f,
                v = (h / 2 - j - 0.5) / f,
                l = 105 / Math.sqrt(1 + u * u + v * v)
              const east = ((cp - sp * v) * sy + u * cy) * l,
                up = (sp + v * cp) * l,
                north = ((cp - sp * v) * cy - u * sy) * l
              const b = 4 * (j * w + i)
              const d = Math.max(
                Math.abs(pixels[b] - 127.5 - east),
                Math.abs(pixels[b + 1] - 127.5 - up),
                Math.abs(pixels[b + 2] - 127.5 - north),
              )
              sum += d
              if (d > max) {
                max = d
                peak = [i, j, ...pixels.slice(b, b + 3)]
              }
              if (d > 13) bad++
            }
          return { w, h, pose, max, bad, peak, mean: sum / (w * h), pixels: w * h }
        },
        { url: png.toString('base64'), pose, w, h },
      )
      samples.push(result)
      console.log(
        w,
        i,
        result.mean.toFixed(2),
        result.max.toFixed(1),
        result.bad,
        'outside tolerance',
        result.peak,
      )
    }
  }
  fs.writeFileSync(out + '/results.json', JSON.stringify(samples, null, 2))
  console.log(
    'Pixels',
    samples.reduce((n, s) => n + s.pixels, 0),
    'over threshold',
    samples.reduce((n, s) => n + s.bad, 0),
  )
  assert.deepEqual(errors, [])
  assert(samples.every((v) => v.bad === 0 && v.mean < 4))
} finally {
  await browser.close()
}
