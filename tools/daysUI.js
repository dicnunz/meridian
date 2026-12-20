import { strict as assert } from 'node:assert'
import { statSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { bell } from '../src/bell/survey.js'
await excursion('days', async ({ page, key, shot, click, out, options }) => {
  const loose = options.includes('loose')
  const size = (width, height) => page.setViewportSize({ width, height })
  async function arrive() {
    return page.evaluate(({ x, z }) => {
      const { p, move, frame } = check
      for (let i = 0; i < 42; i++) move(1 / 60)
      frame(performance.now(), undefined, p.now + 0.28)
      const $ = (v) => document.getElementById(v)
      return [
        (p.x - x).toFixed(3),
        (p.z - z).toFixed(3),
        p.y.toFixed(3),
        $('elevator').hidden ? '' : $('liftlabel').textContent,
        $('place').textContent,
      ]
    }, bell)
  }
  const tally = () => page.locator('#dayTally').innerText()
  const select = async (i) => {
    await page
      .locator('#dayTopics button')
      .nth(Math.floor(i / 6))
      .click()
    await page
      .locator('#dayList button')
      .nth(i % 6)
      .click()
  }
  async function view(name) {
    const info = await page.evaluate(() => {
      const $ = (v) => document.getElementById(v)
      const root = $('days'),
        parent = $('menu')
      const oversize = [...root.querySelectorAll('button')]
        .filter(
          (a) => a.getClientRects().length && (a.scrollWidth > a.clientWidth + 1 || a.clientWidth < 12),
        )
        .map((a) => a.id || a.textContent)
      return {
        over: parent.scrollHeight - parent.clientHeight,
        oversize,
        scroll: parent.scrollTop,
        stamp: $('dayTally').innerText,
        button: $('dayName').innerText,
      }
    })
    if (name) await shot(name, info)
    if (!loose) {
      assert.deepEqual(info.oversize, [])
      assert(info.over < 10, 'Vertical scroll at ' + name + ' ' + info.over)
    }
  }
  await page.evaluate(() => {
    const { p, frame } = check
    document.getElementById('hud').hidden = false
    frame(performance.now(), undefined, p.now + 0.3)
  })
  await shot('guideStart')
  await key('5')
  await page.waitForFunction(() => document.getElementById('menu').open)
  await view('open')
  assert.equal(await tally(), '0 / 30')
  await key('ArrowRight')
  await key('ArrowDown')
  assert.equal(await page.locator('#dayName').innerText(), 'Giant chess')
  await click('dayPin')
  assert.match(await page.locator('#bearing').innerText(), /Giant chess/)
  await click('cityBtn')
  await click('dayMap')
  assert.match(await page.locator('#selected').innerText(), /Giant chess/)
  await shot('toMap')
  await click('cityMap')
  await click('dayBook')
  await view('empty')
  await click('dayBack')
  for (let i = 0; i < 30; i++) {
    await select(i)
    const name = await page.locator('#dayName').innerText()
    await view(i === 3 || i === 12 || i === 18 || i === 24 || i === 27 ? 'card' + i : '')
    await click('dayVisit')
    const status = await arrive()
    if (!options.includes('fast')) await shot('spot' + i, { name, status })
    await key('5')
    const count = await tally()
    console.log(i, name, JSON.stringify(status), count)
    if (!loose) {
      assert.equal(count, i + 1 + ' / 30')
      if (i !== 23) assert(status[3], name)
      if (i >= 28) assert.equal(status[3], 'Play the sky organ')
      if (i >= 24 && i < 27) assert.equal(status[3], name)
      if (i === 27) assert.equal(status[3], 'Restore Meadowgold')
      if (i === 4) assert.equal(status[3], 'Dawn express')
    }
  }
  await view('last')
  await click('dayBook')
  await view('full')
  const download = page.waitForEvent('download', { timeout: 40000 })
  await click('dayCollect')
  await (await download).saveAs(out + '/passport.jpg')
  assert(statSync(out + '/passport.jpg').size > 200000)
  if (!loose) assert.equal(await page.locator('#dayMarks button.embossed').count(), 30)
  for (let [width, height] of [
    [1024, 710],
    [852, 647],
    [844, 390],
    [667, 375],
    [430, 932],
    [370, 740],
    [320, 568],
  ]) {
    await size(width, height)
    await view('stamps' + width)
    await click('dayBack')
    await select(width % 2 === 0 ? 3 : 20)
    await view('v' + width)
    await click('dayBook')
  }
  await click('dayBack')
  await key('5')
  assert(!(await page.locator('#menu').isVisible()))
})
