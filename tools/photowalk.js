// Repeat a set of real Photo mode exports at known viewpoints. Use the
// inspection clock to hold the scene while working the normal camera UI.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { chromium } from 'playwright'
import { locations } from '../lookouts/locations.js'
import { oneFile } from './isolated.js'
import { launchOptions } from './chromium.js'

const [root = 'dist', directory = 'qa/photowalk', ...stops] = process.argv.slice(2)
const series = ['dawn', 'court', 'ridge', 'parade', 'sunwheel', 'watch', 'citrine', 'flight']
const selected = (stops.length ? stops : series).map((key) => {
  const view = locations.find((item) => item.slug === key)
  assert(view, key)
  return view
})
const errors = [],
  photographs = []
const source = root + '/index.html'
const hash = (data) => createHash('sha256').update(data).digest('hex')
const build = hash(fs.readFileSync(source))
const browser = await chromium.launch(launchOptions())
fs.mkdirSync(directory, { recursive: true })
let page
try {
  page = await browser.newPage({ viewport: { width: 1024, height: 576 }, acceptDownloads: true })
  page.setDefaultTimeout(370000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 420))
  })
  const local = await oneFile(page, source)
  await page.goto(local.root + '?still&site=34', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('Game', build)
  const ready = () =>
    page.waitForFunction(
      () => {
        const studio = document.getElementById('studio')
        return (
          studio.open && studio.dataset.ready === 'true' && !document.getElementById('takePhoto').disabled
        )
      },
      null,
      { timeout: 105000 },
    )
  const camera = () =>
    page.evaluate(() => {
      const { p, U, renderer } = window.check
      const gl = renderer.getContext()
      return {
        eye: U.eye.value.toArray(),
        pose: [p.x, p.y, p.z, p.yaw, p.pitch, p.zoom, p.mode],
        error: gl.getError(),
        lost: gl.isContextLost(),
      }
    })
  for (const target of selected) {
    const start = Date.now()
    await page.evaluate((loc) => {
      const { settings, stand, frame } = window.check
      stand(loc)
      const angle = (loc.angle * Math.PI) / 360
      // The reference angle is horizontal. The camera's view angle is vertical.
      settings.fov = (360 / Math.PI) * Math.atan(Math.tan(angle) / (innerWidth / innerHeight))
      settings.scale = '1'
      settings.lamp = false
      frame(performance.now(), undefined, loc.time)
    }, target)
    const before = await camera()
    assert(!before.error && !before.lost)
    await page.keyboard.press('Shift+P')
    await ready()
    await page.locator('#fStop').fill('11')
    await ready()
    await page.selectOption('#filmSize', '3840')
    assert.match(await page.innerText('#stopOut'), /deep focus/i)
    const expected = await page.innerText('#filmCounter')
    const lens = await page.innerText('#focalOut')
    const file = page.waitForEvent('download', { timeout: 128000 })
    await page.locator('#takePhoto').click()
    const item = await file
    assert.match(item.suggestedFilename(), /^Meridian-3840x2160-\d+\.jpg$/)
    const path = directory + '/' + target.slug + '.jpg'
    await item.saveAs(path)
    await ready()
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.getElementById('studio').open)
    const after = await camera()
    const data = fs.readFileSync(path)
    assert.equal(data.readUInt16BE(0), 0xffd8)
    assert(data.includes(Buffer.from('Exif\x00\x00')))
    assert(data.length > 125000 && data.readUInt16BE(data.length - 2) === 0xffd9)
    assert(!after.error && !after.lost)
    assert.deepEqual(after.pose, before.pose)
    assert.deepEqual(errors, [])
    const record = {
      view: target.slug,
      name: target.name,
      lens,
      expected,
      bytes: data.length,
      sha256: hash(data),
      ms: Date.now() - start,
    }
    photographs.push(record)
    console.log(record.view, lens, expected, data.length, record.ms + ' ms')
  }
  await page.keyboard.press('i')
  await page.waitForSelector('#album')
  assert.match(await page.innerText('#albumDetails'), /Your photograph/i)
  await page.screenshot({ path: directory + '/album.jpg', quality: 93 })
  assert.deepEqual(errors, [])
  console.log(photographs.length, 'camera exports, lens tags and returns to play passed')
} catch (e) {
  console.error(errors)
  await page?.screenshot({ path: directory + '/fault.jpg', timeout: 9000 }).catch(() => {})
  throw e
} finally {
  fs.writeFileSync(
    directory + '/results.json',
    JSON.stringify({ build, errors, photographs }, null, 2) + '\n',
  )
  await browser.close()
}
