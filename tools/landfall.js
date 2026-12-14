// Exercise the map, high and low graphics, scene changes, storage and reload
// in one browser context. The server exposes only the standalone game.
import { glasswater } from './glasswater.js'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
const [folder = 'dist', out = 'qa/landfall', preset = 'day'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  records = [],
  warnings = []
try {
  const page = await browser.newPage({ viewport: { width: 864, height: 486 } })
  const file = await oneFile(page, folder + '/index.html')
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    console.error(String(e))
    errors.push(String(e))
  })
  page.on('console', (m) => {
    const text = m.text().slice(0, 1250)
    if (m.type() === 'error') {
      console.error(text)
      errors.push(text)
    }
    if (m.type() === 'warning' && !/GPU stall|willReadFrequently/.test(text)) warnings.push(text)
  })
  page.on('crash', () => errors.push('Page crashed'))
  await page.goto(file.root + '?still&site=22', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const renderer = await page.evaluate(() => {
    const gl = check.renderer.getContext()
    const dbg = gl.getExtension('WEBGL_debug_renderer_info')
    return dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
  })
  console.log('Renderer', renderer)
  for (let i = 0; i < 34; i++) {
    for (const scale of ['1', '.4']) {
      const started = Date.now()
      const state = await page.evaluate(
        ({ i, scale, preset }) => {
          const { renderer, places, p, frame, settings, camera } = check
          const el = (id) => document.getElementById(id)
          const choose = () => el('atlasBtn').click()
          const v = places[i]
          if (scale === '1') {
            choose()
            const b = el('destinations').children[i]
            b.click()
            if (!b.classList.contains('chosen')) throw Error('Wrong selection')
            el('travel').click()
            if (el('menu').open) throw Error('Map still open')
          }
          Object.assign(settings, {
            hour: preset === 'day' ? 14.25 : 21.47,
            weather: preset === 'day' ? 0 : i % 3 === 1 ? 3 : 1,
            scale,
          })
          frame(performance.now(), undefined, 23.45 + i)
          const gl = renderer.getContext()
          const game = renderer.domElement
          const tiny = document.createElement('canvas')
          tiny.width = 80
          tiny.height = 45
          const ctx = tiny.getContext('2d')
          ctx.drawImage(game, 0, 0, 80, 45)
          const bytes = ctx.getImageData(0, 0, 80, 45).data
          let lo = 255,
            hi = 0,
            sum = 0,
            sum2 = 0,
            count = 0
          for (let j = 0; j < bytes.length; j += 4) {
            const val = 0.2126 * bytes[j] + 0.7152 * bytes[j + 1] + 0.0722 * bytes[j + 2]
            lo = Math.min(lo, val)
            hi = Math.max(hi, val)
            sum += val
            sum2 += val * val
            count++
          }
          const mean = sum / count
          const spread = Math.sqrt(Math.max(0, sum2 / count - mean * mean))
          const data = game.toDataURL('image/jpeg', 0.936)
          if (scale === '.4') {
            choose()
            el('save').click()
            el('menu').close()
          }
          const finite = [p.x, p.y, p.z, p.yaw, p.pitch, ...camera.matrixWorld.elements].every(
            Number.isFinite,
          )
          return {
            data,
            id: i + 1,
            name: v.name,
            actual: el('place').textContent,
            mode: p.mode,
            x: p.x,
            y: p.y,
            z: p.z,
            w: game.width,
            h: game.height,
            scale,
            mean,
            lo,
            hi,
            spread,
            finite,
            gl: gl.getError(),
            lost: gl.isContextLost(),
            ...renderer.info.memory,
            calls: renderer.info.render.calls,
            tris: renderer.info.render.triangles,
          }
        },
        { i, scale, preset },
      )
      const { data, ...metrics } = state
      metrics.ms = Date.now() - started
      const id = String(metrics.id).padStart(2, '0') + (scale === '1' ? '-high' : '-low')
      const bytes = Buffer.from(data.split(',')[1], 'base64')
      fs.writeFileSync(out + '/' + id + '.jpg', bytes)
      records.push(metrics)
      fs.writeFileSync(out + '/readings.json', JSON.stringify(records, null, 1))
      console.log(
        id,
        metrics.name,
        metrics.mode,
        'mean',
        metrics.mean.toFixed(1),
        'sd',
        metrics.spread.toFixed(1),
        'ms',
        metrics.ms,
        'gl',
        metrics.gl,
      )
      if (
        !metrics.finite ||
        metrics.lost ||
        metrics.gl ||
        metrics.hi - metrics.lo < 3 ||
        metrics.spread < 0.3 ||
        bytes.length < 500
      )
        errors.push(metrics)
    }
  }
  const head = await page.evaluate(() => JSON.parse(localStorage.getItem('meridian.pos.1')))
  const { earlier, ...latest } = head
  const saves = [latest, ...earlier]
  assert.equal(saves.length, 24)
  await page.reload({ waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const readback = await page.evaluate(() => {
    const get = (id) => document.getElementById(id)
    const out = []
    for (let j = 0; j < 24; j++) {
      get('atlasBtn').click()
      const select = get('saveName')
      if (select.options.length !== 24) throw Error('Incomplete logbook')
      select.selectedIndex = j
      select.dispatchEvent(new Event('change'))
      get('recall').click()
      const q = check.p
      out.push({ x: q.x, z: q.z, deck: q.deck?.id, yaw: q.yaw, pitch: q.pitch, mode: q.mode })
    }
    return out
  })
  for (let i = 0; i < 24; i++) {
    const r = readback[i],
      s = saves[i]
    const dx = Math.abs(r.x - s.x)
    if (!s.pod && Math.hypot(Math.min(dx, Math.abs(dx - Math.PI * 30000)), r.z - s.z) > 0.5)
      errors.push({ r, s })
    if (s.deck && s.deck !== r.deck) errors.push({ r, s })
  }
  if (process.argv.includes('--bridge')) await glasswater(page, out)
  fs.writeFileSync(
    out + '/check.json',
    JSON.stringify(
      { renderer, readback, saves, errors, warnings: [...new Set(warnings)], requests: file.requests },
      null,
      2,
    ),
  )
  assert.deepEqual(file.requests, [file.root, file.root])
  console.log('Selected 34 places at 2 render scales. Loaded 24 saved positions after reload.')
  assert.deepEqual(errors, [])
  console.log('Passed', records.length, 'frames. Warnings', new Set(warnings).size)
} finally {
  await browser.close()
}
