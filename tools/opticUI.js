import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
await excursion('opticUI', async ({ page, key, click, shot, options, out }) => {
  const clashes = []
  const size = (width, height) => page.setViewportSize({ width, height })
  const frame = async (name, steps = 0) => {
    const details = await page.evaluate((steps) => {
      const { p, frame, move } = check
      for (let i = 0; i < steps; i++) move(1 / 60)
      frame(performance.now(), undefined, p.now + 0.017)
      const s = p.pastime?.state
      const id = (k) => document.getElementById('opt' + k)
      let issue = []
      if (s) {
        let items = ['Targets', 'Leave', 'Name', 'Atlas', 'Info']
        if (s.mode === 'live')
          items.push(
            'Stats',
            'Adjust',
            'Challenge',
            'Shoot',
            'Guide',
            'Brief',
            'Advice',
            'Frame',
            'Align',
            'Score',
          )
        else items.push('Review', 'Frame')
        const boxes = items.map((k) => [k, id(k)?.getBoundingClientRect()]).filter(([k, b]) => b?.width)
        for (let [i, [k, b]] of boxes.entries()) {
          if (b.top < -0.1 || b.bottom > innerHeight + 0.1 || b.left < -0.1 || b.right > innerWidth + 0.1)
            issue.push('overflow ' + k)
          for (let [j, c] of boxes.slice(i + 1))
            if (
              b.top < c.bottom - 0.5 &&
              b.bottom > c.top + 0.5 &&
              b.left < c.right - 0.5 &&
              b.right > c.left + 0.5
            )
              issue.push(k + ' vs ' + j)
        }
      }
      return {
        prompt: document.getElementById('liftlabel')?.textContent,
        index: s?.index,
        mode: s?.mode,
        modal: s?.modal,
        score: s?.score?.score,
        master: s?.score?.master,
        sum: s?.standing?.complete,
        special: s?.standing?.master,
        sensor: s?.sensor,
        x: s?.current?.x,
        zoom: s?.current?.zoom,
        width: innerWidth,
        height: innerHeight,
        issue,
      }
    }, steps)
    if (name) await shot(name, details)
    if (details.issue.length) {
      console.warn('layout', name, details.issue)
      clashes.push(name)
    }
    return details
  }
  async function range(k, v) {
    await page.locator('#op' + k).evaluate((el, v) => {
      el.value = String(v)
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
    }, v)
  }
  async function image(id, name) {
    const pending = page.waitForEvent('download')
    await click(id)
    const d = await pending,
      path = out + '/' + name + '.jpg'
    await d.saveAs(path)
    const data = readFileSync(path)
    assert(data.length > 68000)
    assert(data.subarray(0, 640).includes('Solar System Scope'))
    console.log('download', name, data.length)
  }
  await page.evaluate(({ x, z }) => {
    const { p, settings, landAt, move } = check
    document.getElementById('hud').hidden = false
    Object.assign(settings, { weather: 0, scale: '1', hour: 13.51, fov: 64 })
    landAt(x + 451.69, z - 130.026, 0, 0.083)
    for (let i = 0; i < 20; i++) move(0.016)
  }, bell)
  const start = await frame('tripod')
  assert(/telescope/i.test(start.prompt))
  await key('b')
  await key('x')
  await frame()
  await frame()
  const home = await frame('earth')
  assert.equal(home.index, 2)
  await click('optVariant')
  assert((await frame('syzygy')).master)
  await click('optAlign')
  await key('Space')
  assert.equal((await frame('record', 21)).mode, 'review')
  await image('optImage', 'orb')
  await image('optPrint', 'mount')
  await key('Escape')
  await key('6')
  await key('f')
  await frame('saturn')
  await page.mouse.move(590, 370)
  await page.mouse.down()
  await page.mouse.move(691, 340)
  await page.mouse.up()
  await page.mouse.wheel(0, -267)
  const zoomed = await frame('zoom')
  assert(zoomed.x > 0.09 && zoomed.zoom > 1.09)
  await key('f')
  await range('angle', 4)
  assert((await frame('division')).master)
  await click('optShoot')
  await frame('plate', 21)
  await key('g')
  await frame('album')
  await click('optDismiss')
  await click('optRetry')
  await key('i')
  await frame('help')
  await key('Escape')
  for (const [k, w, h] of [
    ['portrait', 390, 844],
    ['small', 320, 640],
    ['compact', 568, 320],
    ['land', 844, 390],
    ['screen', 1280, 720],
    ['display', 1920, 1080],
    ['tablet', 768, 1024],
    ['laptop', 1024, 768],
    ['old', 800, 600],
  ]) {
    await size(w, h)
    await frame(k, 22)
    if (['portrait', 'small', 'compact', 'land'].includes(k)) {
      await click('optShoot')
      await frame(k + 'proof', 21)
      await click('optAtlas')
      await frame(k + 'book')
      await click('optDismiss')
      await click('optNext')
    }
  }
  if (options.includes('widths')) {
    const widths = [
      [320, 568],
      [375, 667],
      [414, 896],
      [430, 932],
      [540, 720],
      [640, 960],
      [768, 1024],
      [1024, 1366],
      [640, 360],
      [667, 375],
      [740, 360],
      [780, 420],
      [920, 414],
      [1024, 540],
      [875, 566],
      [1080, 720],
      [1280, 800],
      [1440, 900],
      [1600, 900],
      [1918, 978],
      [2304, 1440],
      [2024, 702],
      [2560, 1080],
    ]
    for (let [w, h] of widths) {
      await size(w, h)
      const issues = await page.evaluate(() => {
        const errors = []
        const go = (k) => document.getElementById('opt' + k)
        for (let i = 0; i < 8; i++) {
          check.p.pastime.press('Digit' + (i + 1))
          const list = [
            'Name',
            'Targets',
            'Info',
            'Stats',
            'Challenge',
            'Frame',
            'Advice',
            'Guide',
            'Adjust',
            'Capture',
            'Brief',
          ]
          let boxes = list.map((k) => [k, go(k).getBoundingClientRect()]).filter(([k, b]) => b.width > 0)
          for (let [j, [k, a]] of boxes.entries()) {
            if (a.left < -0.5 || a.top < -0.5 || a.right > innerWidth + 0.5 || a.bottom > innerHeight + 0.5)
              errors.push(k + ' overflow')
            for (let [p, b] of boxes.slice(j + 1))
              if (
                a.left < b.right - 0.5 &&
                a.right > b.left + 0.5 &&
                a.top < b.bottom - 0.5 &&
                a.bottom > b.top + 0.5
              )
                errors.push(k + '/' + p)
          }
        }
        return Array.from(new Set(errors))
      })
      if (issues.length) clashes.push(w + 'x' + h + ' ' + issues.join(' '))
    }
    console.log('checks', widths.length * 8, 'overlaps', clashes)
  }
  await size(1280, 820)
  await key('9')
  assert.notEqual((await frame('locked')).index, 8)
  for (let i = 0; i < 8; i++) {
    await key('' + (i + 1))
    await key('f')
    if ([1, 4].includes(i)) await key('v')
    if (i === 0) await range('phase', 90)
    if (i === 3) await range('angle', -41)
    if (i === 6) {
      await range('angle', 46)
      await range('phase', 26)
    }
    if (i === 7) await range('phase', 118)
    const result = await frame('award' + i)
    assert(result.master && result.score === 100)
    await key('Space')
    await frame('', 24)
  }
  await key('9')
  assert.equal((await frame('sun')).index, 8)
  await key('Space')
  const complete = await frame('success', 22)
  assert.equal(complete.special, 8)
  await key('g')
  await frame('collection')
  await image('optSet', 'poster')
  await page.locator('#optNegatives button').nth(2).click()
  assert.equal((await frame('saved')).mode, 'review')
  await key('x')
  assert.equal((await frame('out')).mode, undefined)
  await page.evaluate(({ x, z }) => {
    const { landAt, move } = check
    const a = -2.749
    landAt(x + 459 + 19.722 + Math.sin(a) * 3.84, z - 138 + 70.888 + Math.cos(a) * 3.84, -a, -0.251)
    for (let i = 0; i < 16; i++) move(0.016)
  }, bell)
  assert(/Venus/i.test((await frame('path')).prompt))
  await key('x')
  const check = await frame('venus', 26)
  assert.equal(check.sum, 8)
  assert.equal(check.index, 1)
  await key('x')
  assert.deepEqual(clashes, [])
})
