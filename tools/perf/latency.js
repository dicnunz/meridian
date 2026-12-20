// Live input and GPU queue measurements for the real standalone client.
// Add the hooks in Playwright only. No in-game code reports a frame rate
// for this test. A fence indicates completed rendering, not display scanout.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { oneFile } from '../isolated.js'
import { launchOptions } from '../chromium.js'

const [folder = 'dist', out = 'qa/pulse', query = 'site=34', samples = 'probe'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
const pending = samples === 'probe'
fs.mkdirSync(out, { recursive: true })
function observe(probe) {
  if (window !== top) return
  const raf = window.requestAnimationFrame.bind(window)
  const now = () => performance.now()
  const inputs = [],
    batches = [],
    ticks = [],
    delays = [],
    loss = [],
    steps = []
  let batch,
    gl,
    polling = false,
    outstanding = [],
    at = 0,
    section = ''
  const touch = (e) => {
    if (window.ready) inputs.push({ at: now(), event: e.timeStamp, kind: e.type, key: e.code })
  }
  addEventListener('keydown', touch, true)
  addEventListener('keyup', touch, true)
  addEventListener('webglcontextlost', () => loss.push(now()), true)
  function sample() {
    while (outstanding.length) {
      const { fence, b } = outstanding[0]
      if (!gl || gl.isContextLost()) return
      const result = gl.clientWaitSync(fence, 0, 0)
      if (result === gl.TIMEOUT_EXPIRED) break
      gl.deleteSync(fence)
      outstanding.shift()
      if (result === gl.WAIT_FAILED) loss.push(now())
      b.completed = now()
    }
    if (outstanding.length) setTimeout(sample, 6)
    else polling = false
  }
  function mark(r) {
    return (t) => {
      if (!window.ready) return r(t)
      const start = now()
      const record = (batch = { start, t, draws: 0, screen: 0, switches: 0, section })
      const result = r(t)
      batch = undefined
      if (record.draws) {
        record.end = now()
        record.width = gl.drawingBufferWidth
        record.height = gl.drawingBufferHeight
        record.backlog = outstanding.length
        batches.push(record)
        if (probe) {
          const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
          if (fence) {
            outstanding.push({ fence, b: record })
            if (!polling) {
              polling = true
              setTimeout(sample, 6)
            }
          } else loss.push(now())
        }
      }
      return result
    }
  }
  // Three submits from a rAF handler. The callbacks schedule the next
  // frame synchronously, so only change batch on entry to the wrapper.
  window.requestAnimationFrame = (fn) => raf(mark(fn))
  let screen = true
  const proto = WebGL2RenderingContext.prototype
  const hook = (name, fn) => {
    const action = proto[name]
    if (typeof action !== 'function') return
    proto[name] = function (...args) {
      if (gl === this || this.canvas?.id === 'game') {
        gl = this
        fn(args)
      }
      return Reflect.apply(action, this, args)
    }
  }
  hook('bindFramebuffer', ([target, value]) => {
    if (target !== gl.READ_FRAMEBUFFER) screen = !value
  })
  hook('linkProgram', () => {
    if (batch) batch.switches++
  })
  for (const id of [
    'drawArrays',
    'drawElements',
    'drawArraysInstanced',
    'drawElementsInstanced',
    'blitFramebuffer',
  ])
    hook(id, () => {
      if (!batch) return
      batch.draws++
      if (screen) batch.screen++
    })
  function tick(t) {
    if (window.ready) ticks.push({ t, at: now(), section })
    raf(tick)
  }
  raf(tick)
  function pulse() {
    const t = now()
    if (window.ready && at) delays.push({ at: t, ms: t - at, section })
    at = t
    setTimeout(pulse, 10)
  }
  setTimeout(pulse, 10)
  window.responseProbe = {
    stage(name) {
      section = name
      const t = now()
      steps.push({ section, t })
      return t
    },
    take() {
      return { inputs, batches, ticks, delays, loss, steps, pending: outstanding.length, probe, now: now() }
    },
  }
}

const round = (x) => (Number.isFinite(x) ? +x.toFixed(2) : null)
const series = (values) => {
  const a = values.filter(Number.isFinite).sort((x, y) => x - y)
  if (!a.length) return []
  return [0.5, 0.95, 1].map((f) => round(a[Math.max(0, Math.ceil(f * a.length) - 1)]))
}
const cadence = (items, key) => series(items.slice(1).map((b, i) => b[key] - items[i][key]))
function report(data) {
  const { batches, ticks, delays, inputs, steps } = data
  const summary = {}
  for (const { section } of steps) {
    if (!section) continue
    const filter = (x) => x.section === section
    const b = batches.filter(filter)
    const c = b.filter((x) => x.screen)
    const row = (summary[section] = {
      ticks: ticks.filter(filter).length,
      source: b.length,
      display: c.length,
      drawMs: cadence(b, 'start'),
      submitMs: series(b.map((x) => x.end - x.start)),
      completeMs: series(b.map((x) => x.completed - x.start)),
      screenMs: cadence(c, 'start'),
      rAFms: cadence(ticks.filter(filter), 'at'),
      taskMs: series(delays.filter(filter).map((x) => x.ms)),
      count: series(b.map((x) => x.draws)),
      queued: series(b.map((x) => x.backlog)),
      programs: b.reduce((n, x) => n + x.switches, 0),
    })
    console.log(section, JSON.stringify(row))
  }
  const responses = inputs.map(({ kind, key, at, event }) => {
    const b = batches.find((x) => x.start >= at && x.draws > 2)
    if (!b) return { kind, key }
    const c = batches.find((x) => x.start >= b.start && x.screen)
    return {
      kind,
      key,
      queue: round(at - event),
      next: round(b.start - at),
      completion: round(b.completed - at),
      shown: c && round(c.completed - at),
    }
  })
  console.table(responses)
  return { responses, summary }
}
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 400))
  })
  await page.addInitScript(observe, pending)
  page.setDefaultTimeout(480000)
  const file = await oneFile(page, folder + '/index.html')
  await page.goto(file.root + '?' + query, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready, null, { polling: 230 })
  const stage = (name) => page.evaluate((name) => responseProbe.stage(name), name)
  console.log('Ready', Math.round(await stage('idle')))
  // These are wall-clock intervals in a real, continuously running game.
  const act = async (name, keys, duration) => {
    await stage(name)
    for (const key of keys) await page.keyboard.down(key)
    await page.waitForTimeout(duration)
    for (const key of [...keys].reverse()) await page.keyboard.up(key)
  }
  await page.waitForTimeout(815)
  await act('walk', ['w'], 6610)
  await act('turn', ['ArrowRight'], 2555)
  await act('run', ['Shift', 'w'], 6128)
  await act('settle', [], 4653)
  await act('resume', ['ArrowLeft'], 3171)
  await act('finish', ['w'], 1402)
  if (process.env.MERIDIAN_REST) {
    await act('wait', [], +process.env.MERIDIAN_REST)
    await act('again', ['ArrowRight'], 3300)
  }
  await stage('')
  const data = await page.evaluate(() => responseProbe.take())
  data.errors = errors
  data.query = query
  data.report = report(data)
  fs.writeFileSync(out + '/trace.json', JSON.stringify(data))
  await page.screenshot({ path: out + '/end.jpg', quality: 93 })
  assert.deepEqual(file.requests, [file.root])
  assert.deepEqual(errors, [])
  assert.deepEqual(data.loss, [])
  assert.ok(data.inputs.length >= 12)
  assert.ok(data.batches.length >= 12)
} finally {
  await browser.close()
}
