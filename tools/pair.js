// Run the same poses in the original and candidate builds, alternating
// which goes first. Times include a synchronous GPU read, on purpose.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [
  old = 'qa/baseline',
  next = 'dist',
  dir = 'qa/pair',
  sites = '0,1,4',
  runs = '4',
  frames = '18',
  quality = '.8',
  size = '1120',
] = process.argv.slice(2)
const browser = await chromium.launch(
  launchOptions([
    '--enable-precise-memory-info',
    '--disable-backgrounding-occluded-windows',
    '--disable-background-timer-throttling',
  ]),
)
const pages = [],
  errors = [],
  results = { old, next, sites, runs, frames, quality, size, errors, records: [] }
mkdirSync(dir, { recursive: true })
try {
  for (const folder of [old, next]) {
    const page = await browser.newPage({ viewport: { width: +size, height: Math.round(+size * 0.625) } })
    page.setDefaultTimeout(400000)
    page.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text().slice(-1200))
        console.error(errors.at(-1))
      }
    })
    page.on('pageerror', (e) => {
      errors.push(e.stack)
      console.error(e)
    })
    const local = await oneFile(page, folder + '/index.html')
    const start = Date.now()
    await page.goto(local.root + '?still', { waitUntil: 'commit' })
    await page.waitForFunction(
      () => window.ready || document.getElementById('loadmsg')?.textContent.includes('Could not load'),
    )
    assert(await page.evaluate(() => !!window.ready), errors.join('\n'))
    console.log('ready', folder, (Date.now() - start) / 1000)
    pages.push(page)
  }
  for (const site of sites.split(',').map(Number)) {
    for (let run = 0; run < +runs; run++) {
      for (const version of run % 2 ? [1, 0] : [0, 1]) {
        const page = pages[version]
        await page.bringToFront()
        const data = await page.evaluate(
          ({ site, quality, frames }) => {
            const { visit, places, renderer, frame, settings, p, mode, keys } = check
            const gl = renderer.getContext(),
              px = new Uint8Array(4)
            const read = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
            const step = (clock) => frame(1000 * clock, undefined, clock)
            settings.scale = quality
            settings.hour = 15.5
            settings.weather = 0
            visit(places[site])
            if (p.mode !== 'walk') mode('walk')
            let x = p.x,
              y = p.y,
              z = p.z,
              yaw = p.yaw
            const begin = performance.now()
            for (let n = 0; n < 3; n++) {
              step(17 + n * 0.05)
              read()
            }
            const warm = performance.now() - begin
            const samples = []
            for (let n = 0; n < frames; n++) {
              const u = n / (frames - 1)
              p.x = x + 0.53 * u
              p.z = z - 1.88 * u
              p.y = y
              p.yaw = yaw + u * 0.495
              const t = performance.now()
              step(17.15 + n * 0.05)
              const submit = performance.now() - t
              read()
              const done = performance.now() - t
              samples.push({
                done,
                submit,
                tris: renderer.info.render.triangles,
                calls: renderer.info.render.calls,
                cache: check.cascadeStats?.updates,
              })
            }
            const sum = samples.reduce((n, q) => n + q.done, 0)
            const sorted = samples.map((s) => s.done).sort((a, b) => a - b)
            return {
              at: [x, y, z, yaw],
              warm,
              samples,
              median: sorted[Math.floor(frames * 0.5)],
              avg: sum / frames,
              max: sorted.at(-1),
              error: gl.getError(),
              lost: gl.isContextLost(),
              heap: Math.round(performance.memory.usedJSHeapSize / 1048576),
            }
          },
          { site, quality, frames: +frames },
        )
        assert(!errors.length, errors.join('\n'))
        assert(!data.lost && !data.error)
        results.records.push({ version, site, run, ...data })
        console.log(
          site,
          version,
          run,
          Math.round(data.avg),
          Math.round(data.median),
          Math.round(data.max),
          data.heap,
        )
        writeFileSync(dir + '/results.json', JSON.stringify(results, null, 2))
      }
    }
  }
} finally {
  await browser.close()
}
