// Four-times sampling of the *motion* geometry, with the same sun and
// camera. A new render of a higher terrain tier is not a reference for
// judging a filter. Freeze both the simulation and the sky.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { bell } from '../../src/bell/survey.js'

const [root = 'dist', out = 'qa/reference', limit = '8'] = process.argv.slice(2)
const views = [
  ['palm', 34, 15.5, 1],
  ['front', [bell.x - 30.567, bell.z - 82.22, -0.158, 0.031], 11.71, 1],
  ['brass', [bell.x + 42.28, bell.z + 82.64, 3.32, -0.1], 17.37, 1],
  ['garden', [-18579.216, 7996.037, -0.931, -0.094], 14.27, 1],
  ['sunset', 34, 18.816, 0],
  ['mist', 0, 15.5, 0],
  ['ride', 1, 18.52, 1],
  ['canopy', 4, 12.18, 2],
]
const browser = await chromium.launch(launchOptions())
try {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 840))
  })
  const local = await oneFile(page, root + '/index.html')
  await page.goto(local.root + '?still&site=34&rawmotion', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  for (const [name, at, hour, weather] of views.slice(0, +limit)) {
    const start = Date.now()
    await page.evaluate(
      ({ name, at, hour, weather }) => {
        const { p, visit, places, landAt, settings } = check
        if (Array.isArray(at)) landAt(...at)
        else visit(places[at])
        if (name === 'ride') {
          document.getElementById('drive').click()
          p.driveCam = 0
        }
        Object.assign(settings, { scale: '.4', hour, weather, fov: 65 })
      },
      { name, at, hour, weather },
    )
    for (const factor of [1, 4]) {
      await page.setViewportSize({ width: factor * 960, height: factor * 540 })
      const snap = await page.evaluate(() => {
        const { frame, renderer, p } = check
        const gl = renderer.getContext()
        for (let j = 0; j < 2; j++) frame(performance.now(), undefined, 8.26)
        if (gl.getError() || gl.isContextLost()) throw Error('WebGL failed')
        return {
          w: gl.drawingBufferWidth,
          h: gl.drawingBufferHeight,
          x: p.x,
          z: p.z,
          image: renderer.domElement.toDataURL('image/png').split(',')[1],
        }
      })
      assert.equal(snap.w, factor * 384)
      assert.equal(snap.h, factor * 216)
      writeFileSync(out + '/' + name + '-' + factor + '.png', Buffer.from(snap.image, 'base64'))
      assert.deepEqual(errors, [])
    }
    console.log(name, Date.now() - start)
  }
  assert.deepEqual(local.requests, [local.root])
} finally {
  await browser.close()
}
