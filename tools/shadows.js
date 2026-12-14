import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [folder = 'dist', out = 'qa/light', w = 864] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: +w, height: Math.round(w * 0.61) } })
  page.setDefaultTimeout(240000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 950))
  })
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: folder + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const sample = []
  for (let site of [0, 1, 4, 8, 11, 12, 10, 7, 2]) {
    let profile = await page.evaluate((site) => {
      const { p, visit, places, settings, frame, renderer, U } = check
      const samples = []
      Object.assign(settings, { scale: '1', hour: 15.32, weather: site === 1 ? 3 : 0 })
      visit(places[site])
      p.footView = true
      p.pitch = -0.158
      const gl = renderer.getContext()
      const buffer = new Uint8Array(4)
      let clock = performance.now()
      let maxUnits = 0
      renderer.info.autoReset = false
      for (const on of [true, false, false, true, true, false, true, false]) {
        renderer.info.reset()
        U.closeShadows.value = on
        let t = performance.now()
        frame((clock += 40), undefined, 9)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buffer)
        const duration = performance.now() - t
        const { triangles, calls } = renderer.info.render
        samples.push({ on, duration, triangles, calls })
        if (gl.getError() || gl.isContextLost()) throw Error('GPU error')
      }
      for (const { program } of renderer.info.programs) {
        let total = 0
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
          const u = gl.getActiveUniform(program, i)
          if (u.type === gl.SAMPLER_2D) total += u.size
        }
        maxUnits = Math.max(maxUnits, total)
      }
      return { site, samples, maxUnits, maxTextures: renderer.capabilities.maxTextures }
    }, site)
    assert(!errors.length, errors.join('\n'))
    let summary = [site, profile.maxUnits]
    for (let on of [false, true]) {
      let data = profile.samples
        .slice(2)
        .filter((d) => d.on === on)
        .sort((a, b) => a.duration - b.duration)[1]
      summary.push([Math.round(data.duration), data.triangles, data.calls])
    }
    console.log(JSON.stringify(summary))
    sample.push(profile)
    fs.writeFileSync(out + '/timing.json', JSON.stringify(sample))
  }
} finally {
  await browser.close()
}
