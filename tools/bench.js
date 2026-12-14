import { launchOptions } from './chromium.js'
// Local WebGL diagnostics. The runner uses Chromium's software rasterizer,
// so timings are only comparable within runs on the same machine.
import { chromium } from 'playwright'
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions(['--enable-precise-memory-info']))
const [folder = 'dist', name = 'perf', frames = '8', quality = '.4'] = process.argv.slice(2)
const out = 'qa/' + name
mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 950))
  })
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: folder + '/index.html', contentType: 'text/html' }),
  )
  let start = Date.now()
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  console.log('Load and first render', Date.now() - start, 'ms')
  let measurements = []
  for (let [tag, site, mode] of [
    ['ridge', 0, 'walk'],
    ['forest', 4, 'drive'],
    ['city', 1, 'walk'],
    ['wheat', 8, 'walk'],
    ['orbit', 7, 'fly'],
    ['lake', 2, 'walk'],
    ['rail', 1, 'rail'],
    ['waterfall', 12, 'walk'],
    ['exterior', 13, 'fly'],
  ]) {
    if (mode === 'rail' && !(await page.locator('#rail').count())) continue
    const summary = await page.evaluate(
      ({ site, mode, frames, quality }) => {
        const { p, visit, places, settings, frame, keys, renderer } = check
        let gl = renderer.getContext()
        settings.scale = quality
        visit(places[site])
        if (mode !== p.mode) check.mode(mode)
        if (mode !== 'rail') keys.add('KeyW')
        let first = performance.now(),
          cpu = 0,
          all = 0,
          tri = 0,
          draws = 0,
          warm = 0,
          max = 0
        let px = new Uint8Array(4)
        for (let i = 0; i <= frames; i++) {
          let a = performance.now()
          frame(first + i * 75)
          let b = performance.now()
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          let c = performance.now()
          if (!i) {
            warm = c - a
            continue
          }
          tri += renderer.info.render.triangles
          draws += renderer.info.render.calls
          cpu += b - a
          all += c - a
          max = Math.max(max, c - a)
        }
        keys.clear()
        let detail = {}
        for (const obj of check.scene?.children || []) {
          if (!obj.visible || !obj.layers.isEnabled(0)) continue
          let id = obj.userData.kind || 'order' + obj.renderOrder + '-' + obj.material.id
          detail[id] =
            (detail[id] || 0) + (obj.geometry.index?.count || obj.geometry.attributes.position.count) / 3
        }
        return {
          detail,
          w: gl.drawingBufferWidth,
          warm: Math.round(warm),
          submit: +(cpu / frames).toFixed(1),
          finish: +(all / frames).toFixed(1),
          max: Math.round(max),
          tris: Math.round(tri / frames),
          calls: Math.round(draws / frames),
          heap: Math.round(performance.memory.usedJSHeapSize / 1048576),
          error: gl.getError(),
          lost: gl.isContextLost(),
        }
      },
      { site, mode, frames: +frames, quality },
    )
    console.log(tag, summary)
    assert(!summary.lost && !summary.error && !errors.length, errors.join('\n'))
    measurements.push({ tag, ...summary })
    writeFileSync(
      out + '/benchmark.json',
      JSON.stringify({ folder, quality, frames, measurements }, null, 2),
    )
  }
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
