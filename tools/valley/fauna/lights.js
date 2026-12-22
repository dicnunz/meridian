import { archive, rawPacket } from '../../encode.js'
import { chromium } from 'playwright'
import { launchOptions } from '../../chromium.js'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const [out = 'qa/faunaA', pick = '', W = '836', H = '592'] = process.argv.slice(2)
const pictures = JSON.parse(readFileSync('tools/valley/fauna/herd.json'))
const poses = pick.startsWith('[')
  ? JSON.parse(pick)
  : pictures.filter(({ name }) => !pick || pick.split(',').includes(name))
const entry = await build({
  entryPoints: ['tools/valley/fauna/backdrop.js'],
  plugins: [
    {
      name: 'flat-grass',
      setup(api) {
        api.onLoad({ filter: /\/src\/land\.js$/ }, (args) => ({
          contents: readFileSync(args.path, 'utf8').replace(
            /export function ground\(x, z\) \{[\s\S]*?\n\}/,
            'export function ground(){return 0}',
          ),
        }))
      },
    },
  ],
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'Studio',
})
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  mkdirSync(out, { recursive: true })
  const page = await browser.newPage({ viewport: { width: +W, height: +H } })
  page.on('pageerror', (e) => {
    console.log(e.stack)
    errors.push(e.stack)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(-1428))
    }
  })
  const data = [...archive('deer'), rawPacket('fallow.bin')]
  await page.addScriptTag({
    content:
      'const houndData=' +
      JSON.stringify([...archive('hounds'), rawPacket('stifle.bin')]) +
      ';const fleeceData=' +
      JSON.stringify(rawPacket('fleece.bin')) +
      ';const dairyData=' +
      JSON.stringify([...archive('dairy'), rawPacket('pastern.bin')]) +
      ';const hideData=' +
      JSON.stringify(data) +
      ';\n' +
      entry.outputFiles[0].text +
      '\nStudio.studio(' +
      W +
      ',' +
      H +
      ')',
  })
  for (let d of poses) {
    const image = await page.evaluate((s) => window.go(s), d)
    assert.equal(errors.length, 0)
    console.log(d.name, image.triangles)
    writeFileSync(out + '/' + d.name + '.jpg', Buffer.from(image.image, 'base64'))
  }
} finally {
  await browser.close()
}
