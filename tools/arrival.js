import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { entrances } from '../src/entryRoutes.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const root = process.argv[2] || 'dist',
  out = process.argv[3] || 'qa/arrival'
fs.mkdirSync(out, { recursive: true })
// Send only the bytes that precede the large game script. No resources,
// simulation or completed network transfer are needed to pick a view.
const file = fs.readFileSync(root + '/index.html', 'utf8')
const first = file.indexOf('<script>/*')
assert(first > 0 && first < 5300000)
const html = file.slice(0, first)
const browser = await chromium.launch(launchOptions())
const problems = [],
  sizes = []
try {
  const page = await browser.newPage({ offline: true, reducedMotion: 'reduce' })
  page.setDefaultTimeout(9000)
  page.on('pageerror', (e) => problems.push(e.message))
  await page.setContent(html)
  await page.evaluate(() =>
    Promise.all(Array.from(document.querySelectorAll('#loading img'), (el) => el.decode())),
  )
  const selected = () => page.getAttribute('#arrivalList button[aria-pressed="true"]', 'data-start')
  assert.equal(await selected(), 'city')
  await page.evaluate(() => {
    window.leak = []
    window.addEventListener('keydown', (e) => window.leak.push(e.code), true)
  })
  for (const [code, id] of [
    ['ArrowRight', 'farm'],
    ['ArrowLeft', 'city'],
    ['ArrowLeft', 'tour'],
    ['ArrowUp', 'flight'],
    ['Home', 'city'],
    ['End', 'tour'],
    ['4', 'tour'],
    ['1', 'city'],
    ['j', 'tour'],
    ['2', 'farm'],
    ['ArrowDown', 'flight'],
    ['w', 'flight'],
    ['Escape', 'flight'],
    ['Tab', 'flight'],
  ]) {
    await page.keyboard.press(code)
    assert.equal(await selected(), id)
  }
  assert.deepEqual(await page.evaluate(() => window.leak), [])
  await page.keyboard.press('b')
  assert.equal(await page.getAttribute('#arrivalSound', 'aria-pressed'), 'true')
  await page.click('#arrivalSound')
  assert.equal(await page.getAttribute('#arrivalSound', 'aria-pressed'), 'false')
  for (const [width, height] of [
    [1440, 900],
    [1240, 728],
    [1920, 826],
    [1024, 768],
    [960, 540],
    [390, 844],
    [393, 852],
    [844, 390],
    [320, 539],
    [690, 330],
    [918, 914],
    [812, 375],
    [375, 667],
    [367, 550],
    [280, 653],
    [576, 419],
    [627, 400],
    [628, 400],
    [480, 320],
    [320, 300],
    [412, 390],
    [415, 375],
    [814, 420],
    [450, 460],
    [510, 440],
    [935, 460],
    [700, 560],
    [420, 420],
    [360, 320],
    [560, 320],
    [800, 480],
    [632, 430],
    [812, 667],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => {
      window.meridianArrival.stage('Preparing streets and transport', 2)
    })
    for (const { id, name } of entrances) {
      await page.click('[data-start="' + id + '"]')
      assert.equal(await selected(), id)
      assert.equal(await page.textContent('#arrivalTitle'), name)
      const status = await page.evaluate(() => {
        const all = Array.from(
          document.querySelectorAll(
            '#loadmsg,.loadLogo,.welcome,#arrivalTitle,#arrivalNote,#arrivalMeta,#arrivalSound,#arrivalOptions>p,#arrivalList button',
          ),
        )
        const rects = []
        const issues = []
        for (const el of all) {
          const r = el.getBoundingClientRect()
          if (!r.width && !r.height) continue
          const name = el.id || el.textContent
          if (
            r.left < -0.5 ||
            r.top < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.bottom > innerHeight + 0.5 ||
            el.scrollWidth - el.clientWidth > 1
          )
            issues.push({ name, box: r.toJSON(), overflow: el.scrollWidth - el.clientWidth })
          for (const [key, q] of rects)
            if (
              Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 &&
              Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1
            )
              issues.push([name, key, 'overlap'])
          rects.push([name, r])
        }
        return { issues, cover: document.querySelector('.arrivalScenes .current').naturalWidth }
      })
      if (status.cover < 1400 || status.issues.length) problems.push({ id, width, height, ...status })
      if (id === 'city' || [1440, 390, 690, 844, 320, 918].includes(width))
        await page.screenshot({
          path: out + '/' + width + (id === 'city' ? '' : '-' + id) + '.jpg',
          quality: 94,
        })
      sizes.push({ width, height, id, ...status })
    }
  }
  assert.equal(await page.evaluate(() => document.getElementById('hud').inert), true)
  await page.evaluate(() => window.meridianArrival.end())
  assert.equal(await page.evaluate(() => document.getElementById('hud').inert), false)
  await page.keyboard.press('5')
  assert.deepEqual(await page.evaluate(() => window.leak), ['Digit5'])
  fs.writeFileSync(out + '/cases.json', JSON.stringify({ problems, sizes, first }, null, 2))
  console.log({ sizes: sizes.length, problems: problems.length, first })
  assert.deepEqual(problems.slice(0, 8), [])
} finally {
  await browser.close()
}
