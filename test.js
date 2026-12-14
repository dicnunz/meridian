import { launchOptions } from './tools/chromium.js'
import { chromium } from 'playwright'
import fs from 'node:fs'
import { oneFile } from './tools/isolated.js'
const browser = await chromium.launch(launchOptions())
try {
  const options = JSON.parse(fs.readFileSync(process.argv[2] || 'test.json', 'utf8'))
  const page = await browser.newPage({
    viewport: { width: options.w || 1280, height: options.h || 800 },
    hasTouch: !!options.touch,
  })
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 2000))
    if (!m.text().includes('GPU stall')) console.log(m.text().slice(0, 1350))
  })
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(String(e))
  })
  page.setDefaultTimeout(120000)
  const direct = process.env.MERIDIAN_FILE
  const preview = direct ? await oneFile(page, direct) : null
  if (!direct && process.env.MERIDIAN_BUILD)
    await page.route('http://127.0.0.1:3000/**', (route) =>
      route.fulfill({ path: process.env.MERIDIAN_BUILD + '/index.html', contentType: 'text/html' }),
    )
  await page.goto(
    (preview?.root || 'http://127.0.0.1:3000/') +
      (options.live
        ? ''
        : '?still' + (options.firstSite === undefined ? '' : '&site=' + Number(options.firstSite))),
  )
  await page.waitForFunction(() => window.ready, {}, { timeout: 410000 })
  if (options.clean) await page.evaluate(() => (document.getElementById('hud').hidden = true))
  const snap = async (name) =>
    page.screenshot({ path: '/tmp/' + name + '.jpg', quality: 94, timeout: 90000 })
  if (options.live) {
    await page.keyboard.down('w')
    await snap('moving')
    await page.keyboard.up('w')
    console.log(
      await page.evaluate(() => [
        document.querySelector('#coords').textContent,
        document.querySelector('#game').width,
      ]),
    )
    await page.keyboard.press('m')
    await snap('atlas')
  } else {
    if (errors.length) throw Error(errors.join('\n'))
    await snap('test')
    let t = 0
    for (let scene of options.views || []) {
      const now = Date.now()
      console.log(
        await page.evaluate(
          ({ scene, t }) => {
            let { p, settings, renderer, visit, places, frame } = check
            if (scene.site !== undefined) visit(places[scene.site])
            if (scene.destination) visit(scene.destination)
            if (scene.at) check.landAt(...scene.at)
            if (scene.mode) document.getElementById(scene.mode).click()
            if (scene.nearby) document.getElementById('elevator').click()
            if (scene.rally) {
              document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true }))
              document.body.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true }))
            }
            if (scene.swing) document.getElementById('swing').click()
            if (scene.derby) Object.assign(p.derby, scene.derby)
            if (scene.lift) check.takeLift(p)
            if (scene.skip) check.takeLift(p)
            Object.assign(p, scene.p || {})
            Object.assign(settings, scene.settings || {})
            if (scene.boat) Object.assign(p.boat, scene.boat)
            if (scene.runTime && scene.steps) p.now = scene.clock - scene.steps / 60
            if (scene.lens) for (let [k, v] of Object.entries(scene.lens)) check.lens.uniforms[k].value = v
            if (scene.steps) {
              for (const key of scene.keys || []) check.keys.add(key)
              for (let j = 0; j < scene.steps; j++) check.move(1 / 60)
              check.keys.clear()
            }
            frame(performance.now() + t * 30, undefined, scene.clock)
            const gl = renderer.getContext()
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
            const metrics = []
            if (scene.metrics) {
              const u = check.lens.uniforms
              const sensor = new Uint8Array(4)
              if (u.eyeAdapt?.value)
                renderer.readRenderTargetPixels(u.meter.value.renderTarget, 0, 0, 1, 1, sensor)
              metrics.push(
                JSON.stringify({
                  meter: [...sensor],
                  active: u.eyeAdapt?.value,
                  response: u.response?.value,
                  day: check.U.day.value,
                  error: gl.getError(),
                }),
              )
            }
            return [
              p.mode,
              Math.round(p.y),
              renderer.info.render.triangles,
              renderer.info.render.calls,
              renderer.info.memory.geometries,
              ...metrics,
            ]
          },
          { scene, t: ++t },
        ),
        'ms',
        Date.now() - now,
      )
      if (errors.length) throw Error(errors.join('\n'))
      await snap(scene.name || 'site' + scene.site)
    }
    if (options.menus)
      for (let [key, name] of [
        ['m', 'atlas'],
        ['t', 'settings'],
        ['/', 'controls'],
      ]) {
        await page.keyboard.press(key)
        await snap(name)
        await page.keyboard.press('Escape')
      }
  }
  if (preview) {
    console.log('Network requests', preview.requests)
    if (preview.requests.length !== 1 || preview.requests[0] !== preview.root)
      throw Error('Unexpected network request')
  }
} finally {
  await browser.close()
}
