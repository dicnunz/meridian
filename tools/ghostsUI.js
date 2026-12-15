import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { commissions } from '../src/borough/signshop/register.js'
await excursion('ghostsUI', async ({ page, click, key, shot, out, options }) => {
  const all = options.includes('all')
  const loose = options.includes('survey')
  const $ = (id) => page.locator('#' + id)
  const size = (width, height) => page.setViewportSize({ width, height })
  const text = (id) => $(id).innerText()
  page.setDefaultTimeout(80000)
  async function view(label, steps = 0, expected = null) {
    const result = await page.evaluate(
      ({ steps }) => {
        const { frame, p, move, settings } = check
        const $ = (id) => document.getElementById(id)
        if (steps > 0) {
          for (let j = 0; j < steps; j++) move(1 / 60)
          frame(performance.now(), undefined, p.now + 0.041)
        }
        const test = $('menu').open ? $('menu') : $('pastime')
        const cuts = [...test.querySelectorAll('button')]
          .filter((el) => {
            if (!el.getClientRects().length) return false
            const r = el.getBoundingClientRect()
            return (
              r.x < -0.44 ||
              r.right > innerWidth + 0.44 ||
              el.scrollWidth > el.clientWidth + 1 ||
              (test === $('pastime') && (r.y < 0 || r.bottom > innerHeight))
            )
          })
          .map((e) => e.id || e.textContent)
        return {
          cuts,
          i: p.pastime?.mural?.i,
          score: parseInt($('gsScore')?.innerText),
          text: $('menu').open ? $('gsEdition')?.innerText : $('liftlabel').innerText,
          width: innerWidth,
          height: innerHeight,
          overlay: test.scrollHeight - test.clientHeight,
        }
      },
      { steps },
    )
    if (label) await shot(label, result)
    if (!loose) assert.deepEqual(result.cuts, [], label)
    if (expected !== null) assert.equal(result.i, expected)
    return result
  }
  const pick = async (i) => {
    await page.locator('#gsList button').nth(i).click()
    assert.equal(await text('gsName'), commissions[i][5])
  }
  const image = async (filename, width, height) => {
    const ready = page.waitForEvent('download', { timeout: 45000 })
    await click('gsSave')
    const job = await ready
    const file = out + '/' + filename + '.png'
    await job.saveAs(file)
    const data = readFileSync(file)
    assert.match(job.suggestedFilename(), /\.png$/)
    assert.equal(data.readUInt32BE(16), width)
    assert.equal(data.readUInt32BE(20), height)
    console.log(job.suggestedFilename(), data.length)
  }
  await page.evaluate(() => {
    document.getElementById('hud').hidden = false
    Object.assign(check.settings, { hour: 10.68, scale: '.94', weather: 0, fov: 61 })
  })
  await key('5')
  await view('cityBook')
  await click('gsOpen')
  await view('all')
  await key('ArrowDown')
  await key('ArrowRight')
  assert.equal(await text('gsName'), 'Saffron')
  await click('gsSet')
  assert.match(await text('bearing'), /Saffron/)
  await key('6')
  assert(await $('gsList').isVisible())
  await pick(0)
  await click('gsGo')
  const street = await view('street', 34)
  assert.match(street.text, /Meadowgold/)
  await key('x')
  await view('rising', 32, 0)
  await view('before', 56, 0)
  const r = await $('gsCradle').boundingBox()
  const { mouse } = page
  await mouse.move(r.x + r.width * 0.09, r.y + 2)
  await mouse.down()
  for (let j = 0; j < 3; j++)
    await mouse.move(r.x + r.width * (0.09 + j * 0.185), r.y + (j % 2 ? 2 : r.height - 2), { steps: 17 })
  await mouse.up()
  const half = await view('roller', 2, 0)
  assert(half.score > 23 && half.score < 78)
  await key('x')
  await view('stopped', 9)
  await click('elevator')
  const later = await view('resume', 88, 0)
  assert.equal(half.score, later.score)
  await page.keyboard.down('Space')
  await page.keyboard.down('ArrowRight')
  await view('keys', 79, 0)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.up('Space')
  await key('r')
  await view('sweeping', 238, 0)
  const done = await view('after', 420, 0)
  assert.equal(done.score, 100)
  await click('gsPrize')
  await view('print')
  await page.locator('#gsSizes button').nth(1).click()
  await $('gsMemo').fill('From the top of the world')
  await page.locator('#gsSwatches button').nth(3).click()
  await view('postcard')
  await image('card', 2560, 3200)
  await page.locator('#gsSizes button').nth(0).click()
  await image('full', 2560, 2560)
  await click('gsBack')
  await view('earned')
  await size(390, 844)
  await view('phone')
  await click('gsMake')
  await view('pressPhone')
  await click('gsBack')
  await pick(1)
  await click('gsGo')
  await view('streetPhone', 4)
  await click('elevator')
  await view('blankPhone', 85, 1)
  const pad = await $('gsCradle').boundingBox()
  if (options.includes('fine')) await mouse.click(pad.x + pad.width / 2, pad.y + pad.height / 2)
  else await page.touchscreen.tap(pad.x + pad.width / 2, pad.y + pad.height / 2)
  assert((await view('dab', 2, 1)).score > 0)
  await click('gsSweep')
  await view('rolling', 445, 1)
  assert.equal((await view('finishedPhone', 256, 1)).score, 100)
  await size(844, 390)
  await view('wide', 2, 1)
  await click('gsRetrace')
  await view('again', 11, 1)
  await click('gsSweep')
  await view('more', 98, 1)
  await click('gsStop')
  await size(1076, 714)
  await key('6')
  assert.match(await text('gsEdition'), /2 \/ 16/)
  await size(320, 568)
  await view('short')
  await click('gsGuide')
  await view('daySmall')
  await click('gsOpen')
  await size(1280, 744)
  if (!all) return
  for (let i = 2; i < 16; i++) {
    await page.evaluate((k) => {
      Object.assign(check.settings, {
        hour: k % 2 ? 15.332 : k % 4 ? 21.351 : 10.027,
        weather: k % 6 === 0 ? 3 : 0,
      })
    }, i)
    await pick(i)
    await click('gsGo')
    const outside = await view('local' + i, 9)
    console.log(i, outside.text)
    await click('elevator')
    await view('blank' + i, 69, i)
    await key('r')
    const prize = await view('finished' + i, 725, i)
    assert.equal(prize.score, 100)
    await click('gsReturn')
    await key('6')
    assert.equal(await text('gsEdition'), i + 1 + ' / 16 restored')
  }
  await view('whole')
  await click('gsMake')
  await page.locator('#gsSizes button').nth(2).click()
  await page.locator('#gsSwatches button').nth(0).click()
  await view('series')
  await image('series', 3200, 4000)
})
