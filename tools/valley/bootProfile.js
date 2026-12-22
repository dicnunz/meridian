// Measure the *packed* boot path in an isolated browser. Keep the main
// thread, shader translation and submission costs separate. No timer
// instrumentation is included in the game build.
import { launch } from './browser.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const [test = 'start', scene = '', w = '896'] = process.argv.slice(2)
const base = 'qa/works/tmp/profiling'
const dump = process.argv.includes('--dump')
assert(/^[A-Za-z0-9_-]+$/.test(test))
mkdirSync(base + '/' + test, { recursive: true })
function monitor() {
  const proto = WebGL2RenderingContext.prototype
  const tags = new WeakMap(),
    programs = [],
    shaders = [],
    slow = [],
    gaps = [],
    rates = {},
    put = []
  const log = (window.__renderTrace = { programs, shaders, slow, gaps, rates, put })
  window.__shaderText = []
  let active = -1,
    prev = 0
  const tick = () => performance.now()
  const f = (x) => Math.round(x * 10) / 10
  for (let name of [
    'createShader',
    'createProgram',
    'attachShader',
    'shaderSource',
    'compileShader',
    'linkProgram',
    'validateProgram',
    'getProgramParameter',
    'getProgramInfoLog',
    'getShaderInfoLog',
    'getProgramParameter',
    'getUniformLocation',
    'getAttribLocation',
    'getActiveUniform',
    'getActiveAttrib',
    'useProgram',
    'texImage2D',
    'texSubImage2D',
    'texStorage2D',
    'compressedTexImage2D',
    'bufferData',
    'bufferSubData',
    'drawArrays',
    'drawElements',
    'drawElementsInstanced',
    'drawArraysInstanced',
    'generateMipmap',
    'readPixels',
    'fenceSync',
    'clientWaitSync',
    'checkFramebufferStatus',
    'finish',
    'flush',
    'getExtension',
    'getError',
    'getParameter',
  ]) {
    if (rates[name]) continue
    const original = proto[name]
    if (!original) continue
    const a = (rates[name] = [0, 0, 0, 0])
    proto[name] = function (...args) {
      const t = tick()
      if (t - prev > 31) gaps.push([f(prev), f(t), name, active])
      const result = original.apply(this, args)
      const finish = tick(),
        dt = finish - t
      prev = finish
      a[0]++
      a[1] += dt
      if (dt > a[2]) a[2] = dt
      if (dt > 12) slow.push([f(t), f(dt), name, active, tags.get(args[0])?.id ?? -1])
      switch (name) {
        case 'createShader': {
          const record = { id: shaders.length, fragment: args[0] === this.FRAGMENT_SHADER }
          tags.set(result, record)
          shaders.push(record)
          break
        }
        case 'shaderSource': {
          const record = tags.get(args[0])
          record.bytes = args[1].length
          record.tag = args[1]
            .split(/void\s+main\s*\(/)
            .at(-1)
            .slice(0, 202)
            .trim()
            .replace(/\s+/g, ' ')
          window.__shaderText[record.id] = args[1]
          break
        }
        case 'createProgram': {
          const record = { id: programs.length, at: f(t), draws: 0 }
          tags.set(result, record)
          programs.push(record)
          break
        }
        case 'attachShader': {
          const sh = tags.get(args[1])
          tags.get(args[0])[sh.fragment ? 'f' : 'v'] = sh.id
          break
        }
        case 'linkProgram':
          tags.get(args[0]).link = f(t)
          break
        case 'getProgramParameter': {
          const record = tags.get(args[0])
          if (record && result) {
            if (args[1] === this.LINK_STATUS) record.checked ??= f(finish)
            if (args[1] === 37297) record.complete ??= f(finish)
          }
          break
        }
        case 'useProgram':
          active = tags.get(args[0])?.id ?? -1
          break
        case 'bufferData':
        case 'bufferSubData': {
          const v = args[name === 'bufferData' ? 1 : 2]
          a[3] += typeof v === 'number' ? v : v?.byteLength || 0
          break
        }
        default:
          if (name.startsWith('draw') && active >= 0) {
            const p = programs[active]
            p.first ??= f(t)
            p.last = f(finish)
            p.draws++
          }
      }
      return result
    }
  }
}
const app = await launch({
  query: scene,
  width: +w,
  height: Math.round((w * 9) / 16),
  instrument: true,
  before: monitor,
})
try {
  const { page } = app
  const time = await app.ready()
  const trace = await page.evaluate(() => ({ boot: window.__qaBoot, ...window.__renderTrace }))
  const report = { test, scene, time, hash: app.hash, errors: app.errors, ...trace }
  writeFileSync(base + '/' + test + '.json', JSON.stringify(report, null, 1))
  const { boot, shaders, programs, rates, gaps, slow } = trace
  const summary = {
    elapsed: time,
    events: boot.events.length,
    first: boot.events.slice(0, 14),
    last: boot.events.slice(-3),
    programs: programs.length,
    shaders: shaders.length,
    bytes: shaders.reduce((n, k) => n + k.bytes, 0),
    unique: programs.filter((k) => k.draws).length,
    megabytes: Math.round(Math.max(...boot.memory.map((k) => k[1]))),
    cpuGL: Object.entries(rates)
      .sort((a, b) => b[1][1] - a[1][1])
      .slice(0, 9)
      .map(([key, a]) => [key, ...a.map(Math.round)]),
    longest: slow.sort((a, b) => b[1] - a[1]).slice(0, 11),
    waiting: gaps.sort((a, b) => b[1] - b[0] - a[1] + a[0]).slice(0, 11),
  }
  console.log(summary)
  if (dump) {
    const text = await page.evaluate(() => window.__shaderText)
    for (let i = 0; i < text.length; i++) writeFileSync(base + '/' + test + '/' + i + '.glsl', text[i])
  }
  assert(trace.programs.length > 0)
} finally {
  await app.finish()
}
