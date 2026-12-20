import { oneFile } from './isolated.js'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const [root = 'dist', target = 'qa/music'] = process.argv.slice(2)
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(target, { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 592, height: 388 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  // Observe the actual scheduled Web Audio starts. A shared epoch is
  // required even when the soundscape is the only stem in the mix.
  await page.addInitScript(() => {
    window.starts = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 100) {
        starts.push({ duration: this.buffer.duration, loop: this.loop, at: args[0], offset: args[1] })
      }
      return start.apply(this, args)
    }
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(String(e)))
  const ephemeral = await oneFile(page, root + '/index.html')
  const classic = process.argv.includes('first')
  const span = classic ? 7 : 5
  await page.goto(ephemeral.root + '?still' + (classic ? '&tour=first' : ''), { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() => (check.settings.scale = '.35'))
  const score = () => page.evaluate(() => check.score)
  const fire = (key) => page.keyboard.press(key)
  const go = () => page.evaluate(() => check.frame(performance.now()))
  const wait = async () => {
    await page.waitForFunction(() => check.score.playing || check.score.failed)
  }
  const choose = async (id, index) => {
    await page.evaluate(
      ([id, index]) => {
        const el = document.getElementById(id)
        el.selectedIndex = index
        el.dispatchEvent(new Event('change'))
      },
      [id, index],
    )
  }
  assert.equal((await score()).playing, false)
  await fire('j')
  await fire('b')
  await wait()
  assert.equal((await score()).playing, true)
  assert.equal((await score()).failed, false)
  assert.equal((await score()).duration, span * 25)
  assert.equal((await score()).soundscape, !classic)
  assert.equal((await score()).mixed, !classic)
  const musicStarts = () => page.evaluate(() => window.starts)
  const pair = await musicStarts()
  assert.equal(pair.length, classic ? 1 : 2)
  assert(
    pair.every(
      (row) =>
        row.at === pair[0].at &&
        row.offset === 0 &&
        !row.loop &&
        Math.abs(row.duration - span * 25) < 0.126,
    ),
  )
  await go()
  await page.waitForTimeout(350)
  await go()
  const live = await score()
  console.log(live)
  assert(live.time > 0.22 && live.time < span * 25)
  await fire('Space')
  assert.equal((await score()).held, true)
  assert.equal((await score()).playing, false)
  await fire('ArrowRight')
  assert.equal((await score()).time, span)
  await page.tap('#tourAudio')
  assert.equal(await page.getAttribute('#tourAudio', 'aria-pressed'), 'false')
  await page.tap('#tourAudio')
  await page.tap('#tourPlay')
  assert.equal((await score()).playing, true)
  await page.tap('#tourNext')
  assert.equal((await score()).time, span * 2)
  assert.equal((await score()).soundscape, !classic)
  assert.equal((await musicStarts()).at(-1).offset, span * 2)
  await page.tap('#tourPlay')
  await page.evaluate(() => check.seekTour(94.5))
  await go()
  const paused = await score()
  console.log('Scrubbed', paused)
  const sizes = [
    [1280, 720],
    [920, 520],
    [711, 422],
    [672, 361],
    [640, 360],
    [584, 318],
    [430, 840],
    [390, 846],
    [350, 640],
    [320, 562],
    [300, 544],
  ]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    const fit = await page.evaluate(() => {
      const right = document.querySelector('#tourRight').getBoundingClientRect()
      const buttons = document.querySelector('#tourNext').getBoundingClientRect()
      const first = document.querySelector('#tourPrev').getBoundingClientRect()
      const title = document.querySelector('#tourbox').getBoundingClientRect()
      const take = document.querySelector('#take').getBoundingClientRect()
      return {
        visible:
          right.left > buttons.right &&
          take.right <= innerWidth + 1 &&
          title.left >= 0 &&
          (title.bottom < buttons.top + 4 || title.right <= first.left + 1),
        width: innerWidth,
        gap: right.left - buttons.right,
        margin: innerWidth - take.right,
      }
    })
    console.log(fit)
    await page.screenshot({ path: target + '/audio-' + width + '.jpg', type: 'jpeg', quality: 91 })
    assert(fit.visible)
  }
  await page.tap('#take')
  assert.equal((await score()).playing, false)
  assert.equal((await score()).soundscape, false)
  assert.equal((await score()).mixed, false)
  await fire('t')
  await choose('music', 2)
  assert.equal((await score()).playing, true)
  await page.evaluate(() => {
    const el = document.getElementById('musicVolume')
    el.value = '23'
    el.dispatchEvent(new Event('input'))
  })
  assert.equal((await score()).level, 0.23)
  await page.setViewportSize({ width: 1080, height: 838 })
  await page.screenshot({ path: target + '/settings.jpg', quality: 93 })
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.getElementById('menu').open)
  await fire('b')
  assert.equal((await score()).playing, false)
  await fire('b')
  assert.equal((await score()).playing, true)
  await fire('j')
  await fire('End')
  await go()
  assert((await score()).time >= span * 24)
  // The first view over the whole cylinder can outlast the automatic
  // cinema fade on a software rasterizer. Restore the controls by touch.
  if (await page.evaluate(() => document.body.classList.contains('watch'))) await page.tap('#game')
  await page.tap('#take')
  assert.equal((await score()).playing, true)
  await fire('t')
  await choose('music', 0)
  assert.equal((await score()).playing, false)
  assert.equal((await score()).mode, 'off')
  console.log('Free exploration', await score())
  await fire('Escape')
  await page.waitForFunction(() => !document.getElementById('menu').open)
  assert.equal((await musicStarts()).at(-1).loop, true)
  await fire('j')
  assert.equal((await score()).playing, false)
  assert.equal((await score()).soundscape, !classic)
  await fire('ArrowRight')
  await fire('ArrowRight')
  if (!classic) {
    assert.equal((await musicStarts()).at(-1).offset, 2 * span)
    assert.equal((await musicStarts()).at(-1).loop, false)
  }
  await fire('Space')
  assert.equal((await score()).soundscape, false)
  await fire('j')
  assert.equal((await score()).mixed, false)
  assert.deepEqual(errors, [])
  console.log('Passed', sizes.length, 'viewports')
} finally {
  await browser.close()
}
