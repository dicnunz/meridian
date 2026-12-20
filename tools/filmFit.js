// Exercise both indices and the entire range of scene names independently
// from the GPU. tools/hours.js checks the real tour and takes control.
import { chromium } from 'playwright'
import fs from 'node:fs'
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import * as later from '../src/hours.js'
import * as earlier from '../src/tour.js'
const [root = 'dist', dest = 'qa/index'] = process.argv.slice(2)
const file = fs.readFileSync(root + '/index.html', 'utf8')
const between = (a, b, start = 0) => {
  const l = file.indexOf(a, start),
    r = file.indexOf(b, l + a.length)
  assert(l >= 0 && r > l)
  return file.slice(l, r)
}
const css = between('<style>', '</style>')
const html = between('<div id="tourbar"', '</dialog>') + '</dialog>'
const data = fs.readFileSync('assets/entry/reel.webp').toString('base64')
const matinee = await build({
  entryPoints: ['src/matinee.js'],
  bundle: true,
  write: false,
  globalName: 'film',
})
const browser = await chromium.launch({
  executablePath: process.env.MERIDIAN_CHROMIUM || '/usr/bin/chromium',
  args: ['--disable-gpu'],
})
fs.mkdirSync(dest, { recursive: true })
try {
  const page = await browser.newPage({ reducedMotion: 'reduce', hasTouch: true, offline: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(45000)
  const sizes = [
    [1440, 880],
    [1366, 768],
    [1280, 765],
    [1024, 730],
    [841, 737],
    [1728, 1000],
    [1033, 604],
    [950, 460],
    [895, 350],
    [846, 390],
    [690, 366],
    [645, 328],
    [545, 440],
    [516, 752],
    [443, 884],
    [396, 767],
    [390, 844],
    [362, 708],
    [320, 568],
    [300, 466],
    [280, 609],
    ...[345, 360, 520, 660, 840].flatMap((w) => [-1, 0, 1].map((x) => [w + x, 479])),
  ]
  let checks = 0
  for (const [first, info] of [
    [false, later],
    [true, earlier],
  ]) {
    await page.setContent(
      '<!doctype html><html><head>' +
        css +
        '</style></head><body><canvas id=game></canvas>' +
        html +
        '<script>var reelData=' +
        JSON.stringify(data) +
        ';' +
        matinee.outputFiles[0].text +
        '</script></body></html>',
    )
    await page.evaluate(
      (info) => {
        const $ = (id) => document.getElementById(id)
        $('tourbar').hidden = false
        $('pictureSwitch').hidden = info.first
        window.place = 0
        window.held = true
        window.seek = (i) => {
          const j = Math.floor(i / info.span)
          $('shot').textContent = info.scenes[j]
          $('tourCount').textContent = String(j + 1).padStart(2, '0') + ' / 25'
          window.place = i
        }
        seek(0)
        window.reel = film.matinee({
          ...info,
          pause: (v) => (window.held = v),
          seek,
          held: () => window.held,
          here: () => window.place,
        })
        reel.enter()
        window.addEventListener('keydown', (e) => reel.key(e), true)
      },
      { first, scenes: info.scenes, span: info.span, duration: info.duration },
    )
    for (let [w, h] of sizes) {
      await page.setViewportSize({ width: w, height: h })
      const result = await page.evaluate(
        ({ span }) => {
          const $ = (id) => document.getElementById(id)
          let count = 0,
            issues = []
          const test = (el, tag, box) => {
            const r = el.getBoundingClientRect()
            count++
            if (
              r.left < box.left - 1 ||
              r.top < box.top - 1 ||
              r.right > box.right + 1 ||
              r.bottom > box.bottom + 1 ||
              r.height <= 1 ||
              el.scrollWidth > el.clientWidth + 1
            )
              issues.push([tag, r.toJSON(), el.scrollWidth, box])
            return r
          }
          const full = { top: 0, left: 0, right: innerWidth, bottom: innerHeight }
          for (let j = 0; j < 25; j++) {
            seek(span * (j + 0.55))
            const rects = ['tourbox', 'tourButtons', 'tourRight', 'scrub'].map((n) =>
              test($(n), n + j, full),
            )
            for (let k = 0; k < 4; k++)
              for (let n = k + 1; n < 4; n++) {
                const a = rects[k],
                  b = rects[n]
                if (
                  Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 &&
                  Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1
                )
                  issues.push(['overlap', j, k, n])
              }
            test($('shot'), 'shot' + j, full)
          }
          seek(span * 8.7)
          reel.open()
          const sheet = test($('chapters'), 'sheet', full)
          for (let id of ['filmTitle', 'filmLength', 'chapterReturn', 'chapterList']) test($(id), id, sheet)
          if (!$('chapterSub').hidden) test($('chapterSub'), 'captions', sheet)
          if (!$('pictureSwitch').hidden) test($('pictureSwitch'), 'picture track', sheet)
          const list = $('chapterList'),
            bounds = list.getBoundingClientRect()
          if (innerHeight >= 730 && innerWidth >= 841 && list.scrollHeight > list.clientHeight + 1)
            issues.push(['scrolled', list.scrollHeight, list.clientHeight])
          const top = $('chapters').querySelector('.filmTop').getBoundingClientRect()
          const bot = $('chapters').querySelector('.filmBottom').getBoundingClientRect()
          if (bounds.top < top.bottom - 1 || (bot.height && bot.top < bounds.bottom - 1))
            issues.push(['occluded', top.bottom, bounds.top, bounds.bottom, bot.top])
          for (let current of ['chapterReturn', 'chapterSub', 'pictureSwitch']) {
            const button = $(current)
            if (!button.hidden) {
              const r = button.getBoundingClientRect()
              if (!button.contains(document.elementFromPoint(r.x + r.width * 0.5, r.y + r.height * 0.5)))
                issues.push(['blocked', current])
            }
          }
          for (const button of list.children) {
            button.scrollIntoView({ block: 'nearest' })
            const bt = test(button, 'tile' + button.textContent, bounds)
            if (!button.contains(document.elementFromPoint(bt.x + bt.width * 0.5, bt.y + bt.height * 0.5)))
              issues.push(['hit-test', button.textContent])
            if (bt.width < 85 || bt.height < 38)
              issues.push(['too small', button.textContent, bt.width, bt.height])
          }
          list.scrollTop = 0
          return { issues, count }
        },
        { span: info.span },
      )
      if (result.issues.length) errors.push([first, w, h, result.issues.length, result.issues[0]])
      checks += result.count
      if ([1440, 846, 390, 320, 280].includes(w)) {
        await page.screenshot({ path: dest + '/' + (first ? 'legacy' : 'new') + w + '.jpg', quality: 94 })
      }
      await page.evaluate(() => reel.navigate('Escape'))
      if ([1440, 846, 390, 320, 280].includes(w))
        await page.screenshot({ path: dest + '/' + (first ? 'early' : 'now') + w + '.jpg', quality: 94 })
    }
  }
  fs.writeFileSync(dest + '/data.json', JSON.stringify({ checks, errors, sizes }))
  console.log(
    checks,
    'checks in',
    sizes.length * 2,
    'layouts',
    errors.length,
    'issues',
    JSON.stringify(errors.slice(0, 3)),
  )
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
