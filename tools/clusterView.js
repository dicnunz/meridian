import { bookOfNames, blocks, spans, landingSpots } from '../src/cays/directory.js'
import { bell } from '../src/bell/survey.js'
import { oneFile } from './isolated.js'
// Render A/B/A with the clock and camera fixed. The second control image
// identifies changes caused by other systems with their own frame state.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [root = 'dist', out = 'qa/clusterView', scale = '.46', turns = '3', count = '999'] =
  process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const toggle = process.env.MERIDIAN_AB || 'clusterView'
const selected = process.env.MERIDIAN_SITES?.split(',')
if (!/^[a-zA-Z]+$/.test(toggle)) throw Error('Choose one uniform switch')
const portSites = {}
if (selected?.some((name) => /^(sight|block|bridge|berth)\d+/.test(name))) {
  const groups = { sight: bookOfNames().marks, block: blocks, bridge: spans, berth: landingSpots }
  for (let [k, items] of Object.entries(groups))
    items.forEach((o, i) => (portSites[k + i] = [o.x, o.z, o.yaw ?? 0, o.pitch ?? 0.04]))
}
try {
  const page = await browser.newPage({ viewport: { width: 992, height: 574 } })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 2200))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  const ephemeral = await oneFile(page, root + '/index.html')
  const first = selected?.[0].split('-')[0]
  await page.goto(ephemeral.root + '?still&site=' + (portSites[first] ? '40' : first || '22'), {
    waitUntil: 'commit',
  })
  await page.waitForFunction(() => window.ready)
  const rows = []
  const sites = [
    0,
    1,
    5,
    28,
    32,
    27,
    31,
    14,
    2,
    19,
    24,
    21,
    23,
    25,
    26,
    11,
    29,
    3,
    7,
    30,
    9,
    10,
    4,
    8,
    12,
    15,
    17,
    18,
    20,
    16,
    6,
    22,
    '0-drive',
    '1-drive',
    '5-drive',
    '0-rail',
    '27-rail',
    '32-look',
    'barn',
    'pier',
    'gallery',
    'forest',
  ]
  for (const site of (selected || sites).slice(0, +count)) {
    const record = await page.evaluate(
      ({ site, scale, turns, toggle, bell, portSites }) => {
        const { p, frame, settings, visit, places, renderer, landAt, U } = check
        const point = {
          ...portSites,
          steps: [bell.x + 3.496, bell.z + 1.74, 0.075, -0.29],
          tickets: [bell.x - 16.116, bell.z + 4.231, -0.831, -0.32],
          bakery: [bell.x - 1.11, bell.z + 16.412, 0.932, -0.12],
          approach: [bell.x - 7.63, bell.z + 31.201, 0.588, -0.234],
          brass: [bell.x + 2.12, bell.z + 34.162, 1.62, -0.143],
          fountain: [bell.x + 2.272, bell.z + 6.143, 0.613, -0.071],
          morning: [bell.x - 30.567, bell.z - 82.22, -0.158, 0.031],
          arcade: [bell.x + 42.28, bell.z + 82.64, 3.32, -0.1],
          printer: [bell.x - 293.459, bell.z + 81.053, 3.281, -0.207],
          passage: [bell.x - 75.86, bell.z + 219.605, Math.PI / 2, 0.015],
          plaza: [bell.x - 61.14, bell.z + 49.775, 1.7, -0.157],
          dogwood: [-18579.6, 7997.29, -0.39, -0.395],
          seam: [-18596.85316, 8676.21319, 0.0868, 0.3166],
          court: [bell.x - 70.34, bell.z - 87.22, 2.841, -0.539, 11.53],
          barn: [40.49, -25251.84, 3.17, -0.041],
          pier: [36896.81, 49947.27, 2.956, 0.271],
          gallery: [-22053, 29668, 1.839, -0.134],
          forest: [-17438.8, -38956, 0.547, -0.061],
        }
        const [loc, mode] = String(site).split('-')
        if (point[loc]) landAt(...point[loc])
        else visit(places[+loc])
        if (mode && mode !== 'look') document.getElementById(mode).click()
        if (mode === 'drive') p.driveCam = 0
        if (mode === 'look') {
          p.z -= 3.41
          p.x += 13.25
        }
        const gl = renderer.getContext()
        const original = renderer.renderBufferDirect
        let submissions = 0
        renderer.renderBufferDirect = function (...args) {
          const was = renderer.info.render.triangles
          const v = original.apply(this, args)
          submissions += renderer.info.render.triangles - was
          return v
        }
        renderer.info.autoReset = false
        const yaw = p.yaw,
          initial = p.pitch
        const views = []
        const draw = (value, clock) => {
          U[toggle].value = value
          renderer.info.reset()
          submissions = 0
          const t = performance.now()
          frame(performance.now(), undefined, clock)
          const w = gl.drawingBufferWidth,
            h = gl.drawingBufferHeight
          const rgba = new Uint8Array(4 * w * h)
          gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
          if (gl.isContextLost() || gl.getError()) throw Error('WebGL error')
          return { rgba, t: performance.now() - t, tri: submissions }
        }
        Object.assign(settings, {
          scale: scale === 'varied' ? '.45' : scale,
          hour: 13.84,
          weather: 1,
          fov: 66,
        })
        draw(true, 22.84)
        for (let i = 0; i < turns; i++) {
          const clock = 22.84 + 4.73 * i
          if (scale === 'varied') settings.scale = ['.45', '.75', '1', '.55'][i % 4]
          p.yaw = yaw + i * ((Math.PI * 2.311) / turns)
          p.pitch = i === 0 ? initial : i === 1 ? 0.344 : -0.265
          if (i > 0)
            Object.assign(settings, {
              hour: i % 3 === 0 ? 20.17 : i % 2 ? 18.721 : 10.61,
              weather: i % 2 ? 0 : 3,
              fov: i % 2 ? 77 : 52,
            })
          if (i) draw(false, clock)
          const a = draw(false, clock),
            b = draw(true, clock),
            c = draw(false, clock)
          let controls = 0,
            pixels = 0,
            maxError = 0,
            total = 0
          for (let q = 0; q < a.rgba.length; q += 4) {
            let old = 0,
              error = 0
            for (let k = q; k < q + 3; k++) {
              old = Math.max(old, Math.abs(a.rgba[k] - c.rgba[k]))
              const diff = Math.min(Math.abs(a.rgba[k] - b.rgba[k]), Math.abs(b.rgba[k] - c.rgba[k]))
              error = Math.max(error, diff)
            }
            if (old > 0) controls++
            if (error > 0) pixels++
            maxError = Math.max(error, maxError)
            total += error
          }
          views.push({
            i,
            controls,
            pixels,
            maxError,
            total,
            original: a.tri,
            compact: b.tri,
            restored: c.tri,
            full: (a.t + c.t) * 0.5,
            clip: b.t,
          })
        }
        renderer.info.autoReset = true
        renderer.renderBufferDirect = original
        return { site, views }
      },
      { site, scale, turns: +turns, toggle, bell, portSites },
    )
    rows.push(record)
    fs.writeFileSync(out + '/report.json', JSON.stringify(rows))
    console.log(
      site,
      ...record.views.map(
        (q) => q.pixels + 'px / ' + q.controls + ' varying · ' + q.original + '→' + q.compact,
      ),
    )
    assert.deepEqual(errors, [])
  }
  const v = rows.flatMap((r) => r.views),
    sum = (k) => v.reduce((n, q) => q[k] + n, 0)
  const delta = v.filter((q) => q.total > 0)
  console.log(
    JSON.stringify({
      views: v.length,
      different: delta.length,
      pixels: sum('pixels'),
      max: Math.max(...v.map((q) => q.maxError)),
      original: sum('original'),
      compact: sum('compact'),
      fraction: sum('compact') / sum('original'),
    }),
  )
  assert.deepEqual(ephemeral.requests, [ephemeral.root])
  assert(delta.every((q) => q.total < 9 || q.total < q.controls))
} finally {
  await browser.close()
}
