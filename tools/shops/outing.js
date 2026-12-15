import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { shopVisitor } from './customer.js'

// Start a normal loopback page with deterministic frame stepping.
// Only the travel between stores is accelerated.
export async function excursion(name, test) {
  const [root = 'dist', out = 'qa/' + name, ...options] = process.argv.slice(2)
  const browser = await chromium.launch(launchOptions())
  mkdirSync(out, { recursive: true })
  const report = { visits: [], errors: [], shots: [] }
  try {
    const page = await browser.newPage({
      viewport: { width: 1240, height: 778 },
      hasTouch: !options.includes('fine'),
      acceptDownloads: true,
    })
    page.setDefaultTimeout(480000)
    page.on('pageerror', (e) => {
      console.error(e)
      report.errors.push(String(e))
    })
    page.on('console', (m) => {
      if (m.type() === 'error') {
        console.error(m.text().slice(0, 1904))
        report.errors.push(m.text().slice(0, 1655))
      }
    })
    const site = await oneFile(page, root + '/index.html')
    await page.goto(site.root + '?still&site=0', { waitUntil: 'commit' })
    await page.waitForFunction(() => window.ready)
    console.log('ready', name)
    async function shot(key, info = {}) {
      await page.screenshot({ path: out + '/' + key + '.jpg', quality: 96 })
      console.log(key, info)
      report.shots.push({ key, info })
      assert.deepEqual(report.errors, [])
    }
    async function inspect(id, kind, frame = true) {
      const items = await visit.enter(id, frame)
      await visit.select(items, kind)
      const item = items.find((a) => a.kind === kind)
      assert.ok(item)
      await page.waitForFunction(() => document.getElementById('caseWait').hidden)
      assert.deepEqual(report.errors, [])
      return item
    }
    const visit = shopVisitor(page, report)
    await test({ ...visit, page, report, inspect, shot, out, options })
    assert.equal(report.errors.length, 0)
    console.log('passed', report.shots.length)
  } finally {
    writeFileSync(out + '/result.json', JSON.stringify(report, null, 2))
    await browser.close()
  }
}
