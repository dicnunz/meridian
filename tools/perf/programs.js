// Exercise the actual material library in a single browser process.
// Use a profiler build so scene construction doesn't need to draw every
// view. The GL link and reflection queries below use the real driver.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'

const [
  root = 'qa/cpuBuild',
  out = 'qa/linked',
  sites = '34,0,1,2,4,7,8,9,10,12,18,23,24,31,36,38,39,40',
  mode = '',
] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
try {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 980, height: 530 } })
  const errors = []
  page.setDefaultTimeout(420000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message.slice(0, 600))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1400))
    else if (m.text().startsWith('link ')) console.log(m.text())
  })
  const local = await oneFile(page, root + '/index.html')
  await page.goto(local.root + '?still&calc&site=34' + (mode === 'log' ? '&logdepth' : ''), {
    waitUntil: 'commit',
  })
  await page.waitForFunction(() => window.ready)
  const info = await page.evaluate(async (sites) => {
    if (!window.bootCosts) throw Error('Use a MERIDIAN_PROFILE instrumented build')
    const { renderer: r, camera, scene, frame, visit, places, settings } = check
    const gl = r.getContext()
    const limit = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)
    const programs = new Map(),
      seen = new Set()
    const results = []
    function collect() {
      const variants = ['complete', 'reduced', 'caster']
      const originals = scene.children.map((o) => o.material)
      for (const key of variants) {
        const shapes = []
        for (const o of scene.children) {
          const u = o.userData
          const m = key === 'caster' ? u.complete?.caster : u[key]
          if (!m?.isShaderMaterial || seen.has(m)) continue
          seen.add(m)
          o.material = m
          shapes.push(o)
        }
        if (!shapes.length) continue
        const group = {
          traverse(fn) {
            for (const o of shapes) fn(o)
          },
          traverseVisible(fn) {
            for (const o of shapes) if (o.visible) fn(o)
          },
        }
        r.compile(group, camera, scene)
        for (const o of shapes) {
          const m = o.material
          const program = r.properties.get(m).currentProgram
          if (!program) throw Error('No linked program for ' + m.id)
          if (!programs.has(program)) {
            const info = {
              index: program.id,
              kind: o.userData.kind || o.name || String(o.renderOrder),
              variant: key,
              defines: m.defines,
              v: m.vertexShader.length,
              f: m.fragmentShader.length,
            }
            programs.set(program, info)
          }
        }
      }
      scene.children.forEach((o, i) => (o.material = originals[i]))
    }
    for (let i of sites) {
      if (!places[i]) throw Error('Unknown site ' + i)
      visit(places[i])
      settings.scale = '1'
      frame(performance.now(), undefined, 2.34)
      collect()
      console.log('link ' + i + ' cumulative ' + programs.size)
    }
    const sampler = new Set([
      gl.SAMPLER_2D,
      gl.SAMPLER_3D,
      gl.SAMPLER_CUBE,
      gl.SAMPLER_2D_SHADOW,
      gl.SAMPLER_2D_ARRAY,
    ])
    for (const [p, o] of programs) {
      if (!p.program) continue
      if (!gl.getProgramParameter(p.program, gl.LINK_STATUS)) {
        throw Error(
          'Link failed ' +
            JSON.stringify(o) +
            ' ' +
            gl.getProgramInfoLog(p.program) +
            ' ' +
            gl.getShaderInfoLog(p.fragmentShader) +
            ' ' +
            gl.getShaderInfoLog(p.vertexShader),
        )
      }
      o.samplers = p
        .getUniforms()
        .seq.filter((u) => sampler.has(u.type))
        .map((u) => u.id)
      o.attributes = Object.keys(p.getAttributes()).length
      results.push(o)
    }
    return { limit, results, error: gl.getError(), lost: gl.isContextLost(), total: programs.size }
  }, sites.split(',').map(Number))
  writeFileSync(out + '/linked.json', JSON.stringify(info, null, 2))
  console.log({
    active: info.results.length,
    total: info.total,
    combinedSource: info.results.reduce((a, p) => a + p.v + p.f, 0),
    attributes: Math.max(...info.results.map((t) => t.attributes)),
    maxSamplers: Math.max(...info.results.map((t) => t.samplers.length)),
    limit: info.limit,
  })
  // Include shared vertex samplers in the count. Link on the minimum
  // WebGL 2 implementation even when our local renderer allows more.
  for (const o of info.results) {
    assert(
      o.samplers.length <= 16,
      o.kind + ' ' + o.variant + ' used ' + o.samplers.length + ' texture units',
    )
    assert(o.attributes <= 16, o.kind + ' used ' + o.attributes + ' attributes')
  }
  assert(info.results.length >= 100)
  assert(!info.error && !info.lost)
  assert.deepEqual(local.requests, [local.root])
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
