// Live (unpaused) startup, using real requestAnimationFrame timestamps.
// Keep the viewport modest for CI software rendering.
import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/boot'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--enable-precise-memory-info']))
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    let msg = m.text()
    if (m.type() === 'error') errors.push(msg.slice(0, 500))
    if (msg.startsWith('boot ')) console.log(msg)
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.log(String(e))
  })
  await page.addInitScript((detail) => {
    const ms = () => Math.round(performance.now())
    let last = '',
      count = 0
    let stamp = 0,
      draws = 0,
      submits = 0
    let stats = (window.timings = { frames: [], stages: [], api: {}, tasks: [], gaps: [] })
    if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
      new PerformanceObserver((events) => {
        for (const { startTime, duration } of events.getEntries()) {
          if (stats.tasks.length < 1200) stats.tasks.push([Math.round(startTime), Math.round(duration)])
        }
      }).observe({ type: 'longtask' })
    }
    const gl = WebGL2RenderingContext.prototype
    const sources = new WeakMap(),
      programs = new WeakMap()
    let number = 0,
      current = null
    stats.blocks = []
    stats.programs = []
    if (detail) {
      const source = gl.shaderSource,
        attach = gl.attachShader,
        select = gl.useProgram
      gl.shaderSource = function (shader, code) {
        sources.set(shader, { size: code.length, snippet: code.slice(-320) })
        return source.call(this, shader, code)
      }
      gl.attachShader = function (program, shader) {
        if (!programs.has(program)) {
          const item = { n: ++number, at: ms(), shaders: [] }
          programs.set(program, item)
          stats.programs.push(item)
        }
        programs.get(program).shaders.push(sources.get(shader))
        return attach.call(this, program, shader)
      }
      gl.useProgram = function (p) {
        current = programs.get(p)?.n
        return select.call(this, p)
      }
    }
    for (const m of [
      'compileShader',
      'linkProgram',
      'getProgramInfoLog',
      'getShaderInfoLog',
      'getProgramParameter',
      'getShaderParameter',
      'getActiveUniform',
      'createTexture',
      'texImage2D',
      'texSubImage2D',
      'generateMipmap',
      'bufferData',
      'bufferSubData',
      'drawArrays',
      'drawElements',
    ]) {
      const fn = gl[m],
        meter = (stats.api[m] = { n: 0, sum: 0, peak: 0 })
      gl[m] = function (...args) {
        const t = performance.now()
        const result = Reflect.apply(fn, this, args)
        const cost = performance.now() - t
        if (detail && cost > 10 && stats.blocks.length < 5000)
          stats.blocks.push([Math.round(t), Math.round(cost), m, current, programs.get(args[0])?.n])
        meter.sum += cost
        meter.peak = Math.max(meter.peak, cost)
        meter.n++
        if (m === 'drawElements' || m === 'drawArrays') {
          draws++
          if (!submits) {
            console.log('boot first geometry', ms())
            submits = ms()
          }
        }
        return result
      }
    }
    const observer = new MutationObserver(() => {
      const m = document.getElementById('loadmsg')
      const label = window.ready ? 'first draw' : m?.innerText
      if (label && last !== label) {
        last = label
        stats.stages.push([label, ms()])
        console.log('boot ' + label, ms(), Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB')
        if (window.ready) {
          stats.first = structuredClone(stats.api)
          observer.disconnect()
        }
      }
    })
    observer.observe(document, { childList: true, attributes: true, subtree: true })
    let prev = 0
    function tick(t) {
      if (!count && t - prev > 80) stats.gaps.push([Math.round(t), Math.round(t - prev)])
      prev = t
      if (window.ready) {
        const c = document.getElementById('game')
        const step = { draws, t: ms(), dt: ms() - stamp, w: c.width, h: c.height }
        stamp = ms()
        stats.frames.push(step)
        if (count++ < 12) console.log('boot frame', count, step.w, step.dt, draws)
        if (count > 120) return
      }
      draws = 0
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, !!process.env.MERIDIAN_GL_WAITS)
  const isolation = await oneFile(page, root + '/index.html')
  const start = Date.now()
  await page.goto(isolation.root + (process.env.MERIDIAN_OPEN_AT || ''), { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('ready', Date.now() - start)
  await page.waitForFunction(() => timings.frames.length >= 8)
  console.log('eighth refresh', Date.now() - start)
  await page.screenshot({ path: out + '/initial.jpg', quality: 95 })
  await page.keyboard.down('w')
  const move = await page.evaluate(() => timings.frames.length)
  console.log('walk at', move)
  await page.waitForFunction((i) => timings.frames.length > i + 14 || timings.frames.length > 120, move)
  await page.keyboard.up('w')
  await page.screenshot({ path: out + '/walk.jpg', quality: 95 })
  const times = await page.evaluate(() => timings)
  fs.writeFileSync(out + '/timings.json', JSON.stringify(times, null, 1))
  const log = Object.entries(times.first).map(([k, { n, sum, peak }]) => [
    k,
    n,
    Math.round(sum),
    Math.round(peak),
  ])
  const startTasks = times.tasks.filter(([t]) => t < times.stages.at(-1)[1])
  const waits = startTasks.map(([, length]) => length).sort((a, b) => a - b)
  console.log(
    'Startup long tasks count/p95/peak ms',
    waits.length,
    waits[Math.floor(waits.length * 0.95)] || 0,
    waits.at(-1) || 0,
  )
  console.log('Longest startup rAF gap (ms)', Math.max(0, ...times.gaps.map(([, gap]) => gap)))
  console.log('WebGL API first frame (calls, total ms, max ms)', log)
  console.log(
    'navigation ms',
    times.frames.slice(move, move + 14).map((q) => q.dt),
  )
  console.log('errors', errors)
  assert.equal(
    await page.evaluate(() => {
      const gl = document.getElementById('game').getContext('webgl2')
      return gl.isContextLost() || gl.getError() !== 0
    }),
    false,
  )
  assert.deepEqual(isolation.requests, [isolation.root])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
