// Inspect the bytes of all three planar material arrays in Chromium.
// Each tile must have its own mip chain and correct roughness channel.
// The optional second argument is a local source file to compare with.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { build } from 'esbuild'
import { scanSheets, layerCount } from '../../src/works/scanLayers.js'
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
for (let name of [...scanSheets, 'salvage', 'rubbed', 'rigging']) {
  const file = name + '.webp'
  data[file] = 'data:image/webp;base64,' + fs.readFileSync('assets/' + file).toString('base64')
}
const source =
  (await pack('src/works/scanLayers.js')) +
  `
onmessage=async({data:{files,level}})=>{
 const arrays=await plates.colourBanks(files,level)
 postMessage(arrays,plates.colourBuffers(arrays))
}`
const dir = 'qa/works/tmp/tiles'
fs.mkdirSync(dir, { recursive: true })
const payload = '<script>const files=' + JSON.stringify(data) + ';<\/script>'
const versions = [...(prior ? [prior] : []), 'src/works/scans.js', 'worker']
process.env.MERIDIAN_MESA ??= '1'
const browser = await chromium.launch(launchOptions())
try {
  let metric = []
  for (const [v, file] of versions.entries()) {
    const page = await browser.newPage({ viewport: { width: 480, height: 256 } })
    const name = dir + '/tile-' + v + '.html'
    const code = await pack(file === 'worker' ? 'src/works/scans.js' : file)
    fs.writeFileSync(
      name,
      '<!doctype html>' +
        payload +
        '<script>' +
        code +
        ';window.workerSource=' +
        JSON.stringify(file === 'worker' ? source : '') +
        '</script>',
    )
    const { root } = await oneFile(page, name)
    await page.goto(root)
    for (let level of levels.split(',').map(Number)) {
      const out = await page.evaluate(async (level) => {
        const time = performance.now()
        let bank
        if (window.workerSource && window.plates.canPack(level)) {
          const url = URL.createObjectURL(new Blob([window.workerSource], { type: 'text/javascript' }))
          const worker = new Worker(url)
          try {
            bank = await new Promise((resolve, reject) => {
              worker.onmessage = ({ data }) => resolve(data)
              worker.onerror = (err) => reject(Error(err.message))
              worker.postMessage({ files, level })
            })
          } finally {
            worker.terminate()
            URL.revokeObjectURL(url)
          }
        }
        const site = await window.plates.scanArray((key) => files[key], level, bank)
        const wall = performance.now()
        const { kitSkin, kitPaint } = await window.plates.apparatus((key) => files[key], level, bank)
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
        return {
          background: !!bank,
          wall: Math.round(wall - time),
          tools: Math.round(tools - wall),
          bytes,
          digests,
        }
      }, level)
      console.log(
        file,
        level,
        out.background ? 'worker' : 'main',
        'site',
        out.wall,
        'tools',
        out.tools,
        'bytes',
        out.bytes,
        out.digests.map((s) => s.slice(0, 8)),
      )
      assert.equal(out.background, file === 'worker' && level < 2)
      const master = 4 * (960 ** 2 * layerCount + 32 * (480 ** 2 + 352 ** 2))
      assert.equal(out.bytes, master >> (level * 2))
      if (v) assert.deepEqual(out.digests, metric[level])
      metric[level] = out.digests
    }
    await page.close()
    fs.unlinkSync(name)
  }
} finally {
  await browser.close()
}
