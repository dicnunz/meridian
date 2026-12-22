import { archive, rawPacket } from '../encode.js'
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { build } from 'esbuild'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const [out = 'qa/hounds', file = 'tools/hounds/poses.json', pick = '', W = '745', H = '562'] =
  process.argv.slice(2)
const poses = JSON.parse(readFileSync(file)).filter(({ name }) => !pick || pick.split(',').includes(name))
const entry = await build({
  entryPoints: ['tools/hounds/studio.js'],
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
  const data = [...archive('hounds'), rawPacket('stifle.bin')]
  await page.addScriptTag({
    content:
      'const fleeceData=' +
      JSON.stringify(readFileSync('assets/fleece.bin').toString('base64')) +
      '; const houndData=' +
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
    console.log(d.name, image.triangles, image.pant)
    writeFileSync(out + '/' + d.name + '.jpg', Buffer.from(image.image, 'base64'))
  }
} finally {
  await browser.close()
}
