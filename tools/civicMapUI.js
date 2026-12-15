import { strict as assert } from 'node:assert'
import { writeFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
import { platforms } from '../src/borough/line.js'
import { step } from '../src/borough/axis.js'
await excursion('civicMap', async ({ page, out, click, key, shot, options, report }) => {
  const loose = options.includes('loose')
  const size = (width, height) => page.setViewportSize({ width, height })
  const layer = async (name) => page.locator('#cityLayers [data-layer=' + name + ']').click()
  const map = page.locator('#map')
  const selected = () => page.locator('#selected').innerText()
  const position = async (u, z, mx = -185, mz = 0, zoom = 37.35) => {
    const box = await map.boundingBox()
    const x = box.x + box.width * (0.5 + ((u - mx) * zoom) / (Math.PI * 30000))
    const y = box.y + box.height * (0.5 + ((z - mz) * zoom) / 100000)
    await page.mouse.click(x, y)
  }
  async function view(name, detail = true) {
    const info = await page.evaluate(() => {
      const $ = (id) => document.getElementById(id)
      const r = $('map').getBoundingClientRect()
      const bar = $('cityLayers').getBoundingClientRect()
      const bad = [...$('atlas').querySelectorAll('button')]
        .filter(
          (a) => a.getClientRects().length > 0 && (a.scrollWidth > a.clientWidth + 1 || a.clientWidth < 8),
        )
        .map((a) => a.id || a.textContent)
      return {
        chosen: $('selected').innerText,
        detail: $('survey').innerText,
        mode: $('cityLayers').querySelector('[aria-pressed=true]').dataset.layer,
        screen: Math.round(r.width),
        bar: Math.round(bar.left - r.left),
        bad,
      }
    })
    await shot(name, info)
    if (!loose) {
      assert.deepEqual(info.bad, [])
      assert(info.bar >= 0)
    }
    if (detail) {
      const p = await map.evaluate((el) => el.toDataURL('image/png').split(',')[1])
      writeFileSync(out + '/' + name + '.png', Buffer.from(p, 'base64'))
    }
  }
  await size(1460, 950)
  await key('m')
  assert.equal(await page.locator('#destinations button').count(), 39)
  await click('citySpot')
  await view('overview')
  await position(451.69, -130.026)
  await view('telescope')
  if (!loose) assert.match(await selected(), /Optical relay/)
  await click('cityMap')
  if (!loose) assert.equal(await page.locator('#dayName').innerText(), 'Optical relay')
  await click('dayMap')
  await view('science')
  await click('citySpot')
  await layer('transit')
  await view('line')
  for (let s of platforms) {
    const [x, z] = step(s.p, s.v, -8.028, 2.459)
    await position(x, z, -484, 0, 57.3)
    const result = await selected()
    console.log('stop', s.index, s.name, result, await page.locator('#survey').innerText())
    if (!loose) assert(result.includes(s.name))
  }
  await click('citySpot')
  await layer('shops')
  await view('central')
  await position(80.209, 54.788, 2.41, 26.35, 228)
  await view('doors')
  if (!loose) assert.match(await selected(), /Chapter Nine/)
  await click('findChoice')
  await view('street')
  await click('zoomIn')
  await view('address')
  await click('citySpot')
  await layer('cars')
  await view('rental')
  await click('zoomIn')
  await view('parked')
  await click('citySpot')
  await click('travel')
  let q = await page.evaluate(() => ({ x: check.p.x, z: check.p.z }))
  assert(Math.abs(q.x - bell.x - 2.41) < 0.1)
  assert(Math.abs(q.z - bell.z - 26.35) < 0.1)
  await key('m')
  await view('here')
  await click('zoomIn')
  await view('exchange')
  await click('zoomIn')
  await click('zoomIn')
  await click('zoomIn')
  await view('palm')
  assert(await page.isDisabled('#zoomIn'))
  await click('citySpot')
  for (let [w, h] of [
    [1152, 660],
    [866, 430],
    [675, 390],
    [421, 920],
    [390, 698],
    [320, 554],
  ]) {
    await size(w, h)
    await view('mobile' + w, false)
  }
  await size(1240, 720)
  const strokes = await page.evaluate(async () => {
    const c = document.getElementById('map')
    const b = c.getBoundingClientRect(),
      x = b.left + b.width * 0.49,
      y = b.top + b.height * 0.54
    const times = []
    const run = (i) => {
      const t = performance.now()
      c.dispatchEvent(new WheelEvent('wheel', { deltaY: i, clientX: x, clientY: y }))
      times.push(performance.now() - t)
    }
    for (let i = 0; i < 152; i++) {
      run(i % 38 < 19 ? -43.67 : 43.67)
      if (i % 6 === 0) await new Promise(requestAnimationFrame)
    }
    return times.sort((a, b) => a - b).filter((_, i) => [0, 76, 135, 148, 151].includes(i))
  })
  console.log('Wheel events · dispatch only', strokes)
  await view('again')
  assert.deepEqual(report.errors, [])
})
