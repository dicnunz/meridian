// Run synthetic display intervals through the real renderer. Sample the
// selected source and backbuffer sizes, shader mode and history validity.
// This does not measure hardware throughput.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import { oneFile } from '../isolated.js'
import { launchOptions } from '../chromium.js'

const [root = 'dist', out = 'qa/budget'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
try {
  mkdirSync(out, { recursive: true })
  const width = 384,
    height = 216
  const page = await browser.newPage({ viewport: { width, height } })
  const errors = []
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-1800))
      console.error(errors.at(-1))
    }
  })
  const server = await oneFile(page, root + '/index.html')
  await page.goto(server.root + '?still&site=6', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  const rows = await page.evaluate(() => {
    const { p, frame, U, lens, settings, renderer: r, camera } = check
    const gl = r.getContext(),
      sample = new Uint8Array(4),
      records = []
    const u = lens.uniforms
    let t = 1e6
    function apply(label, interval, count, pan = true, scale = 'auto') {
      settings.scale = scale
      for (let i = 0; i < count; i++) {
        t += interval
        if (pan) p.yaw += 0.001
        frame(t, undefined, 9 + t / 1000)
        gl.readPixels(5, 5, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, sample)
        if (gl.getError() || gl.isContextLost()) throw Error('WebGL failed')
        records.push({
          label,
          i,
          interval,
          pan,
          scale,
          source: U.motionSize.value.toArray(),
          pixels: U.pixels.value.toArray(),
          display: [gl.drawingBufferWidth, gl.drawingBufferHeight],
          fast: U.fast.value,
          weight: u.historyWeight.value,
          alpha: sample[3],
          jitter: camera.projectionMatrix.elements.slice(8, 10),
        })
      }
    }
    apply('warm', 16.667, 14)
    apply('trial', 33, 45)
    apply('improve', 16.66, 18)
    apply('manual', 16.66, 4, true, '0.7')
    apply('smooth', 16.66, 4, true, '0.55')
    apply('native', 16.66, 4, true, '1')
    apply('pressure', 53, 24)
    apply('recover', 110, 9, false)
    apply('resume', 16, 6)
    return records
  })
  writeFileSync(out + '/data.json', JSON.stringify(rows))
  const pairs = (f) => [Math.round(width * f), Math.round(height * f)]
  const key = (r) => [r.label, r.source[0], r.display[0], Number(r.fast)].join('/')
  const groups = Object.groupBy(rows, key)
  console.log(Object.fromEntries(Object.entries(groups).map(([k, g]) => [k, g.length])))
  const last = (name) => rows.findLast((r) => r.label === name)
  for (let r of rows) {
    assert.equal(r.alpha, 255)
    assert.deepEqual(r.jitter, [0, 0])
    assert.deepEqual(r.source, r.pixels)
    assert.deepEqual(
      r.display,
      r.fast
        ? pairs(r.source[0] === pairs(0.4)[0] ? 0.8 : r.source[0] === pairs(0.44)[0] ? 0.88 : 1)
        : r.source,
    )
    if (!r.fast && r.source[0] === width) assert.equal(r.weight, 0)
  }
  const expected = {
    warm: 1,
    trial: 0.7,
    improve: 0.7,
    manual: 0.7,
    smooth: 0.55,
    native: 1,
    pressure: 0.4,
    recover: 1,
    resume: 0.4,
  }
  for (let [name, scale] of Object.entries(expected)) {
    const r = last(name)
    assert.deepEqual(r.source, pairs(scale), name)
    assert.equal(!!r.fast, scale < 0.6 || name === 'trial' || name === 'improve', name)
  }
  assert(rows.some((r) => r.label === 'trial' && r.source[0] === pairs(0.7)[0] && !r.fast))
  assert(last('improve').weight > 0)
  assert(last('manual').weight > 0)
  for (let i = 1; i < rows.length; i++) {
    const next = rows[i],
      before = rows[i - 1]
    if (next.fast !== before.fast || next.source[0] !== before.source[0])
      assert.equal(next.weight, 0, 'tier change ' + i)
  }
  // Drive the optional timing display with a known cadence. It measures
  // motion source size, not how many pixels the reconstruction covers.
  for (const [w, h] of [
    [384, 372],
    [832, 540],
    [390, 775],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    const meter = await page.evaluate(() => {
      const stats = document.querySelector('#stats'),
        display = document.querySelector('#fps')
      stats.checked = true
      stats.dispatchEvent(new Event('change'))
      const { frame, settings, p } = check
      settings.scale = '.55'
      let t = 2e6
      for (let i = 0; i < 17; i++) {
        p.yaw += 0.0007
        frame((t += 1000 / 60), undefined, 40 + i / 60)
      }
      return [
        display.hidden,
        display.querySelector('b').textContent,
        display.querySelector('small').textContent,
        display.querySelector('span').textContent,
        display.scrollWidth - display.clientWidth,
      ]
    })
    assert.deepEqual(meter, [
      false,
      '60 fps',
      'P95 17 ms',
      Math.round(w * 0.55) + ' × ' + Math.round(h * 0.55),
      0,
    ])
    await page.screenshot({ path: out + '/meter' + w + '.jpg', quality: 94 })
    await page.evaluate(() => document.querySelector('#stats').click())
    assert(!(await page.isVisible('#fps')))
  }
  assert.deepEqual(errors, [])
  assert.equal(server.requests.length, 1)
  console.log(
    rows.length +
      ' WebGL frames with programmed display cadence. Source, output, tier, angle, history, alpha passed.',
  )
} finally {
  await browser.close()
}
