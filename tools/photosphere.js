// Capture from the frozen live camera. Resume after cancellation and after
// actual JPEG + viewer downloads. Only the second page is a 2D viewer.
import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [root = 'dist', out = 'qa/shutterTest', mode = 'keys'] = process.argv.slice(2)
const touch = mode === 'touch'
fs.mkdirSync(out, { recursive: true })
const errors = []
const browser = await chromium.launch(launchOptions())
let page
try {
  page = await browser.newPage({
    acceptDownloads: true,
    hasTouch: touch,
    viewport: touch ? { width: 390, height: 816 } : { width: 1266, height: 779 },
  })
  page.setDefaultTimeout(365000)
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 500))
      console.error(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.error(e)
  })
  const site = await oneFile(page, root + '/index.html')
  const shot = async (name) => {
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
    console.log(name)
    assert.deepEqual(errors, [])
  }
  const hit = async (sel) => {
    console.log(touch ? 'tap' : 'click', sel)
    if (touch) await page.tap('#' + sel, { timeout: 9000 })
    else await page.click('#' + sel, { timeout: 9000 })
  }
  const key = (k) => page.keyboard.press(k)
  const wait = () =>
    page.waitForFunction(
      () =>
        document.querySelector('#studio').open &&
        document.querySelector('#studio').dataset.ready === 'true' &&
        !document.querySelector('#wholeSky').disabled,
    )
  const camera = () =>
    page.evaluate(() => {
      const { p, U, renderer } = check
      return {
        where: [p.x, p.y, p.z, p.mode, p.yaw, p.pitch, U.clock.value],
        eye: U.eye.value.toArray(),
        gl: renderer.getContext().getError(),
      }
    })
  const saved = async (id, path) => {
    const getting = page.waitForEvent('download', { timeout: id === 'takePhoto' ? 68000 : 10000 })
    await hit(id)
    const file = await getting
    await file.saveAs(out + '/' + path)
    const size = fs.statSync(out + '/' + path).size
    console.log(path, size, file.suggestedFilename())
    assert(size > 9100)
  }
  await page.goto(site.root + '?still&site=' + (touch ? '40' : '34'), { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('World ready')
  await key('Shift+P')
  await wait()
  await shot('original')
  const initial = await camera()
  assert.equal(initial.gl, 0)
  await page.selectOption('#emulsion', { index: touch ? 3 : 5 })
  await page.evaluate(() => {
    const input = document.getElementById('filmEV')
    input.value = '-.2'
    input.dispatchEvent(new Event('input'))
  })
  await wait()
  await shot('stock')
  const open = async () => {
    await (touch ? hit('wholeSky') : key('o'))
    await page.waitForSelector('#wideStudio[open][data-mode=setup]')
  }
  await open()
  await shot('setup')
  if (!touch) {
    await page.selectOption('#wideSize', '2048')
    await key('Enter')
    await page.waitForFunction(() => document.querySelector('#wideProgress').value >= 10)
    await shot('abort')
    await key('Escape')
    await page.waitForSelector('#wideStudio[data-mode=setup]')
    await key('Escape')
    await wait()
    await shot('cancelled')
    assert.deepEqual(initial, await camera())
    await open()
  }
  for (const width of touch ? [2048] : [4096, 5120]) {
    const tag = 'capture' + width
    await page.selectOption('#wideSize', String(width))
    await hit('wideStart')
    await page.waitForFunction(() => document.querySelector('#wideProgress').value >= 20)
    await shot('working' + width)
    await page.waitForSelector('#wideStudio[data-mode=ready] #wideLook canvas[data-sharp=yes]', {
      state: 'attached',
      timeout: 156000,
    })
    await page.waitForSelector('#wideLook canvas', { timeout: 8000 })
    await shot('ready' + width)
    assert.deepEqual(initial, await camera())
    const d0 = await page.textContent('#wideHeading')
    if (touch) {
      const b = await page.locator('#wideLook').boundingBox()
      const cdp = await page.context().newCDPSession(page)
      for (let i = 0; i < 14; i++)
        await cdp.send('Input.dispatchTouchEvent', {
          type: i === 0 ? 'touchStart' : i === 13 ? 'touchEnd' : 'touchMove',
          touchPoints:
            i === 13 ? [] : [{ x: b.x + 0.79 * b.width - i * b.width * 0.05, y: b.y + 0.44 * b.height }],
        })
      // Keep the emulated touch channel open through the button tests.
      // Closing that auxiliary channel can reset the tab's input device.
      await page.evaluate(() => {
        const events = ['pointerdown', 'touchstart', 'touchend', 'pointerup', 'click']
        for (const name of events)
          document.addEventListener(name, (e) => console.log('gesture', name, e.target.id), true)
      })
      page.on('console', (m) => {
        if (m.text().startsWith('gesture')) console.log(m.text())
      })
    } else {
      await key('Shift+ArrowRight')
      await key('ArrowDown')
      await key('=')
    }
    await page.waitForFunction((d) => document.querySelector('#wideHeading').textContent !== d, d0, {
      timeout: 5000,
    })
    await page.waitForSelector('#wideLook canvas[data-sharp=yes]', { timeout: 9000 })
    await shot('turn' + width)
    await hit('wideSpin')
    await page.waitForSelector('#wideSpin[aria-pressed=true]', { timeout: 7500 })
    await hit('wideSpin')
    await page.waitForSelector('#wideSpin[aria-pressed=false]', { timeout: 7500 })
    await page.waitForSelector('#wideLook canvas[data-sharp=yes]', { timeout: 9000 })
    const heading = await page.textContent('#wideHeading')
    await saved('wideJPG', tag + '.jpg')
    await saved('wideHTML', tag + '.html')
    const memory = JSON.parse(
      fs
        .readFileSync(out + '/' + tag + '.html', 'utf8')
        .split('<script id="memory" type="application/json">')[1]
        .split('</script>')[0],
    )
    assert.equal(memory.faces.length, 6)
    assert.equal(((Math.round((memory.yaw * 180) / Math.PI) % 360) + 360) % 360, parseInt(heading))
    console.log(heading, memory.pitch, memory.place)
    await hit('wideHome')
    await page.waitForFunction((d) => document.querySelector('#wideHeading').textContent === d, d0, {
      timeout: 5000,
    })
    await hit('wideBack')
    await wait()
    assert.deepEqual(initial, await camera())
    await shot('restored' + width)
    if (width === 4096) {
      await page.selectOption('#emulsion', { index: 0 })
      await wait()
      await open()
    }
  }
  await page.selectOption('#filmSize', '1280')
  await saved('takePhoto', 'standard.jpg')
  await wait()
  await hit('returnWorld')
  await page.waitForSelector('#studio', { state: 'hidden' })
  await page.evaluate(() => check.frame(performance.now()))
  await shot('outside')
  assert.equal((await camera()).gl, 0)
  assert.deepEqual(site.requests, [site.root])
  console.log('All captures passed')
} catch (error) {
  await page?.screenshot({ path: out + '/fault.jpg' }).catch(() => {})
  throw error
} finally {
  await browser.close()
}
