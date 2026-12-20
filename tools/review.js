import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
// Render comparison plates from the packaged game. The same camera file
// can be used in the first edition and later builds.
const [root = 'dist', out = 'qa/plates', path = 'tools/views.json', pick = '', width = '1280', tier = '1'] =
  process.argv.slice(2)
const opts = JSON.parse(readFileSync(path, 'utf8'))
const views = opts.views.filter((e) => !pick || pick.split(',').includes(e.name))
assert(views.length, 'No matching views')
for (let view of views) {
  const weather = view.weather ?? opts.weather ?? 0
  assert(Number.isInteger(weather) && weather >= 0 && weather <= 5, 'Weather index at ' + view.name)
}
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  log = { errors, captures: [] }
try {
  const w = +width,
    h = opts.h || Math.round((w * 9) / 16)
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: !!opts.touch })
  page.setDefaultTimeout(420000)
  const local = await oneFile(page, root + '/index.html')
  page.on('pageerror', (e) => {
    errors.push(e.stack)
    console.error(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(-2500))
      console.log(m.text().slice(-2500))
    }
  })
  const start = Date.now()
  await page.goto(
    local.root + '?still&site=' + (opts.firstSite ?? views[0].site ?? 0) + (opts.query || ''),
    { waitUntil: 'commit' },
  )
  await page.waitForFunction(
    () => window.ready || document.getElementById('loadmsg')?.textContent.includes('Could not load'),
  )
  assert(await page.evaluate(() => !!window.ready), errors.join('\n'))
  log.load = Date.now() - start
  log.models = await page.evaluate(() => check.castReady || 0)
  console.log('ready', log.load, 'wardrobe', log.models)
  for (const v of views) {
    const t = Date.now()
    const res = await page.evaluate(
      async ({ v, opts, tier }) => {
        const { renderer, settings, visit, places, landAt, p, frame, U, camera, scene, lens, mode } = check
        document.getElementById('hud').hidden = !(opts.hud || v.hud)
        if (v.site !== undefined) visit(places[v.site])
        if (v.at) landAt(...v.at)
        if (v.mode && p.mode !== v.mode) mode(v.mode)
        if (v.action) document.getElementById('elevator').click()
        if (v.lift) for (let k = 0; k < v.lift; k++) check.takeLift(p)
        const field = check.ground(p.x, p.z)
        Object.assign(p, v.p || {})
        Object.assign(
          settings,
          {
            hour: v.hour ?? opts.hour ?? 15.4,
            weather: v.weather ?? opts.weather ?? 0,
            fov: v.fov || opts.fov || 64,
            scale: v.tier || tier,
          },
          opts.settings || {},
          v.settings || {},
        )
        if (v.alt !== undefined) p.y = field + v.alt
        for (let [key, val] of Object.entries(v.uniforms || {})) U[key].value = val
        for (let [key, val] of Object.entries(v.lens || {})) lens.uniforms[key].value = val
        const gl = renderer.getContext()
        const time = v.clock ?? opts.clock ?? 16.317
        if (v.shop) {
          const seller = check.trading()
          const r = seller.enter(seller.address(v.shop), p, time)
          await r.preparing
          const current = seller.current
          const t = v.openness ?? 1
          current.value = t
          current.angle = t * t * (3 - 2 * t)
        }
        const rounds = v.steps || opts.steps || 1
        for (let k = 1; k <= rounds; k++) frame(performance.now(), v.tour, time - (rounds - k) * 0.052)
        const detail = {}
        for (const ob of scene.children) {
          if (!ob.visible || !ob.layers.isEnabled(0)) continue
          const name = ob.userData.kind || 'order' + ob.renderOrder
          const g = ob.geometry,
            n = g.index?.count || g.attributes.position.count
          const tri = Math.round((Math.min(n, g.drawRange.count) / 3) * (g.instanceCount || 1))
          detail[name] = (detail[name] || 0) + tri
        }
        const image =
          opts.hud || v.hud
            ? null
            : renderer.domElement
                .toDataURL(opts.webp ? 'image/webp' : 'image/jpeg', opts.webp || 0.956)
                .split(',')[1]
        let meter = null
        if (lens.exposure && settings.scale >= 0.6 && lens.uniforms.eyeAdapt.value > 0) {
          const reading = new Uint8Array(4)
          renderer.readRenderTargetPixels(lens.exposure(), 0, 0, 1, 1, reading)
          meter = Array.from(reading)
        }
        const stats = {
          name: v.name,
          at: [p.x, p.y, p.z, p.yaw, p.pitch],
          mode: p.mode,
          location: document.getElementById('place')?.textContent,
          hour: settings.hour,
          weather: settings.weather,
          fov: camera.fov,
          triangles: renderer.info.render.triangles,
          calls: renderer.info.render.calls,
          geometries: renderer.info.memory.geometries,
          draws: detail,
          hdr: lens.floatColour,
          meter,
          error: gl.getError(),
          lost: gl.isContextLost(),
          workshop: check.workshopStats,
          commerce: check.trading?.()?.details(),
          local: check.localTraffic?.stats,
        }
        return { image, stats }
      },
      { v, opts: { ...opts, views: null }, tier },
    )
    assert(!errors.length, errors.join('\n'))
    if (v.shop && v.openness !== 0)
      assert.ok(res.stats.draws['shop-shop'] > 1000, v.name + ' interior culled unexpectedly')
    assert(!res.stats.error && !res.stats.lost, JSON.stringify(res.stats))
    const file = out + '/' + v.name + (opts.webp && res.image ? '.webp' : '.jpg')
    if (res.image) writeFileSync(file, Buffer.from(res.image, 'base64'))
    else await page.screenshot({ path: file, quality: 95, timeout: 90000 })
    res.stats.ms = Date.now() - t
    if (!log.samplers)
      log.samplers = await page.evaluate(() => {
        const gl = check.renderer.getContext()
        const cap = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)
        const programs = check.renderer.info.programs
          .map((p) =>
            p
              .getUniforms()
              .seq.filter((u) => [gl.SAMPLER_2D, gl.SAMPLER_CUBE, gl.SAMPLER_3D].includes(u.type))
              .map((u) => u.id),
          )
          .sort((a, b) => b.length - a.length)
        return { cap, largest: programs.slice(0, 5) }
      })
    log.captures.push(res.stats)
    writeFileSync(out + '/views.json', JSON.stringify(log, null, 2))
    console.log(v.name, res.stats.ms, res.stats.triangles, res.stats.calls)
  }
} finally {
  await browser.close()
}
