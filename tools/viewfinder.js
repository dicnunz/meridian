import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { pavement } from '../src/traffic.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/portraitUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = []
try {
  const page = await browser.newPage({
    viewport: { width: 1344, height: 810 },
    hasTouch: true,
    acceptDownloads: true,
  })
  page.setDefaultTimeout(420000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1240))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still&site=1')
  await page.waitForFunction(() => window.ready)
  const wait = async () => {
    await page.waitForFunction(
      () =>
        document.querySelector('#studio').dataset.ready === 'true' &&
        document.querySelector('#studio').open &&
        !document.querySelector('#takePhoto').disabled,
    )
    assert(!errors.length, errors.join('\n'))
  }
  const snap = async (name) => {
    await wait()
    const state = await page.evaluate(() => {
      const q = (s) => document.querySelector(s)
      const a = q('#contactPrint'),
        c = a.getContext('2d')
      const d = c.getImageData(0, 0, a.width, a.height).data
      let sum = 0,
        energy = 0,
        slope = 0,
        color = 0,
        n = 0,
        clip = 0
      for (let i = 4; i < d.length; i += 188) {
        const v = d[i + 1]
        sum += v
        energy += v * v
        slope += Math.abs(v - d[i - 3])
        color += Math.abs(d[i] - d[i + 1])
        if (v > 254) clip++
        n++
      }
      const { p, U } = check
      const panel = q('#cameraTools')
      return {
        size: [a.width, a.height],
        gray: sum / n,
        sd: Math.sqrt(energy / n - (sum / n) ** 2),
        slope: slope / n,
        color: color / n,
        clipped: clip / n,
        focus: q('#focusOut').textContent,
        lens: q('#focalOut').textContent,
        aperture: q('#stopOut').textContent,
        position: [p.x, p.y, p.z, p.now, p.yaw, p.pitch, U.clock.value],
        spill: panel.scrollWidth - panel.clientWidth,
        running: q('#photoStatus').textContent,
      }
    })
    console.log(name, JSON.stringify(state))
    assert(state.sd > 5 && state.gray > 6 && state.gray < 251)
    assert(state.spill <= 2)
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
    return state
  }
  const adjust = async (pairs) => {
    await page.evaluate((pairs) => {
      for (const [key, v] of Object.entries(pairs)) {
        const field = document.getElementById(key)
        if (field.tagName === 'SELECT') field.selectedIndex = v
        else if (typeof v === 'boolean') field.checked = v
        else field.value = v
        field.dispatchEvent(
          new Event(field.tagName === 'SELECT' || typeof v === 'boolean' ? 'change' : 'input', {
            bubbles: true,
          }),
        )
      }
    }, pairs)
    await wait()
  }
  const click = async (u, v) => {
    const b = await page.locator('#contactPrint').boundingBox()
    await page.mouse.click(b.x + b.width * u, b.y + b.height * v)
    await wait()
  }
  const save = async (name, w, h) => {
    const file = page.waitForEvent('download', { timeout: 300000 })
    await page.locator('#takePhoto').click()
    const item = await file
    assert(item.suggestedFilename().includes(w + 'x' + h))
    await item.saveAs(out + '/' + name + '.jpg')
    await wait()
    const s = fs.statSync(out + '/' + name + '.jpg').size
    assert(s > 23000)
    console.log(name, 'exported', s)
  }
  const time = 15.418
  const visitor =
    Array.from({ length: 12 }, (_, k) => pavement(0, -15, 19, -1, k, time)).find(
      (o) => o.seed === 151442,
    ) ||
    Array.from({ length: 12 }, (_, k) => pavement(0, -15, 19, 1, k, time)).find((o) => o.seed === 151442)
  await page.evaluate(
    ({ w, t }) => {
      const { landAt, frame, ground, settings, p } = check
      const a = w.angle + 0.167
      landAt(w.x + Math.sin(a) * 2.77, w.z + Math.cos(a) * 2.77, -a, -0.072)
      p.y = ground(p.x, p.z) + 1.539
      p.landing = false
      Object.assign(settings, { scale: '1', hour: 14.76, weather: 3, fov: 49 })
      frame(performance.now(), undefined, t)
    },
    { w: visitor, t: time },
  )
  await page.keyboard.press('Shift+p')
  const initial = await snap('composition')
  await click(0.514, 0.491)
  const subject = await snap('point')
  await adjust({
    focalLength: 536,
    fStop: 0,
    filmEV: 4 / 10,
    filmTemp: 6010,
    filmFormat: 4,
    filmSize: 0,
    filmGrid: true,
  })
  await click(0.506, 0.426)
  const pin = await snap('aperture')
  await adjust({ filmFocus: 1000, emulsion: 3 })
  const blurred = await snap('distance')
  assert(blurred.color < pin.color * 0.34)
  await click(0.5, 0.42)
  await adjust({ emulsion: 1, filmEV: 0.3, rollFilm: 2, filmGrain: true })
  const shot = await snap('color')
  await save('portrait', 1024, 1280)
  await page.locator('#studioReset').click()
  const restore = await snap('reset')
  assert.deepEqual(restore.position, initial.position)
  assert.deepEqual(initial.position, shot.position)
  await page.keyboard.press('Escape')
  await page.waitForFunction(() => !document.querySelector('#studio').open)
  await page.keyboard.press('i')
  const detail = await page.locator('#albumDetails').innerText()
  console.log(detail)
  assert(detail.includes('Your photograph'))
  await page.screenshot({ path: out + '/collection.jpg', quality: 94 })
  await page.keyboard.press('Escape')
  await page.evaluate(() => {
    const { frame, settings, visit, places } = check
    visit(places[0])
    Object.assign(settings, { weather: 0, hour: 16.54, fov: 64, scale: '.46' })
    frame(performance.now(), undefined, 100)
  })
  await page.keyboard.press('t')
  await page.locator('#composePhoto').click()
  await wait()
  await adjust({ filmFormat: 1, filmSize: 3, fStop: 4, filmTemp: 5800 })
  const wide = await snap('habitat')
  await save('wide4K', 3840, 2160)
  await page.keyboard.press('Escape')
  assert(!errors.length, errors.join('\n'))
  console.log('OK')
} finally {
  await browser.close()
}
