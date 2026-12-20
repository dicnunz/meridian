// A local, interactive proof press. Nothing is written into the
// public build. It only accepts a QA camera file name on standard input.
// Quit with an empty line. Re-test the final work in a clean build.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { strict as assert } from 'node:assert'
import { build } from 'esbuild'

const [root = 'qa/press', width = '1060'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
const input = createInterface({ input: process.stdin, terminal: false })
const w = Number(width),
  h = Math.round((9 * w) / 16)
const page = await browser.newPage({ viewport: { width: w, height: h } })
page.setDefaultTimeout(480000)
let errors = []
page.on('pageerror', (e) => {
  errors.push(String(e))
  console.error(e)
})
page.on('console', (m) => {
  if (m.type() === 'error') {
    errors.push(m.text())
    console.error(m.text().slice(-1450))
  }
})
async function revise() {
  const code = (
    await build({
      stdin: {
        resolveDir: process.cwd(),
        contents: `
   import {islands} from './src/cays/display.js'
   import {streets} from './src/cays/lots.js'
   window.proof={islands,streets}
  `,
      },
      bundle: true,
      write: false,
      target: 'es2020',
      plugins: [
        {
          name: 'reuse',
          setup(b) {
            b.onResolve({ filter: /^(?:three|\.\.\/(?:render|land|streaming)\.js)$/ }, (args) => ({
              path:
                args.path === 'three'
                  ? 'testThree'
                  : args.path.includes('/land')
                    ? 'testLand'
                    : args.path.includes('/render')
                      ? 'testMaterials'
                      : 'testQueue',
              namespace: 'proof',
            }))
            b.onLoad({ filter: /.*/, namespace: 'proof' }, (args) => ({
              contents: 'module.exports=window.check.' + args.path,
            }))
          },
        },
      ],
    })
  ).outputFiles[0].text
  await page.evaluate(() => {
    const { scene, U } = check
    const used = new Set()
    for (const ob of [...scene.children]) {
      if (!ob.userData.kind?.startsWith('cays-')) continue
      for (const m of [ob.userData.complete, ob.userData.reduced, ob.userData.complete?.caster])
        if (m) used.add(m)
      ob.geometry.dispose()
      scene.remove(ob)
    }
    for (const m of used) m.dispose()
    for (const k of ['lanterns', 'caysType', 'windowStock', 'enamelStock']) U[k]?.value?.dispose?.()
  })
  await page.addScriptTag({ content: code })
  await page.evaluate(() => {
    window.cayPress = window.proof.islands()
    window.pulled = 0
    window.sheetUpdate = (p, t) => {
      window.pulled++
      window.cayPress(p, t)
    }
  })
}
async function batch(name, same) {
  const opts = JSON.parse(readFileSync('qa/' + name + '.json', 'utf8'))
  const { views, ...app } = opts,
    log = { proof: true, errors: [], captures: [] }
  const folder = 'qa/' + name
  mkdirSync(folder, { recursive: true })
  if (!same) await revise()
  const size = opts.width || w
  await page.setViewportSize({ width: size, height: opts.h || Math.round((9 * size) / 16) })
  for (const v of views) {
    const t = Date.now()
    const data = await page.evaluate(
      ({ v, app }) => {
        const { renderer, p, U, settings, scene, visit, places, landAt, mode, frame } = check
        document.getElementById('hud').hidden = true
        if (v.site != null) visit(places[v.site])
        if (v.at) landAt(...v.at)
        if (v.mode && v.mode !== p.mode) mode(v.mode)
        Object.assign(p, v.p || {})
        Object.assign(
          settings,
          {
            hour: v.hour ?? app.hour ?? 15.54,
            fov: v.fov || app.fov || 64,
            weather: v.weather ?? app.weather ?? 0,
            scale: v.tier || '1',
          },
          app.settings || {},
          v.settings || {},
        )
        for (const [key, val] of Object.entries(v.uniforms || {})) U[key].value = val
        const start = performance.now()
        const t = v.clock ?? app.clock ?? 16.317
        const steps = v.steps || app.steps || 1
        for (let j = 1; j <= steps; j++) frame(performance.now(), v.tour, t - (steps - j) * 0.052)
        if (!window.pulled) throw Error('Local review model did not run')
        const submit = performance.now() - start
        const gl = renderer.getContext()
        const image = renderer.domElement.toDataURL('image/jpeg', 0.968).split(',')[1]
        const calls = {},
          triangles = {}
        for (const ob of scene.children) {
          if (!ob.visible || !ob.layers.isEnabled(0)) continue
          const n = ob.userData.kind || 'order' + ob.renderOrder
          const g = ob.geometry,
            v = g.index?.count || g.attributes.position.count
          const count = Math.round((Math.min(v, g.drawRange.count) / 3) * (g.instanceCount || 1))
          calls[n] = (calls[n] || 0) + 1
          triangles[n] = (triangles[n] || 0) + count
        }
        const status = {
          at: [p.x, p.y, p.z, p.yaw, p.pitch],
          name: v.name,
          submit,
          error: gl.getError(),
          lost: gl.isContextLost(),
          calls,
          triangles,
          geometry: renderer.info.memory.geometries,
          programs: renderer.info.programs.length,
        }
        return { image, status }
      },
      { v, app },
    )
    assert(!errors.length, errors.join('\n'))
    assert(!data.status.error && !data.status.lost)
    writeFileSync(folder + '/' + v.name + '.jpg', Buffer.from(data.image, 'base64'))
    const stats = data.status
    stats.time = Date.now() - t
    log.captures.push(stats)
    writeFileSync(folder + '/proof.json', JSON.stringify(log, null, 2))
    console.log(name, v.name, Math.round(stats.submit), stats.time, stats.geometry, stats.programs)
  }
}
try {
  const server = await oneFile(page, root + '/index.html')
  await page.goto(server.root + '?still&site=1', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  assert(await page.evaluate(() => !!check.testMaterials))
  console.log('PRESS READY')
  for await (const key of input) {
    if (!key.trim()) break
    const name = key.trim().replace(/^=/, '')
    if (!/^[a-zA-Z0-9_-]+$/.test(name)) continue
    try {
      errors = []
      await batch(name, key.trim().startsWith('='))
      console.log('DONE', name)
    } catch (e) {
      console.log('FAILED', name, e)
    }
  }
} finally {
  input.close()
  await browser.close()
}
