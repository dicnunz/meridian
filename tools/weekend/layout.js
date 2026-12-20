// Render the actual chooser against the title card, independent of GPU
// initialization. Exercise keyboard focus, long itineraries and PNG exports.
import { build } from 'esbuild'
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { strict as assert } from 'node:assert'
import { signature } from '../../src/signature.js'
import { cards } from '../../src/weekend/stops.js'

const [, out = 'qa/weekendSizing', action = 'quick'] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const source = (name) => readFileSync('src/' + name, 'utf8')
const css = source('handbook.css') + '\n' + source('weekend/desk.css')
const markup = source('handbook.html') + '\n' + source('weekend/desk.html')
const ui = source('ui.js')
const icons = ui.slice(ui.indexOf('const icons = {'), ui.indexOf('export const settings ='))
assert(icons.includes('function icon'))
const paper = source('index.html')
  .replace('/*HANDBOOK*/', () => css)
  .replace('<!--HANDBOOK-->', () => markup)
const bundle = await build({
  entryPoints: ['src/weekend/desk.js'],
  bundle: true,
  write: false,
  globalName: 'week',
  format: 'iife',
})
const plates = 'data:image/webp;base64,' + readFileSync('assets/weekend.webp').toString('base64')
const garden = 'data:image/webp;base64,' + readFileSync('assets/entry/garden.webp').toString('base64')
const browser = await chromium.launch(launchOptions())
const issues = [],
  outputs = [],
  errors = []
