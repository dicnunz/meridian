import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { chaser, plates } from './etch.js'
import { studio } from './atelier.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { setHeightMap } from '../../src/land.js'
import { skin } from '../../src/borough/bond.js'
import { titles } from '../../src/borough/titles.js'
import { directory } from '../../src/borough/shops/merchants.js'
const [rgba, out, rate = 3, q = 0.917] = process.argv.slice(2)
setHeightMap(readFileSync(rgba))
const { blocks, stock } = titles()
for (let block of blocks) skin(block)
const jobs = directory(stock).map(({ block, ...job }) => ({ ...job, id: block.id }))
if (jobs.length !== 939) throw Error('Review allocation of shop signs')
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  page.on('console', (m) => console.log(m.text()))
  page.on('pageerror', console.error)
  await page.addScriptTag({
    content:
      'window.studio=' +
      studio.toString() +
      ';window.chaser=' +
      chaser.toString() +
      ';window.plates=' +
      plates.toString() +
      ';',
  })
  const { png, ...report } = await page.evaluate(
    ([jobs, rate, q]) => window.plates(jobs, rate, q),
    [jobs, +rate, +q],
  )
  const data = Buffer.from(png, 'base64')
  writeFileSync(out, data)
  console.log({ bytes: data.length, ...report })
} finally {
  await browser.close()
}
