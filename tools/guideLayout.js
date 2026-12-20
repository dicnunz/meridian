// Stress the printed guide without reinitialising the 3D city between
// sizes. Use its true survey and menu, including the closed-storage case.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { surveyWorld } from './outingSetup.js'
const [, out = 'qa/guideSizing', cache] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const { days } = surveyWorld(null, cache)
const book = days.map(({ pin, ...d }) => ({ ...d, pin: { x: pin.x, z: pin.z, upper: pin.upper } }))
const source = (f) => readFileSync('src/' + f, 'utf8')
const sheets = ['guides/days', 'signshop/proofs', 'signshop/cradle']
const pageSource = source('index.html')
  .replace('/*DAYS*/', () => sheets.map((s) => source('borough/' + s + '.css')).join('\n'))
  .replace('<!--DAYS-->', () => source('borough/guides/days.html'))
const bundle = await build({
  entryPoints: ['src/borough/guides/days.js'],
  bundle: true,
  write: false,
  globalName: 'pages',
  format: 'iife',
})
const cover = 'data:image/webp;base64,' + readFileSync('assets/outingCards.webp').toString('base64')
const browser = await chromium.launch(launchOptions())
const problems = [],
  results = []
try {
  for (const legacy of [false, true]) {
    const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
    page.on('pageerror', (e) => problems.push(e.message))
    if (!legacy) await page.setContent(pageSource)
    else {
      await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: pageSource }))
      await page.goto('http://meridian.invalid/')
    }
    await page.addScriptTag({ content: bundle.outputFiles[0].text })
    const n = await page.evaluate(
      ({ book, cover, legacy }) => {
        const $ = (window.$ = (id) => document.getElementById(id))
        window.files = { 'outingCards.webp': cover }
        if (legacy)
          localStorage.setItem(
            'meridian.bellwether.passport.v1',
            JSON.stringify(Array.from({ length: 24 }, (_, j) => Date.UTC(2026, 10, j + 2))),
          )
        for (const item of $('menu').children) item.hidden = item.id !== 'days'
        $('menu').showModal()
        const p = { mode: 'walk', x: 3, z: 301, y: 1.72 }
        window.guide = pages.bindDays(book, { p, wrap: (x) => x, ground: () => 0, say() {}, go() {} })
        guide.open()
        return $('dayTally').innerText
      },
      { book, cover, legacy },
    )
    assert.equal(n, (legacy ? 24 : 0) + ' / 30')
    await page.waitForFunction(() => $('dayScene').style.backgroundPosition)
    const shot = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 93 })
    const widths = [
      [1440, 900],
      [1320, 851],
      [1240, 778],
      [1152, 720],
      [1024, 710],
      [900, 675],
      [852, 647],
      [760, 520],
      [890, 522],
      [690, 520],
      [862, 521],
      [719, 584],
      [791, 536],
      [766, 481],
      [576, 328],
      [844, 390],
      [800, 423],
      [700, 400],
      [667, 375],
      [610, 392],
      [570, 320],
      [568, 375],
      [561, 392],
      [935, 889],
      [820, 820],
      [694, 829],
      [690, 927],
      [689, 813],
      [590, 720],
      [480, 667],
      [430, 932],
      [390, 844],
      [390, 667],
      [392, 782],
      [393, 852],
      [370, 740],
      [380, 649],
      [338, 640],
      [320, 568],
      [360, 574],
      [322, 578],
      [410, 618],
      [352, 635],
      [360, 639],
      [1280, 584],
      [1024, 540],
      [961, 684],
      [963, 725],
      [860, 848],
      [960, 540],
      [1400, 807],
      [1366, 768],
      [412, 825],
      [414, 864],
    ]
    for (const [w, h] of widths) {
      await page.setViewportSize({ width: w, height: h })
      const result = await page.evaluate(() => {
        const over = []
        const loss = (id, attr) => {
          const e = $(id)
          return attr === 'x' ? e.scrollWidth - e.clientWidth : e.scrollHeight - e.clientHeight
        }
        const check = (title, root) => {
          const excess = loss('menu') + loss('menu', 'x')
          if (excess > 3) over.push([title, 'modal', excess])
          for (let e of $(root).querySelectorAll('button,nav,#dayTopics,#dayCopy,#dayCaption,.daySpread')) {
            if (!e.getClientRects().length) continue
            const wide = e.scrollWidth - e.clientWidth
            if (wide > 1 || e.clientWidth < 15)
              over.push([title, e.id || e.textContent.trim().slice(0, 24), wide])
          }
        }
        let worst = 0,
          which = 0
        for (let i = 0; i < 30; i++) {
          guide.open(i)
          const dy = loss('dayPages')
          if (dy > worst) {
            worst = dy
            which = i
          }
          check(i, 'days')
          const snap = $('dayScene').style.backgroundPosition
          if (!snap) over.push(['empty background', i])
        }
        $('dayBook').click()
        check('passport', 'days')
        const rows = loss('dayMarks')
        const marks = $('dayMarks')
        const active = marks.lastChild
        if (active.offsetTop + active.offsetHeight > marks.clientHeight + marks.scrollTop + 1)
          over.push(['missed stamp', active.offsetTop, marks.clientHeight, marks.scrollTop])
        return { over, worst, which, rows }
      })
      if (result.over.length) problems.push({ w, h, legacy, issues: result.over.slice(0, 4) })
      results.push({ w, h, legacy, ...result })
      if (legacy && [1440, 1240, 390, 320, 844, 690, 960, 667, 430].includes(w)) {
        await shot('book' + w + 'x' + h)
        await page.evaluate((i) => guide.open(i), result.worst ? result.which : 24)
        await shot('cover' + w + 'x' + h)
      }
    }
    await page.close()
  }
  console.log(results.length, 'breakpoints x', days.length, 'pages', problems.length, 'failures')
  console.log(problems.slice(0, 6).map((q) => JSON.stringify(q)))
  const overs = results.filter((q) => q.worst > 2)
  console.log(
    'Overflowing pages',
    overs.length,
    overs.slice(0, 10).map(({ w, h, worst, which }) => [w, h, worst, which]),
  )
  assert.deepEqual(problems.slice(0, 2), [])
  assert.deepEqual(overs.slice(0, 2), [])
} finally {
  writeFileSync(out + '/layout.json', JSON.stringify({ problems, results }, null, 2))
  await browser.close()
}