const samples = [
  [1640, 1000],
  [1440, 900],
  [1366, 768],
  [1280, 720],
  [1176, 711],
  [1101, 684],
  [1061, 670],
  [1024, 820],
  [960, 540],
  [930, 706],
  [911, 512],
  [904, 864],
  [896, 414],
  [844, 390],
  [820, 669],
  [790, 491],
  [785, 503],
  [768, 1024],
  [740, 371],
  [720, 304],
  [700, 415],
  [684, 740],
  [684, 411],
  [680, 900],
  [652, 533],
  [620, 360],
  [591, 591],
  [591, 396],
  [580, 328],
  [544, 414],
  [540, 900],
  [480, 832],
  [427, 932],
  [390, 844],
  [379, 703],
  [375, 667],
  [360, 740],
  [338, 700],
  [323, 630],
  [320, 568],
  [280, 650],
]
const snaps = [1440, 1176, 960, 896, 844, 768, 720, 684, 620, 591, 480, 390, 320, 280]
const local = 'meridian-weekend-v1'
let controls = 0
try {
  const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce', acceptDownloads: true })
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: paper }))
  await page.goto('http://meridian.invalid/')
  await page.addScriptTag({
    content:
      'const signature=' + JSON.stringify(signature) + ';\n' + icons + '\n' + bundle.outputFiles[0].text,
  })
  await page.evaluate(
    ({ plates, garden, local }) => {
      window.$ = (id) => document.getElementById(id)
      const menu = $('menu')
      for (const e of menu.children) e.hidden = e.id !== 'weekend'
      for (const e of document.body.children) if (!e.contains(menu) && e !== menu) e.hidden = true
      document.body.style.background = 'url(' + garden + ') center center / cover no-repeat'
      localStorage.removeItem(local)
      menu.showModal()
      window.showMenu = week.highlights({
        places: [],
        plates,
        go() {},
        bearing() {},
        close() {
          menu.close()
        },
      })
      showMenu()
    },
    { plates, garden, local },
  )
  const key = async (s) => {
    await page.keyboard.press(s)
    if (action === 'debug')
      console.log(
        s,
        await page.evaluate(() => [
          document.activeElement.id,
          document.activeElement.tagName,
          $('wkPlaces').querySelector('[aria-current="true"]').dataset.way,
          $('wkGroup').textContent,
          $('wkStatus').textContent,
          localStorage.getItem('meridian-weekend-v1'),
        ]),
      )
  }
  const click = (id) => page.locator('#' + id).click()
  const shot = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 91 })
  const leg = () => page.evaluate(() => $('wkPlaces').querySelector('[aria-current="true"]').dataset.way)
  assert.equal(await leg(), 'fluke')
  await key('s')
  await key('ArrowRight')
  assert.equal(await leg(), 'orrery')
  await key('ArrowLeft')
  assert.equal(await leg(), 'dog')
  await key('s')
  await click('wkShelf')
  await click('wkEarlier')
  assert.equal(await leg(), 'dog')
  await key('Shift+ArrowDown')
  const st = () => page.evaluate((local) => JSON.parse(localStorage.getItem(local)), local)
  assert.deepEqual((await st()).saved, ['fluke', 'dog'])
  await key('ArrowLeft')
  await key('ArrowRight')
  assert.equal(await leg(), 'fluke')
  await key('s')
  await key('s')
  assert.equal((await st()).saved.length, 0)
  await page.evaluate(() => {
    $('wkTopics').firstElementChild.click()
    for (let i = 0; i < 36; i++) {
      $('wkHeart').click()
      $('wkAdvance').click()
    }
  })
  assert.deepEqual(
    (await st()).saved,
    cards.map((c) => c.key),
  )
  if (action === 'print') {
    async function save(id, name) {
      const [download] = await Promise.all([page.waitForEvent('download'), click(id)])
      const path = out + '/' + name + '.png'
      await download.saveAs(path)
      const b = readFileSync(path)
      const w = b.readUInt32BE(16),
        h = b.readUInt32BE(20)
      assert(b[0] === 137 && b[1] === 80 && b.length > 180000 && w * h < 16e6)
      outputs.push({ name, w, h, len: b.length, file: download.suggestedFilename() })
    }
    await click('wkShelf')
    await save('wkPrint', 'all')
    await page.evaluate(() => {
      $('wkTopics').children[2].click()
    })
    await save('wkDownload', 'garden')
    await click('wkShelf')
    await page.evaluate(() => {
      while ($('wkPlaces').children.length > 6) $('wkHeart').click()
    })
    await save('wkPrint', 'route')
    await page.evaluate(() => {
      while ($('wkPlaces').children.length > 1) $('wkHeart').click()
    })
    await save('wkPrint', 'one')
    await page.evaluate(() => {
      $('wkHeart').click()
      $('wkTopics').firstElementChild.click()
      for (let i = 0; i < 36; i++) {
        $('wkHeart').click()
        $('wkAdvance').click()
      }
    })
  }
  for (let [width, height] of samples) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => {
      $('wkTopics').firstElementChild.click()
      $('wkPlaces').children[3].click()
    })
    if (snaps.includes(width)) await shot('home' + width)
    const summary = await page.evaluate(
      ({ width, height }) => {
        const issues = [],
          seen = new Set()
        const box = (el) => el.getBoundingClientRect()
        const desk = $('weekend'),
          places = $('wkPlaces'),
          tabs = $('wkTopics'),
          menu = $('menu')
        let controls = 0
        const issue = (reason, node, defect = 0) => {
          const label =
            node.id || node.className || node.dataset.way || node.textContent.trim().slice(0, 15)
          const key = reason + ' ' + label
          if (seen.has(key)) return
          seen.add(key)
          issues.push({
            width,
            height,
            reason,
            label,
            defect,
            key: places.querySelector('[aria-current="true"]').dataset.way,
          })
        }
        function check() {
          const bounds = box(desk)
          const current = places.querySelector('[aria-current="true"]'),
            active = tabs.querySelector('[aria-pressed="true"]')
          if (!current || !active) throw Error('Missing current stop')
          if (menu.scrollWidth > menu.clientWidth + 1)
            issue('wide panel', menu, menu.scrollWidth - menu.clientWidth)
          if (box(current).top < box(places).top - 2 || box(current).bottom > box(places).bottom + 2)
            issue('selection clipped', places)
          if (box(active).left < box(tabs).left - 2 || box(active).right > box(tabs).right + 2)
            issue('chapter clipped', tabs)
          const front = box($('wkPhoto')),
            frame = box($('wkCover'))
          if (front.width < frame.width - 0.5 || front.height < frame.height - 0.5)
            issue('holes in picture', $('wkPhoto'), [frame.width, frame.height, front.width, front.height])
          if (box(desk.querySelector('.wkTools')).bottom > box(desk.querySelector('.wkCaption')).top + 1)
            issue('headline overlap', $('wkHeadline'))
          for (const q of desk.querySelectorAll(
            'button, .wkLine, .wkLine b, p, #wkHeadline,#wkAct, .wkTravel, .wkRibbon,#wkIndex, #wkArrange',
          )) {
            if (!q.getClientRects().length) continue
            if (q.closest('#wkPlaces') && q.closest('button') !== current) continue
            const b = box(q)
            controls++
            if (!q.closest('#wkTopics') && (b.left < bounds.left - 0.8 || b.right > bounds.right + 0.8))
              issue('outside panel', q)
            if (q.scrollWidth > q.clientWidth + 2) issue('excess width', q, q.scrollWidth - q.clientWidth)
            if (q.scrollHeight > q.clientHeight + 2)
              issue('excess height', q, q.scrollHeight - q.clientHeight)
          }
        }
        for (let i = 0; i < 36; i++) {
          check()
          $('wkAdvance').click()
        }
        $('wkShelf').click()
        for (let i = 0; i < 36; i++) {
          check()
          $('wkAdvance').click()
        }
        return { controls, issues }
      },
      { width, height },
    )
    controls += summary.controls
    issues.push(...summary.issues)
    if (snaps.includes(width)) await shot('saved' + width)
  }
  assert.deepEqual(errors, [])
  console.log('checked', samples.length, 'devices', controls, 'controls', issues.length, 'issues', outputs)
  writeFileSync(out + '/result.json', JSON.stringify({ samples, issues, controls, outputs, errors }))
  if (issues.length) console.log(issues.slice(0, 9))
  assert(!issues.length)
} finally {
  await browser.close()
}
