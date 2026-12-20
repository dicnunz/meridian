// Check the unpacked package through its actual Python launcher. No
// intercepted assets, test URL, simulation clock or developer controls.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { once } from 'node:events'
import { createHash } from 'node:crypto'
import { matchingView } from '../lookouts/locations.js'
import { strict as assert } from 'node:assert'
import path from 'node:path'
import fs from 'node:fs'

const [folder = 'qa/unpacked/Meridian', out = 'qa/portableSession', entry = 'both'] = process.argv.slice(2)
assert(['both', 'gallery', 'game'].includes(entry))
const throughGallery = entry !== 'game'
const directLaunch = entry !== 'gallery'
fs.mkdirSync(out, { recursive: true })
const errors = [],
  requests = [],
  stages = []
const browser = await chromium.launch(launchOptions())
try {
  for (const launchViewer of [true, false]) {
    if (launchViewer ? !throughGallery : !directLaunch) continue
    let viewer = launchViewer,
      followURL = ''
    const file = viewer ? 'Meridian-360.html' : 'Meridian.html'
    const expected = createHash('sha256')
      .update(fs.readFileSync(path.join(folder, file)))
      .digest('hex')
    const args = ['play.py', '--port', '0', '--no-browser']
    if (viewer) args.push('--panoramas')
    const server = spawn(process.env.MERIDIAN_PYTHON || 'python3', args, {
      cwd: path.resolve(folder),
      stdio: ['ignore', 'pipe', 'inherit'],
    })
    const lines = createInterface({ input: server.stdout })
    const entry = Promise.race([once(lines, 'line'), once(server, 'exit')])
    let page
    try {
      const [opening] = await entry
      assert.equal(typeof opening, 'string', 'The launcher could not start.')
      const root = opening.trim().split(/\s+/).at(-1)
      assert.match(root, /^http:\/\/127\.0\.0\.1:\d+\/$/)
      const documents = [
        ['/', file],
        ['/' + file + '?default=1', file],
        ['/index.html', file],
      ]
      if (viewer) documents.push(['/Meridian.html?site=2&look=lake', 'Meridian.html'])
      for (const [route, name] of documents) {
        const reply = await fetch(new URL(route, root), { method: 'HEAD' })
        assert.equal(reply.status, 200)
        assert.equal(Number(reply.headers.get('content-length')), fs.statSync(path.join(folder, name)).size)
        assert.equal(reply.headers.get('x-content-type-options'), 'nosniff')
        assert(reply.headers.get('content-security-policy')?.includes("default-src 'none'"))
      }
      for (const route of [
        '/play.py',
        '/Meridian%2ehtml',
        '/qa',
        '/unknown',
        '/.git/config',
        '/dist/index.html',
        '/index.html/',
        '/Meridian.html.zip',
        '/Meridian.html/other',
        ...(viewer ? [] : ['/Meridian-360.html']),
      ]) {
        assert.equal((await fetch(new URL(route, root), { method: 'HEAD' })).status, 404)
      }
      page = await browser.newPage({
        viewport: { width: 1112, height: 668 },
        acceptDownloads: true,
        reducedMotion: 'reduce',
      })
      page.setDefaultTimeout(43000)
      page.on('pageerror', (e) => errors.push(String(e)))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text().slice(0, 720))
      })
      page.on('request', (r) => {
        if (/^https?:/.test(r.url()))
          requests.push(
            r.url() === root
              ? file
              : r.url() === followURL
                ? 'Playable viewpoint'
                : 'Unexpected network request',
          )
      })
      const begin = Date.now()
      const get = (id) => page.locator('#' + id)
      const key = (k) => page.keyboard.press(k)
      const summary = async (name) => {
        const stats = await page.evaluate((viewer) => {
          const label = (id) => document.getElementById(id)?.textContent.trim()
          const source = document.getElementById(viewer ? 'box' : 'game')
          const c = document.createElement('canvas')
          c.width = 64
          c.height = 40
          const ctx = c.getContext('2d')
          ctx.drawImage(source, 0, 0, c.width, c.height)
          const pix = ctx.getImageData(0, 0, 64, 40).data
          let total = 0,
            q = 0
          for (let i = 0; i < pix.length; i += 4) {
            const v = (pix[i] + 2 * pix[i + 1] + pix[i + 2]) * 0.25
            total += v
            q += v * v
          }
          const gl = viewer ? null : source.getContext('webgl2')
          const mean = total / 2560
          return {
            place: label(viewer ? 'name' : 'place'),
            action: label('liftlabel'),
            height: label('alt'),
            viewport: [source.width, source.height],
            mean,
            spread: Math.sqrt(q / 2560 - mean * mean),
            lost: gl?.isContextLost(),
            error: gl?.getError(),
            production: !window.check,
            resources: performance.getEntriesByType('resource').filter((i) => /^https?:/.test(i.name))
              .length,
          }
        }, viewer)
        assert(
          stats.spread > 1 && stats.production && !stats.resources && !stats.error && !stats.lost,
          JSON.stringify(stats),
        )
        const seconds = (Date.now() - begin) / 1000
        stages.push({ name, seconds, ...stats })
        console.log(name, stats.place, stats.viewport, stats.mean.toFixed(1), seconds)
        await page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
        assert.deepEqual(errors, [])
      }
      const reply = await page.goto(root, { waitUntil: 'commit' })
      assert.equal(reply.status(), 200)
      assert(reply.headers()['content-security-policy'].includes("default-src 'none'"))
      assert.equal(Number(reply.headers()['content-length']), fs.statSync(path.join(folder, file)).size)
      if (viewer) {
        await page.waitForSelector('#box[data-sharp=yes]')
        await summary('01-panorama')
        await key('b')
        await page.waitForSelector('#audio[data-state=on]')
        await key('m')
        await page.locator('[data-place=flight]').click()
        await get('lookAt').click()
        await page.waitForFunction(
          () =>
            document.getElementById('name').textContent === 'Above Haven' &&
            document.getElementById('audio').dataset.state === 'on',
        )
        await key('u')
        await page.waitForSelector('#up[aria-label="Look level"]')
        await page.waitForSelector('#box[data-sharp=yes]')
        await summary('02-overhead')
        await key('b')
        await key('m')
        await page.locator('[data-place=citrine]').click()
        await get('lookAt').click()
        await page.waitForFunction(() => document.getElementById('name').textContent === 'Citrine Market')
        await key('ArrowRight')
        await key('ArrowDown')
        await page.waitForSelector('#box[data-sharp=yes]')
        await summary('02b-market')
        await key('m')
        followURL = await get('stepIn').evaluate((a) => a.href)
        const params = new URL(followURL).searchParams
        const live = matchingView(params)
        assert(live.slug === 'citrine' && live.yaw > 3.04 && live.pitch < 0.1)
        viewer = false
        await get('stepIn').click()
        await page.waitForURL(followURL)
        await page.waitForFunction(() => window.ready, null, { timeout: 420000 })
        await summary('02c-market-live')
        await key('9')
        await get('weekend').waitFor()
        await summary('02d-highlights')
        await key('Escape')
        await get('weekend').waitFor({ state: 'hidden' })
      } else {
        await page.waitForFunction(() => window.ready, null, { timeout: 420000 })
        await summary('03-court')
        await get('helpBtn').click()
        await get('help').waitFor()
        await summary('04-controls')
        await key('Escape')
        await key('b')
        assert(await get('sound').isChecked())
        await key('t')
        await get('quality').selectOption('.4')
        await key('Escape')
        await key('m')
        await page.locator('#destinations > *').nth(33).click()
        await get('travel').click()
        const text = async (id, lookup) =>
          page.waitForFunction(
            ([id, lookup]) => document.getElementById(id)?.textContent?.includes(lookup),
            [id, lookup],
          )
        await text('liftlabel', 'Balloon')
        await key('x')
        await text('place', 'Observation balloon')
        await text('liftlabel', 'Return')
        await key('c')
        await key('r')
        await summary('05-balloon')
        await key('m')
        await get('save').click()
        await page.waitForFunction(() => JSON.parse(localStorage.getItem('meridian.pos.1'))?.aerostat)
        await key('Escape')
        await key('x')
        await text('liftlabel', 'Balloon')
        await key('m')
        await page.locator('#destinations > *').nth(2).click()
        await get('travel').click()
        await text('place', 'Glasswater')
        await summary('06-lake')
        const next = page.waitForEvent('download')
        await key('p')
        const download = await next
        const photo = out + '/photo.jpg'
        await download.saveAs(photo)
        const bytes = fs.readFileSync(photo)
        assert(bytes.length > 4500 && bytes[0] === 255 && bytes[1] === 216)
        await key('i')
        await get('album').waitFor()
        await text('albumDetails', 'Your photograph')
        await summary('07-album')
        await key('Escape')
        await key('j')
        await get('tourbar').waitFor()
        await key('Space')
        await get('tourNext').click()
        await summary('08-tour')
        await get('take').click()
        await get('tourbar').waitFor({ state: 'hidden' })
        await key('m')
        await get('recall').click()
        await text('place', 'Observation balloon')
        await summary('09-recall')
        await key('x')
        await text('liftlabel', 'Balloon')
      }
      assert.deepEqual(errors, [])
      console.log(file, 'passed. Source SHA-256', expected)
    } catch (error) {
      if (page) await page.screenshot({ path: out + '/fault.jpg' }).catch(() => {})
      console.log(errors)
      throw error
    } finally {
      if (page) await page.close()
      lines.close()
      if (server.exitCode === null) {
        const done = once(server, 'exit')
        server.kill('SIGTERM')
        await done
      }
    }
  }
  assert.deepEqual(requests, [
    ...(throughGallery ? ['Meridian-360.html', 'Playable viewpoint'] : []),
    ...(directLaunch ? ['Meridian.html'] : []),
  ])
  assert.deepEqual(errors, [])
  console.log('Launch test passed with no external requests.', entry)
} finally {
  fs.writeFileSync(out + '/report.json', JSON.stringify({ requests, errors, stages }, null, 2))
  await browser.close()
}
