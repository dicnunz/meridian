import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from '../../chromium.js'
import { surveyImage, archive, rawPacket } from '../../encode.js'
import { basename } from 'node:path'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.argv[2] || 'qa/works/tmp/tug'
const width = Number(process.argv[3]) || 940
const level = Number(process.argv[4] || 1)
const requests = JSON.parse(process.argv[5] || 'null') || {
  berth: { angle: [98.827, 2.745, -25840.69], target: [95.604, 0.72, -25843.5] },
  stern: { angle: [95.736, 1.649, -25836.45], target: [95.695, 0.968, -25843.45], fov: 37 },
  shaft: { angle: [98.063, 2.216, -25843.44], target: [95.574, 0.794, -25841.21], fov: 56 },
  bow: { angle: [93.537, 1.329, -25849.53], target: [95.748, 0.741, -25844.173], fov: 47 },
  helm: { power: 7, pitch: -0.601, linked: true },
  deck: { power: 2, pitch: -0.287, linked: true },
  dock: { angle: [98.63, 2.734, -25839], target: [98.51, 1.16, -25846.384], linked: true },
  sternview: { power: 3, view: 1, pitch: -0.288, linked: true },
}
mkdirSync(dir, { recursive: true })
const file = (
  await build({
    entryPoints: ['tools/valley/marine/stage.js'],
    bundle: true,
    globalName: 'plant',
    write: false,
    target: 'es2022',
  })
).outputFiles[0].text
process.env.MERIDIAN_MESA ??= '1'
const flags = launchOptions()
flags.args = flags.args.filter((a) => !['--no-sandbox', '--disable-dev-shm-usage'].includes(a))
flags.env = { ...flags.env, LP_NUM_THREADS: '2' }
const browser = await chromium.launch(flags)
try {
  async function setup() {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log(e))
    page.on('console', (m) => {
      if (['error', 'warning'].includes(m.type())) console.error(m.text().slice(-490))
    })
    await page.route('**/*', (route) => {
      const path = basename(route.request().url().split('?')[0])
      if (path === 'localhost')
        return route.fulfill({ body: '<!doctype html><body>', contentType: 'text/html' })
      if (path === 'map')
        return route.fulfill({
          body: process.env.SURVEY ? readFileSync(process.env.SURVEY) : Buffer.from(surveyImage().rgba),
        })
      if (path === 'oak_wood_planks.jpg')
        return route.fulfill({ body: readFileSync('assets/' + path), contentType: 'image/jpeg' })
      if (!/^[A-Za-z0-9]+\.(webp|bin)$/.test(path)) return route.abort()
      return route.fulfill({
        body: readFileSync('assets/' + path),
        contentType: path.endsWith('.bin') ? 'application/octet-stream' : 'image/webp',
      })
    })
    await page.goto('http://localhost/?logdepth')
    await page.addScriptTag({
      content:
        'window.palmShade=' +
        JSON.stringify(rawPacket('palm.bin')) +
        ';window.headData=' +
        JSON.stringify([...archive('heads'), rawPacket('portraits.bin'), rawPacket('grooms.bin')]) +
        ';' +
        file,
    })
    return page
  }
  if (requests.prelink) {
    for (const fast of [true, false]) {
      let first
      for (const warm of [false, true]) {
        const page = await setup()
        await page.evaluate((value) => (window.cabinLight = value), rawPacket('cabin.bin'))
        await page.evaluate((v) => plant.start(128, 72, 1, v), warm)
        const r = await page.evaluate(({ fast, warm }) => plant.approach(fast, warm), { fast, warm })
        console.log(JSON.stringify(r))
        assert(!r.err && !r.errors.length && r.pixels > 12000)
        if (warm) {
          assert(r.sha === first.sha && r.view === first.view)
          assert(r.dash === 0 && first.dash === 5)
          // The single remaining link here is the isolated lab's test
          // tank. The real water surface is present before boarding.
          assert(r.late === 1 && first.late === 5)
          assert(r.auto === 8 && r.berth >= 9)
        } else first = r
        await page.close()
      }
    }
  } else {
    const page = await setup()
    await page.evaluate((v) => plant.start(...v), [width, Math.round(width * 0.5625), level])
    for (const [name, q] of Object.entries(requests)) {
      const { img, ...r } = await page.evaluate((q) => plant.draw(q), q)
      console.log(name, JSON.stringify(r))
      assert(r.err === 0 && !r.errors.length)
      writeFileSync(dir + '/' + name + '.png', Buffer.from(img.split(',')[1], 'base64'))
    }
  }
} finally {
  await browser.close()
}
