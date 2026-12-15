// Rasterise all the originals together for the world renderer.
// The print studio uses the same drawings at the requested resolution.
import { writeFileSync } from 'node:fs'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
const bundle = await build({
  entryPoints: ['src/borough/signshop/impressions.js'],
  bundle: true,
  globalName: 'Printing',
  format: 'iife',
  write: false,
})
const browser = await chromium.launch(launchOptions(['--disable-gpu']))
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const sheet = await page.evaluate(() => {
    const dim = 576
    const paper = document.createElement('canvas')
    paper.width = paper.height = dim * 4
    const g = paper.getContext('2d')
    for (let i = 0; i < 16; i++) {
      g.save()
      g.translate((i % 4) * dim, (i >> 2) * dim)
      Printing.impression(g, i, dim)
      g.restore()
    }
    return paper.toDataURL('image/webp', 0.927).split(',')[1]
  })
  writeFileSync('assets/signpaint.webp', Buffer.from(sheet, 'base64'))
} finally {
  await browser.close()
}
