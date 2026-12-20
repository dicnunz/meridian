// Play from the actual files through the ordinary game entry, without
// test clocks, debug globals, or special rendering settings.
import fs from 'node:fs'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { scenes } from '../src/hours.js'
import assert from 'node:assert/strict'
const [
  root = 'dist',
  out = 'qa/printTour',
  lite = 'Meridian-Travel.mp4',
  full = 'Meridian-The-Hours-Between.mp4',
] = process.argv.slice(2)
const errors = [],
  record = []
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(out, { recursive: true })
let page
try {
  page = await browser.newPage({ viewport: { width: 968, height: 608 }, hasTouch: true })
  const site = await oneFile(page, root + '/index.html')
  const key = (k) => page.keyboard.press(k)
  const hit = (id) => page.locator('#' + id).click()
  const text = (id) => page.textContent('#' + id)
  const wait = (fn, a) => page.waitForFunction(fn, a, { timeout: 18000 })
  const shot = async (tag) => {
    await page.screenshot({ path: out + '/' + tag + '.jpg', quality: 94 })
    console.log(tag, await text('shot'), await text('place'))
    assert.deepEqual(errors, [])
  }
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 500))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.setDefaultTimeout(24000)
  await page.goto(site.root + '?start=city', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready, null, { timeout: 365000 })
  assert.equal(await page.evaluate(() => !!window.check), false)
  console.log('Ready', await text('place'))
  await key('j')
  await key('g')
  await page.waitForSelector('#chapters[open]')
  await shot('sheet')
  await hit('pictureSwitch')
  await page.waitForSelector('#pictureOptions[open]')
  await shot('options')
  const choose = async (file) => {
    const selected = page.waitForEvent('filechooser')
    await hit('pickPrint')
    await (await selected).setFiles(file)
  }
  await choose({ name: 'wrong.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(300000) })
  await wait(() => document.getElementById('pictureStatus').textContent.startsWith('Choose Meridian'))
  await shot('rejected')
  const linked = async () => {
    await page.waitForSelector('body.watchingFilm #screening video')
    await wait(() => !document.querySelector('#chapters').open)
  }
  await choose(lite)
  await linked()
  await wait(() => {
    const v = document.querySelector('#screening video')
    return !v.paused && v.currentTime > 0.7 && v.readyState >= 3
  })
  await key('b')
  assert.equal(await page.getAttribute('#tourAudio', 'aria-pressed'), 'true')
  await key('c')
  const sample = () =>
    page.evaluate(() => {
      const v = document.querySelector('#screening video'),
        q = v.getVideoPlaybackQuality()
      return {
        t: v.currentTime,
        paused: v.paused,
        frames: q.totalVideoFrames,
        dropped: q.droppedVideoFrames,
      }
    })
  const begin = await sample()
  await wait((t) => document.querySelector('#screening video').currentTime > t + 5, begin.t)
  const end = await sample()
  assert(end.frames > begin.frames + 48)
  console.log('Real video interval', begin, end)
  await key('Space')
  const pause = await sample()
  assert(pause.paused)
  await shot('held')
  const seek = async (i, part = 1.35) => {
    const t = i * 5 + part
    await page.locator('#scrub').evaluate((e, t) => {
      e.value = t
      e.dispatchEvent(new Event('input', { bubbles: true }))
    }, t)
    await wait((t) => {
      const v = document.querySelector('#screening video')
      return v.paused && !v.seeking && v.readyState >= 2 && Math.abs(v.currentTime - t) < 0.04
    }, t)
    assert.equal(await text('shot'), scenes[i])
    if (part > 1 && part < 4) assert.equal(await page.isVisible('#intertitle'), true)
    record.push([i, await sample()])
  }
  for (let i = 0; i < 25; i++) {
    await seek(i)
    if ([0, 7, 12, 17, 23].includes(i)) await shot('cut' + i)
  }
  await key('g')
  await hit('pictureSwitch')
  await page.setViewportSize({ width: 320, height: 563 })
  await shot('small')
  await key('Escape')
  await page.waitForSelector('#pictureOptions', { state: 'hidden' })
  assert(await page.isVisible('#chapters'))
  await page.locator('#chapterList button').nth(7).tap()
  await wait(() => document.querySelector('#shot').textContent === 'Palm Court')
  await page.setViewportSize({ width: 914, height: 588 })
  await seek(7, 2.5)
  await shot('film')
  await hit('take')
  await wait(() => document.querySelector('#tourbar').hidden && !document.querySelector('#hud').hidden)
  await wait(() => document.getElementById('place').textContent.includes('Palm Court'))
  await shot('play')
  assert.equal(await page.isVisible('#screening'), false)
  await key('j')
  await linked()
  await wait(() => document.querySelector('#screening video').currentTime > 0.35)
  await key('g')
  await hit('pictureSwitch')
  await choose(full)
  await linked()
  await wait(() => !document.querySelector('#screening video').paused)
  await seek(17, 3.48)
  await shot('full')
  await seek(24, 4.02)
  await key('Space')
  await wait(() => document.querySelector('#tourbar').hidden)
  await shot('end')
  await key('j')
  await linked()
  await key('g')
  await hit('pictureSwitch')
  await hit('useEngine')
  await wait(() => !document.querySelector('#screening video'))
  await key('Escape')
  await page.waitForSelector('#chapters', { state: 'hidden' })
  await key('g')
  await page.locator('#chapterList button').nth(8).click()
  await wait(() => document.querySelector('#shot').textContent === 'One Bell')
  await shot('engine')
  await key('j')
  await wait(() => document.querySelector('#tourbar').hidden)
  assert.deepEqual(site.requests, [site.root])
  assert.deepEqual(errors, [])
  console.log('Both films,', record.length, 'seeks, takeover, natural ending and live playback passed.')
} catch (e) {
  await page?.screenshot({ path: out + '/fault.jpg' }).catch(() => {})
  throw e
} finally {
  fs.writeFileSync(out + '/measurements.json', JSON.stringify({ errors, record }, null, 2))
  await browser.close()
}
