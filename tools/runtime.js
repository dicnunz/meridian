// Measure recurring costs in the actual single-page build. With PASSES,
// each pass is forced to finish before the next, so those numbers are for
// comparisons and are never estimates of frame rate on the user's hardware.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const [
  root = 'dist',
  out = 'qa/runtime',
  sample = '5',
  tier = '.8',
  pick = 'arrival,aurora,forest,aerial,kitchen,rail',
  test = 'opaqueFirst',
  size = '960',
  list = 'tools/views.json',
] = process.argv.slice(2)
const opts = JSON.parse(readFileSync(list))
const detail = !!process.env.PASSES
const views = opts.views.filter((v) => pick.split(',').includes(v.name))
assert(views.length)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--enable-precise-memory-info']))
const errors = [],
  output = { size, tier, test, detail, errors, runs: [] }
try {
  const w = +size,
    h = Math.round((w * 9) / 16)
  const page = await browser.newPage({ viewport: { width: w, height: h } })
  page.setDefaultTimeout(420000)
  const local = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => {
    errors.push(e.stack)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-1400))
      console.log(errors.at(-1))
    }
  })
  const start = Date.now()
  await page.goto(
    local.root + '?still&site=' + (opts.firstSite ?? views[0].site ?? 0) + (opts.query || ''),
    { waitUntil: 'commit' },
  )
  await page.waitForFunction(
    () => window.ready || document.getElementById('loadmsg')?.textContent.includes('Could not load'),
  )
  assert(await page.evaluate(() => !!window.ready), errors.join('\n'))
  output.load = Date.now() - start
  console.log('ready', output.load)
  for (const v of views) {
    const result = await page.evaluate(
      ({ v, opts, detail, count, tier, test }) => {
        const { U, renderer, frame, visit, places, landAt, p, settings, mode, scene } = check
        const gl = renderer.getContext(),
          px = new Uint8Array(4)
        const real = renderer.render
        if (v.site !== undefined) visit(places[v.site])
        if (v.at) landAt(...v.at)
        if (v.mode && p.mode !== v.mode) mode(v.mode)
        Object.assign(p, v.p || {})
        if (v.alt !== undefined) p.y = check.ground(p.x, p.z) + v.alt
        Object.assign(
          settings,
          {
            hour: v.hour ?? opts.hour ?? 15.5,
            weather: v.weather ?? opts.weather ?? 0,
            fov: v.fov || opts.fov || 64,
            scale: tier,
          },
          opts.settings || {},
          v.settings || {},
        )
        const fields = test.split('+')
        const flags = test === 'default' ? [1] : [0, 1]
        const settle = v.clock ?? opts.clock ?? 17
        let pass, jobs, main, frameStart, phase
        renderer.render = function (s, c) {
          const t0 = performance.now(),
            before = renderer.info.autoReset ? 0 : renderer.info.render.triangles
          real.call(renderer, s, c)
          const end = performance.now()
          const target = renderer.getRenderTarget()
          if (detail && target && target.texture.format === 1023)
            renderer.readRenderTargetPixels(target, 0, 0, 1, 1, px)
          if (!target) gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          const label =
            s === scene
              ? U.casting.value
                ? U.detailCast.value
                  ? 'fine'
                  : 'shade'
                : U.mirroring.value
                  ? 'mirror'
                  : U.fast.value
                    ? 'motion'
                    : 'scene'
              : 'fx' + phase++
          const row = (pass[label] ??= [0, 0, 0, 0])
          row[0] += end - t0
          row[1] += performance.now() - t0
          row[2] += renderer.info.render.triangles - before
          row[3] += 1
          if (label === 'scene' || label === 'motion') main = label
          jobs += renderer.info.render.triangles - before
        }
        const rows = flags.map((flag) => ({ flag, samples: [], preview: null }))
        const yaw = p.yaw
        for (const row of rows) {
          for (let k = -1; k < count; k++) {
            if (test !== 'default')
              for (const key of fields) {
                if (!U[key]) throw new Error(key + ' unavailable')
                U[key].value = !!row.flag
              }
            pass = {}
            jobs = 0
            phase = 0
            p.yaw = yaw + Math.max(0, k) * 0.012
            frameStart = performance.now()
            frame(frameStart, undefined, settle + Math.max(0, k) * 0.033)
            const end = performance.now()
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
            const done = performance.now()
            if (k === -1) row.preview = renderer.domElement.toDataURL('image/jpeg', 0.96).split(',')[1]
            else
              row.samples.push({
                pass,
                elapsed: done - frameStart,
                submit: end - frameStart,
                triangles: jobs,
                main,
              })
          }
        }
        renderer.render = real
        return {
          name: v.name,
          rows,
          cascade: check.cascadeStats,
          error: gl.getError(),
          lost: gl.isContextLost(),
          heap: Math.round(performance.memory.usedJSHeapSize / 1048576),
        }
      },
      { v, opts: { ...opts, views: null }, tier, count: +sample, test, detail },
    )
    assert(!errors.length, errors.join('\n'))
    assert(!result.error && !result.lost, String(result.error))
    for (const row of result.rows) {
      const { samples: n } = row
      writeFileSync(out + '/' + v.name + row.flag + '.jpg', Buffer.from(row.preview, 'base64'))
      delete row.preview
      const avg = (fn) => +(n.reduce((t, r) => t + (fn(r) || 0), 0) / n.length).toFixed(2)
      const times = {}
      for (const name of new Set(n.flatMap((r) => Object.keys(r.pass)))) {
        times[name] = [avg((r) => r.pass[name]?.[1]), avg((r) => r.pass[name]?.[2])]
      }
      row.time = avg((r) => r.elapsed)
      row.times = times
      console.log(v.name, row.flag, row.time, JSON.stringify(times))
    }
    output.runs.push(result)
    writeFileSync(out + '/timing.json', JSON.stringify(output, null, 2))
  }
} finally {
  await browser.close()
}
