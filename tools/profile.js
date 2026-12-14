import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { writeFileSync, mkdirSync } from 'node:fs'
const [folder = 'qa/dev', name = 'profile', size = '448', frames = '5', sites = '0,1,4,8', aa = 'yes'] =
  process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
try {
  let results = {}
  mkdirSync('qa/' + name, { recursive: true })
  const page = await browser.newPage({ viewport: { width: +size * 2, height: Math.round(size * 1.25) } })
  let errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1500))
  })
  page.setDefaultTimeout(230000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: folder + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still' + (aa === 'no' ? '&noaa' : ''))
  await page.waitForFunction(() => window.ready)
  for (let site of sites.split(',')) {
    let stats = await page.evaluate(
      ({ site, frames }) => {
        let { visit, places, settings, renderer, scene, camera, frame } = check
        settings.scale = '.5'
        visit(places[site])
        frame(performance.now())
        const gl = renderer.getContext()
        let px = new Uint8Array(4)
        let pieces = scene.children.filter((obj) => obj.visible && obj.layers.isEnabled(0))
        let parts = new Map()
        for (let o of pieces) {
          let kind =
            o.userData.kind ||
            ['mesh', 'life', 'canopy', 'grass', 'clouds'][o.renderOrder] ||
            (o.renderOrder === -10 ? 'sky' : 'land')
          if (!parts.has(kind)) parts.set(kind, [])
          parts.get(kind).push(o)
        }
        function run(objects) {
          for (let o of pieces) o.visible = objects.includes(o)
          const times = []
          const start = performance.now()
          for (let i = 0; i <= frames; i++) {
            let t = performance.now()
            renderer.render(scene, camera)
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
            if (i) times.push(performance.now() - t)
          }
          times.sort((a, b) => a - b)
          return [
            renderer.info.render.triangles,
            +times[times.length >> 1].toFixed(1),
            +times[0].toFixed(1),
          ]
        }
        let data = { full: run(pieces) }
        for (let [tag, list] of parts) data[tag] = run(list)
        data.end = run(pieces)
        return { data, samples: gl.getParameter(gl.SAMPLES), err: gl.getError() }
      },
      { site, frames: +frames },
    )
    console.log(site, stats)
    results[site] = stats
    writeFileSync(
      'qa/' + name + '/result.json',
      JSON.stringify({ folder, aa, sites, size, frames, results }, null, 2),
    )
    assert(!stats.err && !errors.length, errors.join('\n'))
    await page.screenshot({ path: 'qa/' + name + '/' + site + '.jpg' })
  }
} finally {
  await browser.close()
}
