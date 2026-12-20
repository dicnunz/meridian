// Exercise the Photo mode overlays with actual production CSS at small
// sizes and in the vehicle HUD, without starting a graphics context.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [root = 'dist', out = 'qa/globeLayout'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions(['--disable-webgl', '--disable-gpu']))
try {
  const page = await browser.newPage({ hasTouch: true })
  const documentStyle = fs
    .readFileSync(root + '/index.html', 'utf8')
    .split('<style>')[1]
    .split('</style>')[0]
  const css = fs.readFileSync('src/viewfinder.css', 'utf8')
  const body = fs.readFileSync('src/studio.html', 'utf8')
  await page.setContent(
    '<!doctype html><html><head><style>' +
      documentStyle +
      '\n' +
      css +
      '</style></head><body>' +
      body +
      '</body></html>',
  )
  await page.evaluate(() => {
    const $ = (id) => document.getElementById(id)
    $('studio').showModal()
    $('freezeLocation').textContent = 'Location with a long and detailed name · The approach to Watch Light'
    $('wideCaption').textContent = $('freezeLocation').textContent
    $('wideHeading').textContent = '310°'
    $('wideAction').textContent = 'Looking overhead · 5 of 6'
    $('wideLook').innerHTML = '<canvas id="box"></canvas>'
    $('wideStrips').innerHTML = '<canvas width="80" height="80"></canvas>'.repeat(6)
  })
  const slips = []
  let tests = 0
  const sizes = [
    [286, 582],
    [320, 541],
    [375, 812],
    [390, 844],
    [414, 896],
    [480, 300],
    [568, 320],
    [667, 338],
    [724, 354],
    [766, 354],
    [844, 390],
    [850, 510],
    [812, 412],
    [1024, 538],
    [768, 1024],
    [1024, 768],
    [1170, 752],
    [1440, 880],
    [1920, 1080],
    ...Array.from({ length: 19 }, (_, i) => [312 + 34 * i, 411 + i * 2]),
  ]
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    for (const mode of ['studio', 'setup', 'working', 'ready']) {
      const result = await page.evaluate(
        ({ mode }) => {
          const $ = (id) => document.getElementById(id)
          const errors = []
          const panel = $('wideStudio')
          let elements = 0
          document.body.className = innerWidth % 2 ? 'pilot' : 'exterior inpod'
          if (mode === 'studio') panel.close()
          else {
            panel.dataset.mode = mode
            for (const [id, m] of [
              ['wideSetup', 'setup'],
              ['wideBusy', 'working'],
              ['wideLook', 'ready'],
              ['wideCompose', 'ready'],
              ['wideReticle', 'ready'],
              ['wideExports', 'ready'],
            ])
              $(id).hidden = mode !== m
            $('wideBackground').hidden = mode === 'ready'
            $('wideAdvice').textContent =
              mode === 'ready'
                ? 'Drag to turn. The viewer opens at the angle you choose here.'
                : 'Save a 360° JPEG or a page that opens in any modern browser.'
            if (!panel.open) panel.showModal()
          }
          const controls =
            mode === 'studio'
              ? '#studioHeader button,#studioTitle'
              : '#wideStudio button,#wideStudio select,#wideStudio h2,#wideStudio p,#wideStudio h3,#wideAdvice'
          const boxes = []
          for (const node of document.querySelectorAll(controls)) {
            const b = node.getBoundingClientRect()
            if (b.width <= 1 || !b.height) continue
            const name = node.id || node.tagName
            elements++
            if (
              b.left < -0.4 ||
              b.right > innerWidth + 0.4 ||
              b.top < -0.4 ||
              b.bottom > innerHeight + 0.4 ||
              node.scrollWidth > node.clientWidth + 2
            )
              errors.push([
                name,
                'bounds',
                [b.left, b.top, b.right, b.bottom],
                node.scrollWidth - node.clientWidth,
              ])
            if (node.matches('button,select')) {
              const el = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
              if (!el || !node.contains(el)) errors.push([name, 'blocked', el?.id || el?.tagName])
            }
            for (const [key, k] of boxes)
              if (
                b.left < k.right - 0.4 &&
                b.right > k.left + 0.4 &&
                b.top < k.bottom - 0.4 &&
                b.bottom > k.top + 0.4
              )
                errors.push([name, 'overlap', key])
            boxes.push([name, b])
          }
          if (mode === 'ready') {
            const look = $('wideLook').getBoundingClientRect()
            if (look.height < innerHeight * 0.48) errors.push(['small', look.height])
          }
          if (mode !== 'studio' && $('wideScene').scrollHeight > $('wideScene').clientHeight + 2)
            errors.push(['scroll', $('wideScene').scrollHeight - $('wideScene').clientHeight])
          return { elements, errors }
        },
        { mode },
      )
      tests += result.elements
      if (result.errors.length) slips.push({ width, height, mode, errors: result.errors })
      if ([286, 390, 480, 568, 812, 1170].includes(width) || (result.errors.length && slips.length < 9))
        await page.screenshot({ path: out + '/' + width + '-' + mode + '.jpg' })
    }
  }
  fs.writeFileSync(out + '/results.json', JSON.stringify(slips, null, 2))
  console.log(
    tests,
    'controls',
    sizes.length,
    'screens',
    slips.length,
    'issues',
    JSON.stringify(slips.slice(0, 8)).slice(0, 1800),
  )
  assert.equal(slips.length, 0)
} finally {
  await browser.close()
}
