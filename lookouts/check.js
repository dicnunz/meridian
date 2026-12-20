// Test both the controls and the shipped document with WebGL disabled.
// --fixture uses the small map pictures to exercise extra viewport sizes.
import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { oneFile } from '../tools/isolated.js'
import { launchOptions } from '../tools/chromium.js'
import { assemble } from './assemble.js'
import { locations } from './locations.js'
const [file = 'Meridian-360.html', out = 'qa/lookoutUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const fixture = file === '--fixture'
const browser = await chromium.launch(launchOptions(['--disable-gpu', '--disable-webgl']))
const issues = [],
  errors = [],
  views = [],
  scenarios = []
const widths = [
  [1480, 832],
  [1024, 768],
  [844, 390],
  [390, 844],
  [320, 480],
  [540, 320],
  [360, 640],
  [720, 960],
  [850, 571],
  [1366, 650],
]
if (fixture)
  widths.push(
    [960, 540],
    [620, 390],
    [777, 437],
    [320, 568],
    [568, 320],
    [667, 375],
    [360, 780],
    [432, 760],
    [414, 896],
    [450, 410],
    [860, 388],
    [912, 444],
    [741, 550],
    [632, 450],
    [482, 520],
    [920, 520],
    [623, 628],
    [319, 612],
    [480, 660],
    [801, 600],
    [470, 610],
    [700, 480],
    [720, 440],
    [302, 351],
    [2480, 1350],
    [2000, 415],
    [800, 320],
    [650, 579],
    [599, 812],
    [810, 1080],
    [470, 430],
    [460, 660],
    [500, 540],
    [509, 841],
    [560, 542],
    [290, 672],
    [1120, 540],
    [1384, 630],
    [942, 646],
    [870, 610],
    [768, 540],
    [683, 550],
    [536, 415],
    [1080, 400],
  )
try {
  const page = await browser.newPage({
    viewport: { width: 1296, height: 729 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  page.setDefaultTimeout(150000)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 560))
  })
  let input = file
  if (fixture) {
    const shots = locations.map((v, i) => {
      const img = fs.readFileSync('assets/landmarks/' + (v.pin - 1) + '.webp').toString('base64')
      return {
        ...v,
        yaw: v.yaw ?? 1.57,
        pitch: v.pitch ?? 0.13,
        height: 10950 + i,
        preview: img,
        faces: Array(6).fill(img),
      }
    })
    input = out + '/patch.html'
    fs.writeFileSync(input, assemble(shots))
  }
  const local = await oneFile(page, input)
  const idle = () =>
    page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  async function sharp() {
    await idle()
    await page.waitForFunction(
      () =>
        document.querySelector('#status').hidden && document.querySelector('#box')?.dataset.sharp === 'yes',
    )
  }
  const photo = async (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
  const pixels = () =>
    page.evaluate(() => {
      const c = document.createElement('canvas')
      c.width = 42
      c.height = 32
      const ctx = c.getContext('2d')
      ctx.drawImage(document.querySelector('#box'), 0, 0, 42, 32)
      const data = ctx.getImageData(0, 0, 42, 32).data
      let hash = 5381,
        black = 0,
        mean = 0,
        peaks = 0
      for (let k = 0; k < data.length; k += 4) {
        const l = (data[k] + data[k + 1] * 2 + data[k + 2]) / 4
        if (l < 3) black++
        if (l > 253) peaks++
        mean += l / 1344
        hash = (Math.imul(33, hash) + Math.round(4 * l)) >>> 0
      }
      return { hash, black, peaks, mean }
    })
  await page.goto(local.root)
  await sharp()
  assert.equal(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2')), false)
  await photo('first')
  const first = await pixels()
  const sound = page.locator('#audio')
  assert.equal(await sound.getAttribute('data-state'), 'off')
  await sound.click()
  const hearing = () =>
    page.waitForFunction(() => document.querySelector('#audio').dataset.state === 'on', undefined, {
      timeout: 45000,
    })
  await hearing()
  let audible = 0
  for (const [i, v] of locations.entries()) {
    const start = Date.now()
    if (i < 9) await page.keyboard.press(String(i + 1))
    else await page.keyboard.press('PageDown')
    await page.waitForFunction((name) => document.getElementById('name').textContent === name, v.name)
    await sharp()
    assert.equal(await page.locator('#strip [aria-current=true]').getAttribute('aria-label'), v.name)
    await hearing()
    audible++
    const p = await pixels()
    console.log('Opened', v.name, p.hash, p.mean.toFixed(1), p.black, 'dark')
    assert(p.mean > 3 && p.black < 1344 * 0.3)
    views.push({ name: v.name, ms: Date.now() - start, ...p })
    if (!fixture) {
      await photo(v.slug)
      await page.keyboard.press('u')
      await sharp()
      await photo(v.slug + '-up')
      assert.notEqual((await pixels()).hash, p.hash)
    }
  }
  assert.equal(new Set(views.map((p) => p.hash)).size, locations.length)
  await page.keyboard.press('b')
  assert.equal(await sound.getAttribute('aria-pressed'), 'false')
  assert.equal(await sound.getAttribute('data-state'), 'off')
  await page.getByRole('button', { name: 'Next viewpoint' }).click()
  await sharp()
  assert.deepEqual(await pixels(), first)
  await page.mouse.move(460, 260)
  await page.mouse.down()
  await page.mouse.move(993, 539, { steps: 5 })
  await page.mouse.up()
  await sharp()
  assert.notEqual((await pixels()).hash, first.hash)
  await page.keyboard.press('Home')
  await sharp()
  assert.deepEqual(await pixels(), first)
  await page.mouse.wheel(0, -760)
  await sharp()
  assert.notEqual((await pixels()).hash, first.hash)
  await page.keyboard.press('u')
  await sharp()
  assert(await page.getByRole('button', { name: 'Look level' }).isVisible())
  await page.locator('#centre').click()
  await sharp()
  assert.deepEqual(await pixels(), first)
  await page.keyboard.press('ArrowLeft')
  await sharp()
  assert.notEqual((await pixels()).hash, first.hash)
  await page.keyboard.press('ArrowRight')
  await sharp()
  assert.deepEqual(await pixels(), first)
  await page.keyboard.press('h')
  assert(await page.locator('body').evaluate((el) => el.classList.contains('minimal')))
  await page.touchscreen.tap(351, 237)
  assert(!(await page.locator('body').evaluate((el) => el.classList.contains('minimal'))))
  const session = await page.context().newCDPSession(page)
  const touch = (type, points) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    })
  await touch('touchStart', [
    [290, 377],
    [475, 377],
  ])
  await touch('touchMove', [
    [224, 377],
    [560, 377],
  ])
  await touch('touchEnd', [])
  await sharp()
  assert.notEqual((await pixels()).hash, first.hash)
  await page.locator('#help').tap()
  assert(await page.locator('#instructions').isVisible())
  await photo('controls')
  await page.keyboard.press('Escape')
  assert(!(await page.locator('#instructions').isVisible()))
  await page.locator('#prev').tap()
  await sharp()
  assert.equal(await page.locator('#name').textContent(), locations.at(-1).name)
  await page.evaluate(() => document.body.classList.remove('dismissed'))
  for (const [index, [width, height]] of widths.entries()) {
    await page.setViewportSize({ width, height })
    await idle()
    const row = await page.evaluate(() => {
      const visible = ['.brand', '.caption', '.icons', '#course', '#lensTools', '#hint', 'nav']
      const parts = []
      const bad = []
      for (const target of visible) {
        const r = document.querySelector(target).getBoundingClientRect()
        if (!r.width || !r.height) continue
        if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5)
          bad.push([target, 'clipped'])
        for (const p of parts)
          if (
            Math.min(r.right, p.right) - Math.max(r.left, p.left) > 1 &&
            Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top) > 1
          )
            bad.push([p.target, target])
        parts.push({ target, ...r.toJSON() })
      }
      const rail = document.querySelector('#strip'),
        active = rail.querySelector('[aria-current="true"]')
      const button = active.getBoundingClientRect(),
        bounds = rail.getBoundingClientRect()
      if (bounds.width && (button.left < bounds.left - 2 || button.right > bounds.right + 2))
        bad.push(['selection', 'offscreen'])
      return { width: innerWidth, height: innerHeight, parts, bad }
    })
    scenarios.push(row)
    if (row.bad.length) {
      issues.push([width, height, row.bad])
      console.log('Check layout', width, height, row.bad)
    }
    if (index < 6 || row.bad.length) {
      await sharp()
      await photo('size-' + width + '-' + height)
    }
  }
  const result = { fixture, audible, views, errors, issues, scenarios, requests: local.requests.length }
  fs.writeFileSync(out + '/results.json', JSON.stringify(result, null, 2))
  console.log(
    'Checked',
    views.length,
    'views and',
    scenarios.length,
    'sizes.',
    issues.length,
    'layout issues,',
    errors.length,
    'script errors.',
  )
  assert.deepEqual(local.requests, [local.root])
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
