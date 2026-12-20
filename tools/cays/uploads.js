// Run against a profile build (simulation and the real instance selector,
// without GPU draws). Model deferred WebGL attribute uploads and verify
// that the active prefix is correct even after many skipped submissions.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'
import { bookOfNames, landingSpots, spans } from '../../src/cays/directory.js'

const [build = 'qa/cpuBuild', out = 'qa/upload'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 968, height: 528 } })
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-1024))
  })
  const served = await oneFile(page, build + '/index.html')
  await page.goto(served.root + '?still&calc&site=40', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const route = [...bookOfNames().marks, ...landingSpots, ...spans.filter((_, i) => i % 5 === 2)]
  const report = await page.evaluate(
    async (visits) => {
      if (!window.bootCosts) throw Error('Use MERIDIAN_PROFILE')
      const { scene, p, settings, U, landAt, frame } = check
      const streams = new Map()
      let checked = 0,
        updates = 0,
        saved = 0,
        floats = 0,
        reusedBytes = 0,
        shrinks = 0,
        growths = 0,
        rewrites = 0
      function look(skip) {
        const seen = new Set()
        for (const o of scene.children) {
          if (!o.visible || !o.layers.mask || !o.userData.kind?.startsWith('cays-')) continue
          const g = o.geometry,
            n = g.instanceCount
          if (!n) throw Error(o.userData.kind + ' empty draw')
          for (const key of ['berth', 'axis', 'clay', 'trim']) {
            const a = g.attributes[key]
            if (seen.has(a)) continue
            seen.add(a)
            let s = streams.get(a)
            if (!s) {
              s = { bytes: new Float32Array(a.array.length), version: -1, count: 0 }
              streams.set(a, s)
            }
            if (skip && ((a.id ?? g.id) + checked) % 4 === 2) continue
            if (s.version !== a.version) {
              const ranges = a.updateRanges
              if (!ranges.length || s.version < 0) s.bytes.set(a.array)
              else
                for (const { start, count } of ranges)
                  s.bytes.set(a.array.subarray(start, start + count), start)
              a.clearUpdateRanges()
              s.version = a.version
              updates++
            } else {
              saved++
              reusedBytes += n * 16
            }
            if (s.count > n) shrinks++
            if (s.count && s.count < n) growths++
            s.count = n
            for (let j = 0; j < 4 * n; j++) {
              if (!Number.isFinite(a.array[j]) || s.bytes[j] !== a.array[j])
                throw Error(
                  'Stale ' +
                    key +
                    ' ' +
                    j +
                    ' of ' +
                    o.userData.kind +
                    ' at ' +
                    p.x +
                    ' / ' +
                    p.z +
                    ' ' +
                    s.bytes[j] +
                    ' vs ' +
                    a.array[j],
                )
              floats++
            }
            checked++
          }
          const active = U.casting.value
          U.casting.value = false
          o.onBeforeRender()
          const subset = g.instanceCount
          o.onAfterRender()
          U.casting.value = true
          o.onBeforeRender()
          if (g.instanceCount !== n || subset > n || (!subset && o.layers.mask & 1))
            throw Error('Invalid prefix ' + o.userData.kind)
          o.onAfterRender()
          U.casting.value = active
          if (subset < n) rewrites++
        }
      }
      let count = 0
      for (let i = 0; i < visits.length; i++) {
        const v = visits[i]
        landAt(v.x, v.z, v.yaw ?? 0, v.pitch ?? 0)
        for (let j = 0; j < 26; j++) {
          settings.scale = j < 12 ? '.46' : j < 17 ? '.84' : '1'
          settings.hour = j < 18 ? 15.55 : 21.7
          settings.weather = (i + j) % 5
          p.yaw += j === 10 || j === 19 ? 1.574 : 0.012
          p.x += 0.04
          frame(performance.now(), undefined, 16 + i + j / 40)
          look(j % 3 === 1)
          count++
        }
        await new Promise(requestAnimationFrame)
      }
      return {
        visits: visits.length,
        frames: count,
        checked,
        updates,
        saved,
        reusedBytes,
        floats,
        shrinks,
        growths,
        rewrites,
        attributes: streams.size,
      }
    },
    route.map(({ x, z, yaw, pitch }) => ({ x, z, yaw, pitch })),
  )
  console.log(report)
  mkdirSync(out, { recursive: true })
  writeFileSync(out + '/check.json', JSON.stringify({ report, errors }))
  assert.deepEqual(errors, [])
  assert.ok(
    report.saved > report.updates && report.shrinks > 100 && report.growths > 100 && report.rewrites > 500,
  )
} finally {
  await browser.close()
}
