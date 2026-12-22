// Inspect the bytes of all three planar material arrays in Chromium.
// Each tile must have its own mip chain and correct roughness channel.
// The optional second argument is a local source file to compare with.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
const [levels = '0,1,2', prior] = process.argv.slice(2)
const pack = async (file) => {
  const contents = fs.readFileSync(file, 'utf8')
  const result = await build({
    stdin: { contents, resolveDir: path.resolve('src/works') },
    bundle: true,
    write: false,
    globalName: 'plates',
    minify: true,
  })
  return result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
}
const data = {}
for (let name of ['burnish', 'foundry', 'toolmark', 'salvage', 'rubbed', 'rigging']) {
  const file = name + '.webp'
  data[file] = 'data:image/webp;base64,' + fs.readFileSync('assets/' + file).toString('base64')
}
const dir = 'qa/works/tmp/tiles'
fs.mkdirSync(dir, { recursive: true })
const payload = '<script>const files=' + JSON.stringify(data) + ';<\/script>'
const versions = prior ? [prior, 'src/works/scans.js'] : ['src/works/scans.js']
process.env.MERIDIAN_MESA ??= '1'
const browser = await chromium.launch(launchOptions())
try {
  let metric = []
  for (const [v, file] of versions.entries()) {
    const page = await browser.newPage({ viewport: { width: 480, height: 256 } })
    const name = dir + '/tile-' + v + '.html'
    fs.writeFileSync(name, '<!doctype html>' + payload + '<script>' + (await pack(file)) + '</script>')
    const { root } = await oneFile(page, name)
    await page.goto(root)
    for (let level of levels.split(',').map(Number)) {
      const out = await page.evaluate(async (level) => {
        const time = performance.now()
        const site = await window.plates.scanArray((key) => files[key], level)
        const wall = performance.now()
        const { kitSkin, kitPaint } = await window.plates.apparatus((key) => files[key], level)
        const tools = performance.now()
        const digests = []
        let bytes = 0
        for (const t of [site, kitSkin.value, kitPaint.value]) {
          const p = t.image.data
          bytes += p.length
          const digest = await crypto.subtle.digest('SHA-256', p)
          digests.push(Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, '0')).join(''))
          t.dispose()
        }
        return { wall: Math.round(wall - time), tools: Math.round(tools - wall), bytes, digests }
      }, level)
      console.log(
        file,
        level,
        'site',
        out.wall,
        'tools',
        out.tools,
        'bytes',
        out.bytes,
        out.digests.map((s) => s.slice(0, 8)),
      )
      assert.equal(out.bytes, 133824512 >> (level * 2))
      if (v) assert.deepEqual(out.digests, metric[level])
      metric[level] = out.digests
    }
    await page.close()
    fs.unlinkSync(name)
  }
} finally {
  await browser.close()
}
