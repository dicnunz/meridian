// Verify the field index in an ordinary WebGL-free browser. The motion,
// download and deep-link checks run against the shipped projections.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { oneFile } from '../tools/isolated.js'
import { launchOptions } from '../tools/chromium.js'
import { locations, matchingView } from './locations.js'
import { assemble } from './assemble.js'
const [filename = 'Meridian-360.html', out = 'qa/indexCheck'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const fixture = filename === '--fixture'
let file = filename
if (fixture) {
  file = path.join(out, 'index.html')
  fs.writeFileSync(
    file,
    assemble(
      locations.map((s, i) => {
        const img = fs.readFileSync('assets/landmarks/' + (s.pin - 1) + '.webp').toString('base64')
        return {
          ...s,
          height: i * 4.3,
          preview: img,
          yaw: s.yaw ?? 0.01,
          pitch: s.pitch ?? 0.2,
          faces: Array(6).fill(img),
        }
      }),
    ),
  )
}
const sizes = [
  [1440, 900],
  [390, 844],
  [844, 390],
  [320, 480],
  [768, 1024],
  [560, 697],
  [1280, 720],
  [1080, 667],
  [1536, 960],
  [780, 1024],
  [320, 568],
  [290, 650],
  [860, 461],
  [702, 378],
  [690, 500],
  [691, 500],
  [500, 600],
  [372, 749],
  [555, 411],
  [554, 412],
  [1280, 396],
  [698, 553],
  [470, 320],
  [1024, 540],
  [688, 675],
  [730, 997],
  [360, 627],
  [375, 680],
  [1024, 1024],
  [1920, 1080],
  [950, 720],
  [951, 718],
  [2260, 1398],
  [2486, 738],
  [802, 600],
  [340, 500],
  [768, 433],
  [668, 374],
  [805, 513],
  [1155, 947],
  [451, 309],
  [320, 351],
  [375, 820],
  [412, 915],
  [650, 850],
  [372, 406],
  [452, 321],
  [836, 396],
  [896, 414],
  [1025, 750],
]
const errors = [],
  issues = [],
  states = [],
  exports = []
const browser = await chromium.launch(launchOptions(['--disable-gpu', '--disable-webgl']))
try {
  const page = await browser.newPage({
    viewport: { width: 1152, height: 648 },
    acceptDownloads: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(90000)
  const q = (id) => page.locator('#' + id)
  const key = (k) => page.keyboard.press(k)
  const snap = (name) => page.screenshot({ path: path.join(out, name + '.jpg'), quality: 93 })
  const ready = async (name) => {
    await page.waitForFunction(
      (k) =>
        document.querySelector('#name').textContent === k &&
        document.querySelector('#box')?.dataset.sharp === 'yes',
      name,
    )
  }
  const address = async (s, turned) => {
    const href = await q('stepIn').getAttribute('href')
    const link = new URL(href, page.url())
    assert.equal(link.pathname, '/Meridian.html')
    assert.equal(link.origin, new URL(page.url()).origin)
    const params = link.searchParams
    assert.equal(+params.get('site'), s.pin - 1)
    const at = matchingView(params)
    assert.equal(at.slug, s.slug)
    assert.equal(params.has('az'), turned)
    assert.equal(params.has('el'), turned)
    return at
  }
  page.on('pageerror', (err) => errors.push(String(err)))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text().slice(0, 340))
  })
  const local = await oneFile(page, file)
  await page.goto(local.root + '?look=court', { waitUntil: 'commit' })
  await ready('Palm Court')
  await q('directory').tap()
  await q('directorySheet').waitFor()
  assert.equal(await page.locator('#viewGallery button').count(), locations.length)
  assert(
    await page.evaluate(() =>
      [...document.querySelectorAll('#viewGallery img')].every((im) => im.naturalWidth > 0),
    ),
  )
  if (process.env.MERIDIAN_KEYS) {
    await page.evaluate(() => {
      window.keyLog = []
      const capture = (e) =>
        window.keyLog.push([
          e.key,
          document.getElementById('directorySheet').open,
          e.target.tagName,
          e.target.id,
          e.target.dataset.place,
          e.defaultPrevented,
        ])
      for (const capturePhase of [true, false]) window.addEventListener('keydown', capture, capturePhase)
    })
  }
  const before = await address(locations[0], true)
  await key('ArrowDown')
  assert.equal(await q('selectedName').textContent(), locations[5].name)
  await key('ArrowUp')
  await key('PageDown')
  await address(locations[5], false)
  await key('End')
  await address(locations.at(-1), false)
  await key('ArrowRight')
  assert.equal(await q('selectedName').textContent(), locations[0].name)
  await key('Escape')
  // Escape uses Chromium's native dialog dismissal. Its close request can
  // complete after keyup, especially while other tabs compile shaders.
  await q('directorySheet').waitFor({ state: 'hidden' })
  await key('ArrowUp')
  await key('ArrowRight')
  await key('m')
  await q('directorySheet').waitFor()
  const after = await address(locations[0], true)
  console.log('New heading and elevation', after.yaw - before.yaw, after.pitch - before.pitch)
  if (process.env.MERIDIAN_KEYS) console.log(await page.evaluate(() => window.keyLog))
  assert(after.pitch > before.pitch + 0.02 && after.yaw > before.yaw + 0.02)
  await key('Escape')
  await q('directorySheet').waitFor({ state: 'hidden' })
  await key('m')
  await q('glide').tap()
  await q('drift').waitFor()
  const compass = await q('ticks').getAttribute('style')
  await page.waitForFunction((s) => document.querySelector('#ticks').getAttribute('style') !== s, compass)
  await snap('drift')
  await q('drift').tap()
  await ready('Palm Court')
  await key('m')
  for (const [k, [width, height]] of sizes.entries()) {
    await page.setViewportSize({ width, height })
    const view = await page.evaluate(() => {
      const gallery = document.getElementById('viewGallery')
      const drawer = document.getElementById('directorySheet')
      const menu = drawer.querySelector('article')
      const buttons = [...gallery.querySelectorAll('button')]
      let count = 0
      const bad = []
      const issue = (...a) => {
        if (bad.length < 12) bad.push(a)
      }
      for (let i = 0; i < buttons.length; i++) {
        const key = i === 0 ? 'Home' : 'ArrowRight'
        // Use the listener so its scroll/focus treatment runs too.
        drawer.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key }))
        const b = buttons[i]
        if (b.tabIndex !== 0 || b !== document.activeElement) issue(i, 'focus')
        const r = b.getBoundingClientRect(),
          g = gallery.getBoundingClientRect()
        if (r.height + 12 < g.height && (r.top < g.top - 1 || r.bottom > g.bottom + 1))
          issue(i, 'selection scroll')
        if (r.width < 44 || r.height < 44) issue(i, 'tiny', r.width, r.height)
        for (const item of [
          drawer,
          gallery,
          menu,
          b,
          b.lastChild,
          ...drawer.querySelectorAll('.pageBar,.utilities,.utilities>*,.captionPreview>*'),
        ]) {
          if (!item.clientWidth) continue
          count++
          if (item.scrollWidth > item.clientWidth + 1)
            issue(i, item.id || item.tagName, 'width', item.scrollWidth, item.clientWidth)
          if (item !== gallery && item !== menu && item.scrollHeight > item.clientHeight + 1)
            issue(i, item.id || item.tagName, 'height', item.scrollHeight, item.clientHeight)
        }
        const rows = [...drawer.querySelectorAll('.utilities button,.utilities a')].map((b) =>
          b.getBoundingClientRect(),
        )
        for (const [j, p] of rows.entries())
          for (const q of rows.slice(j + 1)) {
            if (
              Math.min(p.right, q.right) > Math.max(p.left, q.left) + 1 &&
              Math.min(p.bottom, q.bottom) > Math.max(p.top, q.top) + 1
            )
              issue(i, 'button clash')
          }
      }
      return { w: innerWidth, h: innerHeight, count, bad }
    })
    states.push(view)
    if (view.bad.length) {
      issues.push(view)
      if (issues.length < 10) console.log(width, height, JSON.stringify(view.bad.slice(0, 3)))
    }
    if (k < 9 || (view.bad.length && issues.length < 8)) {
      await key('Home')
      await key('ArrowRight')
      await snap('size-' + width + '-' + height)
    }
  }
  console.log(
    states.reduce((sum, s) => sum + s.count, 0),
    'control bounds',
    issues.length,
    'suspect layouts',
  )
  async function save(slug, action) {
    const got = page.waitForEvent('download')
    await action()
    const dl = await got
    const name = dl.suggestedFilename()
    assert.equal(name, 'Meridian-' + slug + '.jpg')
    const destination = path.join(out, name)
    await dl.saveAs(destination)
    const bytes = fs.readFileSync(destination)
    const [w, h] = await page.evaluate(async (data) => {
      const img = new Image()
      img.src = 'data:image/jpeg;base64,' + data
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    }, bytes.toString('base64'))
    const { width, height } = page.viewportSize()
    assert.equal(bytes.readUInt16BE(0), 0xffd8)
    assert(bytes.length > 16000 && Math.max(w, h) >= 2300 && Math.max(w, h) <= 3264)
    assert(Math.abs(w / h - width / height) < 0.002)
    exports.push({
      name,
      w,
      h,
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
    })
    console.log(name, w, h, bytes.length)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('[data-place=citrine]').tap()
  await address(locations[7], false)
  await q('lookAt').tap()
  await ready('Citrine Market')
  await snap('chosen')
  await key('m')
  await page.locator('[data-place=sunwheel]').tap()
  await save('sunwheel', () => q('printScene').tap())
  await ready('Peach Oaks Fair')
  await page.setViewportSize({ width: 1280, height: 720 })
  await key('m')
  await key('End')
  await key('Enter')
  await ready('North Aperture')
  await key('h')
  await key('Space')
  await page.waitForFunction(() => !document.getElementById('drift').hidden)
  await key('Space')
  await ready('North Aperture')
  await save('north', () => key('p'))
  assert.deepEqual(local.requests, [local.root])
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
} finally {
  fs.writeFileSync(
    path.join(out, 'index.json'),
    JSON.stringify({ fixture, states, issues, errors, exports }, null, 2),
  )
  await browser.close()
}
