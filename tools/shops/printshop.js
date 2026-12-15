import { jackets } from '../../src/borough/stores/titles.js'
// Colour lithographs for the stock in the open shops. Draw once at
// print scale and filter down. Every motif and name is local to Meridian.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { writeFileSync } from 'node:fs'

import { drawAtlas } from '../../src/borough/stores/lettering.js'
let [out = 'assets/printer.webp', q = 0.92, m = 3] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage()
  const bytes = Buffer.from(await page.evaluate(drawAtlas, { quality: +q, scale: +m, jackets }), 'base64')
  writeFileSync(out, bytes)
  console.log('64 lithographs and sixteen jackets', out, bytes.length)
} finally {
  await browser.close()
}
