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
import {monitor} from './sampler.js'
import {traceBindings} from './bindings.js'
import {recordCamera,entryRun} from './entryRun.js'
const walk=process.argv.includes('--walk')
const app = await launch({
  query: scene,
  width: +w,
  height: Math.round((w * 9) / 16),
  instrument: true,
  before: [process.argv.includes('--bindings') && traceBindings,walk && recordCamera,monitor].filter(Boolean),
})
try {
  const { page } = app
  const time = await app.ready()
  const trace = await page.evaluate(() => ({ boot: window.__qaBoot, bindings: window.__boundFrames, ...window.__renderTrace }))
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
  if(walk)await entryRun(page,base+'/'+test)
} finally {
  await app.finish()
}
