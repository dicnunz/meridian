// Exercise all three entry documents through the third launcher mode.
// Navigate from search results as a visitor would. No simulation hooks.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createInterface } from 'node:readline'
import { resolve } from 'node:path'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
const [folder = 'qa/unpacked/Meridian', out = 'qa/guideSession', mode = 'live'] = process.argv.slice(2)
const live = mode !== 'book'
const browser = await chromium.launch(launchOptions(live ? [] : ['--disable-webgl', '--disable-gpu']))
const server = spawn(
  process.env.MERIDIAN_PYTHON || 'python3',
  ['play.py', '--no-browser', '--guide', '--port', '0'],
  { cwd: resolve(folder), stdio: ['ignore', 'pipe', 'inherit'] },
)
const lines = createInterface({ input: server.stdout })
const errors = [],
  requests = []
fs.mkdirSync(out, { recursive: true })
let page
try {
  const [line] = await Promise.race([once(lines, 'line'), once(server, 'exit')])
  assert.equal(typeof line, 'string')
  const root = line.trim().split(/\s+/).at(-1)
  assert.match(root, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  page = await browser.newPage({
    viewport: { width: 974, height: 616 },
    acceptDownloads: true,
    hasTouch: true,
  })
  page.setDefaultTimeout(34000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 360))
  })
  page.on('request', (r) => {
    if (!/^https?:/.test(r.url())) return
    if (!r.url().startsWith(root)) errors.push('Unexpected request')
    requests.push(r.url().slice(root.length))
  })
  const shot = async (name) => {
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    console.log(name)
    assert.deepEqual(errors, [])
  }
  const key = (k) => page.keyboard.press(k)
  await page.goto(root)
  const destinations = await page.evaluate(() =>
    Array.from(document.querySelectorAll('a.play'), (a) => a.getAttribute('href')).filter(
      (u) => !u.startsWith('#'),
    ),
  )
  console.log('Document destinations', destinations.length, new Set(destinations).size)
  assert.equal(destinations.length, 147)
  assert.equal(new Set(destinations).size, 99)
  const unique = new Set(destinations)
  for (const link of unique) {
    const url = new URL(link, root)
    assert.equal(url.origin, new URL(root).origin)
    const res = await fetch(url, { method: 'HEAD' })
    assert.equal(res.status, 200)
    assert.equal(
      Number(res.headers.get('content-length')),
      fs.statSync(resolve(folder, url.pathname.slice(1))).size,
    )
  }
  const search = async (name, url) => {
    await key('/')
    await page.locator('#query').fill(name)
    const result = page.locator('#results a[aria-current=true]')
    assert.equal(await result.getAttribute('href'), url)
    await shot('search-' + name.replaceAll(' ', '-'))
    await key('Enter')
    await page.waitForURL(new URL(url, root).href)
  }
  await search('the hours between', '#p26')
  await page.waitForFunction(() => document.getElementById('reading').textContent.startsWith('26'))
  await shot('tour')
  await search('citrine market 360', 'Meridian-360.html?look=citrine')
  await page.waitForSelector('#box[data-sharp=yes]')
  assert.equal(await page.textContent('#name'), 'Citrine Market')
  await shot('market')
  await page.goBack()
  await page.waitForSelector('#query', { state: 'hidden' })
  if (live) {
    await search('first crossing', 'Meridian.html?site=34&visit=fluke')
    await page.waitForFunction(() => window.ready, null, { timeout: 370000 })
    assert(!(await page.evaluate(() => !!window.check)))
    console.log('At', await page.textContent('#place'), await page.textContent('#liftlabel'))
    await page.waitForFunction(() => /sky organ/i.test(document.getElementById('liftlabel').textContent))
    await shot('arrival')
    await key('x')
    await page.waitForSelector('#otLens')
    await shot('organ')
    await key('r')
    for (const n of [1, 4, 6, 8, 3, 6, 4, 1]) await key(String(n))
    await key('v')
    await shot('playing')
    await page.locator('#otSave').waitFor()
    await page.waitForFunction(() => !document.getElementById('otSave').disabled)
    const item = page.waitForEvent('download')
    await page.locator('#otSave').tap()
    const download = await item
    const file = out + '/motive.wav'
    await download.saveAs(file)
    const data = fs.readFileSync(file)
    assert.equal(data.toString('ascii', 0, 4), 'RIFF')
    assert.equal(data.toString('ascii', 8, 12), 'WAVE')
    assert.equal(data.readUInt16LE(22), 2)
    assert.equal(data.readUInt32LE(24), 44100)
    assert(data.length > 400000)
    console.log(download.suggestedFilename(), data.length)
    await key('k')
    await key('x')
    await page.waitForSelector('#otLens', { state: 'hidden' })
    await shot('back')
    await key('i')
    await page.waitForSelector('#album')
    await shot('album')
  }
  assert.deepEqual(errors, [])
  console.log('Guide', destinations.length, 'links', unique.size, 'unique. Browser requests', requests)
} catch (e) {
  console.log(errors)
  await page?.screenshot({ path: out + '/fault.jpg' }).catch(() => {})
  throw e
} finally {
  fs.writeFileSync(out + '/requests.json', JSON.stringify({ errors, requests }, null, 2))
  await browser.close()
  lines.close()
  if (server.exitCode === null) {
    const done = once(server, 'exit')
    server.kill('SIGTERM')
    await done
  }
}
