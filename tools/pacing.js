// Reproducible JS workloads. Skip renderer submissions after starting the
// real game to measure landscape generation and simulation in isolation.
// Timings here explicitly exclude rendering. Pair with bench.js and live.js.
import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [
  build = 'dist',
  out = 'qa/pacing',
  seconds = '10',
  select = 'walk,town,woods,drive,ridge,air,rail',
  tier = '.78',
] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--enable-precise-memory-info']))
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 700 } })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1200))
      console.error(errors.at(-1))
    }
  })
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: build + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&calc')
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() => {
    const r = check.renderer
    r.render = () => {}
    r.setRenderTarget = () => {}
  })
  let data = { name: 'cpu-only', seconds: +seconds, tier, runs: {} }
  for (const code of select.split(',')) {
    const res = await page.evaluate(
      async ({ seconds, code, tier }) => {
        const { settings, places, visit, p, mode, frame, keys, scene } = check
        const [site, kind, sprint] = {
          walk: [0, 'walk', true],
          town: [1, 'walk', true],
          woods: [4, 'walk', true],
          drive: [1, 'drive', true],
          ridge: [0, 'drive', true],
          air: [0, 'fly', true],
          rail: [1, 'rail', false],
          concourse: [34, 'walk', true],
          street: [35, 'drive', true],
        }[code]
        const start = performance.now()
        settings.scale = tier
        settings.weather = 0
        settings.hour = 16
        visit(places[site])
        if (p.mode !== kind) mode(kind)
        if (kind === 'fly') {
          p.pitch = 0.014
          p.flySpeed = 148
        }
        if (kind === 'drive') {
          p.driveCam = 3
        }
        const t0 = performance.now()
        frame(t0)
        const warm = performance.now() - start
        const at = [p.x, p.y, p.z, p.yaw]
        let last = at,
          length = 0,
          samples = [],
          outliers = [],
          big = 0
        if (sprint) keys.add('ShiftLeft')
        if (kind !== 'rail') keys.add('KeyW')
        if (window.frameCosts) window.frameCosts = Object.create(null)
        for (let i = 0; i < 60 * seconds; i++) {
          // Allow worker transfers and garbage collection between samples.
          if (i % 8 === 0) await new Promise(requestAnimationFrame)
          window.frameNumber = i
          const t = performance.now()
          frame(t0 + ((i + 1) * 1000) / 60)
          const dt = performance.now() - t
          samples.push(dt)
          if (dt > 8)
            outliers.push([i, +dt.toFixed(1), Math.round(p.x), Math.round(p.z), scene.children.length])
          const delta = Math.hypot(p.x - last[0], p.y - last[1], p.z - last[2])
          length += delta
          big = Math.max(big, delta)
          last = [p.x, p.y, p.z]
        }
        keys.clear()
        const pendingAtStop = check.workshopStats?.pending
        let settleFrames = 0
        while (check.workshopStats?.pending > 0 && settleFrames < 180) {
          await new Promise(requestAnimationFrame)
          frame(t0 + seconds * 1000 + ++settleFrames * 0.001)
        }
        const sorted = [...samples].sort((a, b) => a - b)
        const pc = (q) => +sorted[Math.floor(q * (sorted.length - 1))].toFixed(2)
        return {
          site,
          kind,
          at,
          end: last,
          travel: Math.round(length),
          maxStep: +big.toFixed(2),
          warm: +warm.toFixed(2),
          average: +(samples.reduce((a, b) => a + b) / samples.length).toFixed(3),
          median: pc(0.5),
          p95: pc(0.95),
          p99: pc(0.99),
          max: pc(1),
          over8: outliers.length,
          over16: samples.filter((n) => n > 16.667).length,
          over33: samples.filter((n) => n > 33.333).length,
          heap: Math.round(performance.memory.usedJSHeapSize / 1048576),
          workshop: check.workshopStats,
          pendingAtStop,
          settleFrames,
          costs: window.frameCosts,
          outliers,
          samples: samples.map((x) => +x.toFixed(2)),
        }
      },
      { seconds: +seconds, code, tier },
    )
    const { outliers, samples, costs, ...summary } = res
    console.log(code, summary)
    assert(!res.workshop?.failure && !res.workshop?.pending, JSON.stringify(res.workshop))
    assert(!errors.length, errors.join('\n'))
    assert(res.travel >= 0 && res.end.every(Number.isFinite))
    data.runs[code] = res
    fs.writeFileSync(out + '/pacing.json', JSON.stringify(data, null, 1))
  }
} finally {
  await browser.close()
}
