// Repeatable moving-view benchmark. Take a one-pixel synchronous read
// so software and hardware rasterizers both report completed frames.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [
  root = 'dist',
  out = 'qa/motoring',
  width = '1024',
  height = '600',
  scale = '.425',
  count = '27',
  query = '',
] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const scenes = [
  ['Mailbox', 0, 0, 15.5, 0],
  ['Barn', { x: 40.5, z: -25251, pitch: 0.04, yaw: 3.019 }, 0, 15.5, 1],
  ['Crossing', 2, 'drive', 16.2, 1],
  ['At night', 2, 'drive', 21.3, 3],
  ['Alder', 31, 0, 13, 0],
  ['Zenith', 27, 0, 9.63, 0],
  ['Market', 28, 0, 9.6, 0],
  ['Shuttle', 32, 0, 17, 0],
  ['South', { x: 36894.486, z: 49952.42, yaw: 2.614, pitch: 0.181 }, 0, 12, 1],
  ['Windmills', { x: 111, z: -25678, yaw: 1.517, pitch: 0.583, alt: 325 }, 0, 15.5, 0],
  ['Central', { x: 7907, z: 5541, yaw: 0.619, pitch: -0.538, alt: 5121 }, 0, 11, 0],
  ['After rain', 3, 0, 8.2, 3],
]
try {
  const page = await browser.newPage({ viewport: { width: +width, height: +height } })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1488))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=22' + query)
  await page.waitForFunction(() => window.ready)
  const rows = []
  console.log('Viewport', width, height, 'resolution', scale, 'frames per leg', count)
  for (const scene of scenes) {
    const stats = await page.evaluate(
      ({ scene, scale, count }) => {
        const [name, destination, mode, hour, weather] = scene
        const {
          landAt,
          places,
          visit,
          settings,
          p,
          frame,
          keys,
          move,
          renderer,
          ground,
          scene: space,
          U,
        } = check
        if (typeof destination === 'number') visit(places[destination])
        else {
          const { x, z, yaw, pitch, alt = 0 } = destination
          landAt(x, z, yaw, pitch, alt)
          if (alt) Object.assign(p, { mode: 'fly', y: Math.max(alt, ground(x, z) + 1.75), yaw, pitch })
        }
        if (mode) document.getElementById(mode).click()
        Object.assign(settings, { hour, weather, fov: 65, scale })
        document.getElementById('hud').hidden = true
        const gl = renderer.getContext()
        const sample = new Uint8Array(4)
        const measurements = []
        const yaw = p.yaw
        p.now = 15.198
        keys.add('KeyW')
        for (let k = -4; k < count; k++) {
          if (k >= 0) {
            move(1 / 60)
            p.yaw = yaw + Math.sin(((k + 1) / count) * Math.PI * 1.174) * 0.206
          }
          const t = performance.now()
          frame(t, undefined, 15.198 + (4 + k) / 60)
          const submit = performance.now()
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
          const end = performance.now()
          if (gl.getError() || gl.isContextLost()) throw Error('Lost frame ' + name + ' ' + k)
          measurements.push([
            end - t,
            submit - t,
            end - submit,
            renderer.info.render.triangles,
            renderer.info.render.calls,
            space.children.filter((s) => s.visible && s.layers.isEnabled(1)).length,
            U.fast.value,
          ])
        }
        keys.clear()
        const by = (index, q) =>
          measurements
            .slice(4)
            .map((x) => x[index])
            .sort((a, b) => a - b)[Math.floor(count * q)]
        return {
          name,
          width: renderer.domElement.width,
          mode: p.mode,
          median: by(0, 0.5),
          p90: by(0, 0.9),
          submit: by(1, 0.5),
          triangles: by(3, 0.5),
          calls: by(4, 0.5),
          warmup: measurements[0][0],
          measurements,
        }
      },
      { scene, scale, count: +count },
    )
    rows.push(stats)
    await page.screenshot({ path: out + '/' + String(rows.length).padStart(2, '0') + '.jpg', quality: 93 })
    fs.writeFileSync(out + '/timings.json', JSON.stringify(rows))
    console.log(
      stats.name,
      stats.width,
      Math.round(stats.median),
      Math.round(stats.p90),
      Math.round(stats.submit),
      stats.triangles,
      stats.calls,
    )
    assert.deepEqual(errors, [])
  }
  console.log('Tested', rows.length, 'locations for', rows.length * count, 'frames')
} finally {
  await browser.close()
}
