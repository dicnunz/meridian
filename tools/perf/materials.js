// Track actual submissions (after instance and cluster culling). Freeze time
// and compare a complete frame with draws for one family withheld. The
// differences include occlusion and overdraw. They are not GPU timer queries.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { strict as assert } from 'node:assert'
import { mkdirSync, writeFileSync } from 'node:fs'

const [root = 'dist', out = 'qa/materials', selectors = '34@.4,34@1', count = '4', omit = ''] =
  process.argv.slice(2)
const browser = await chromium.launch(launchOptions(['--enable-precise-memory-info']))
try {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 720))
    if (m.text().startsWith('profile ')) console.log(m.text())
  })
  const local = await oneFile(page, root + '/index.html')
  const first = selectors.split('@')[0]
  await page.goto(local.root + '?still&site=' + first, { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  for (const selector of selectors.split(',')) {
    const [site, scale, turn = 0] = selector.split('@').map(Number)
    const data = await page.evaluate(
      async ({ site, scale, turn, count, omit }) => {
        const { scene, renderer, frame, settings, p, places, visit } = check
        const r = renderer,
          gl = r.getContext(),
          probe = new Uint8Array(4)
        const root = r.renderBufferDirect
        const original = r.info.autoReset
        const out = {
          site,
          scale,
          turn,
          gl: gl.getParameter(gl.VERSION),
          parallel: !!gl.getExtension('KHR_parallel_shader_compile'),
          clip: !!gl.getExtension('EXT_clip_control'),
          measures: {},
          calls: [],
        }
        const meshes = scene.children.length
        let submissions = 0,
          faces = 0
        let capture = false,
          hide = null
        const how = (ob) => ob.userData.kind || ob.name || 'order' + ob.renderOrder
        r.renderBufferDirect = function (c, s, g, m, o, group) {
          if (hide && hide.test(how(o))) return
          const geom = r.info.render
          const at = geom.triangles,
            draws = geom.calls
          const result = root.call(this, c, s, g, m, o, group)
          submissions += geom.calls - draws
          faces += geom.triangles - at
          if (capture && geom.calls > draws) {
            const target = r.getRenderTarget()
            out.calls.push({
              mesh: o.id,
              material: m.id,
              geometry: g.id,
              kind: how(o),
              order: o.renderOrder,
              origin: o.position.toArray().map((n) => Math.round(n * 10) / 10),
              tris: Math.round(geom.triangles - at),
              instances: g.isInstancedBufferGeometry ? g.instanceCount : 1,
              vertices: g.attributes.position?.count,
              index: g.index?.count,
              verticesGLSL: m.vertexShader?.length,
              fragmentGLSL: m.fragmentShader?.length,
              cast: !!check.U.casting.value,
              reflection: !!check.U.mirroring.value,
              alpha: m.transparent,
              target: target ? target.width + 'x' + target.height : 'screen',
              depthWrite: m.depthWrite,
              depthTest: m.depthTest,
            })
          }
          return result
        }
        function snap() {
          // The postprocessing chain has several calls to render() and can
          // temporarily change autoReset. Count deltas at each draw.
          submissions = faces = 0
          r.info.reset()
          const start = performance.now()
          frame(start, undefined, 8.26)
          const ms = performance.now() - start
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probe)
          const wall = performance.now() - start
          return { ms, wall, draws: submissions, tris: faces }
        }
        try {
          visit(places[site])
          p.yaw += turn
          settings.scale = String(scale)
          r.info.autoReset = false
          out.warm = snap()
          out.pose = [p.x, p.y, p.z, p.yaw, p.pitch]
          capture = true
          out.sample = snap()
          if (out.sample.tris !== out.calls.reduce((sum, { tris }) => sum + tris, 0))
            throw Error('Incomplete draw sample')
          capture = false
          for (const x of ['', ...(omit ? omit.split(',') : [])]) {
            // A leading ! disables a renderer switch for this sample only.
            const toggle = x.startsWith('!') ? check.U[x.slice(1)] : null
            if (x.startsWith('!') && typeof toggle?.value !== 'boolean')
              throw Error('Unknown renderer switch ' + x)
            const saved = toggle?.value
            if (toggle) toggle.value = false
            hide = x && !toggle ? new RegExp(x) : null
            const samples = []
            snap()
            for (let i = 0; i < count; i++) samples.push(snap())
            function med(key) {
              const ordered = samples.map((v) => v[key]).sort((a, b) => a - b)
              return +((ordered[(ordered.length - 1) >> 1] + ordered[ordered.length >> 1]) * 0.5).toFixed(2)
            }
            const name = x || 'total'
            out.measures[name] = {
              wall: med('wall'),
              submit: med('ms'),
              tris: med('tris'),
              draws: med('draws'),
              samples,
            }
            console.log(
              'profile ' +
                site +
                ' x' +
                scale +
                ' ' +
                name +
                ' ' +
                med('wall') +
                'ms ' +
                Math.round(med('tris')) +
                ' tris',
            )
            if (toggle) {
              out.measures[name].jpeg = renderer.domElement.toDataURL('image/jpeg', 0.961).split(',')[1]
              toggle.value = saved
            }
            await new Promise(requestAnimationFrame)
          }
          out.error = gl.getError()
          out.lost = gl.isContextLost()
          out.meshes = [meshes, scene.children.length]
          out.heap = Math.round(performance.memory.usedJSHeapSize / 1048576)
          out.w = gl.drawingBufferWidth
          out.h = gl.drawingBufferHeight
          out.programs = r.info.programs.length
          hide = null
          snap()
          return out
        } finally {
          r.info.autoReset = original
          r.renderBufferDirect = root
        }
      },
      { site, scale, turn, count: +count, omit },
    )
    const key = out + '/' + selector.replace(/[^0-9.-]+/g, '_')
    for (const [name, m] of Object.entries(data.measures)) {
      if (!m.jpeg) continue
      writeFileSync(key + '_' + name.slice(1) + '.jpg', Buffer.from(m.jpeg, 'base64'))
      delete m.jpeg
    }
    writeFileSync(key + '.json', JSON.stringify(data, null, 2))
    const parts = {}
    for (const item of data.calls) parts[item.kind] = (parts[item.kind] || 0) + item.tris
    console.table(
      Object.fromEntries(
        Object.entries(parts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 12),
      ),
    )
    await page.screenshot({ path: key + '.jpg', quality: 94 })
    assert(!data.lost && data.error === 0)
    assert.deepEqual(errors, [])
    assert.deepEqual(local.requests, [local.root])
  }
} finally {
  await browser.close()
}
