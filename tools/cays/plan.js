import assert from 'node:assert/strict'
import { canalVisit } from './walk.js'
import {
  sheetCentre as centre,
  sheetScale,
  landingSpots,
  bookOfNames,
  blocks,
} from '../../src/cays/directory.js'
import { pin, harbour } from '../../src/cays/book.js'
import { C, L } from '../../src/land.js'
await canalVisit('pilot-chart', async ({ page, snap, touch, shot, use, config, tap }) => {
  const open = () => tap('atlasBtn', 'm')
  const ferry = () => page.locator('#seaLayers [data-sheet=ferries]').click()
  const sights = () => page.locator('#seaLayers [data-sheet=sights]').click()
  const streets = () => page.locator('#seaLayers [data-sheet=streets]').click()
  const go = async (q, at = centre, k = sheetScale) => {
    const b = await page.locator('#map').boundingBox()
    const x = b.x + b.width * (0.5 + ((q.x - at.x) * k) / C)
    const y = b.y + b.height * (0.5 + ((q.z - at.z) * k) / L)
    if (touch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    const text = await page.textContent('#selected')
    if (!text.includes(q.name)) await shot('miss' + q.name, { x, y, q, text })
    assert(text.includes(q.name), JSON.stringify({ wanted: q.name, x, y, text }))
    if (q.ferry != null) assert.match(await page.textContent('#survey'), new RegExp(q.kind))
  }
  const inside = async (q, n) => {
    await tap('travel')
    const v = await snap(n, 24)
    assert(Math.hypot(v.x - q.x, v.z - q.z) < 0.27)
    assert(v.mode === 'walk' && !v.wall)
    return v
  }
  await config({ scale: '.76', hour: 15.84 })
  await page.evaluate(() => (document.getElementById('hud').hidden = false))
  await open()
  const main = page.locator('#destinations button').nth(40)
  assert.match(await main.textContent(), /Lantern Islands/)
  await main.click()
  const { marks } = bookOfNames()
  const button = page.locator('#seaLayers [aria-pressed=true]')
  for (const [w, h] of [
    [1410, 824],
    [390, 844],
    [568, 320],
    [320, 568],
  ]) {
    await page.setViewportSize({ width: w, height: h })
    await main.click()
    assert.equal(await button.textContent(), 'Sights')
    await shot('sea' + w)
    for (let j of [0, 1, 2, 3, 4, 5, 6, 7, 11, 13, 14]) await go(marks[j])
    await ferry()
    assert.equal(await button.textContent(), 'Ferries')
    await shot('lines' + w)
    for (let v of landingSpots) await go(v)
    await sights()
    await go(marks[0])
    await streets()
    assert.equal(await button.textContent(), 'Streets')
    await shot('street' + w)
    for (let id of [17, 12, 16])
      await go(
        blocks.find((v) => v.isle === id),
        marks[0],
        159,
      )
    await tap('zoomOut')
    await go(
      blocks.find((v) => v.isle === 18),
      marks[0],
      79.5,
    )
  }
  await page.setViewportSize({ width: 1112, height: 676 })
  await main.click()
  await inside(pin(), 'arrival')
  await open()
  await go(marks[1])
  const light = await inside(marks[1], 'tower')
  assert.match(light.prompt, /Climb/)
  await use()
  assert.equal((await snap('look', 28)).act, 'watch')
  await tap('pkEnd', 'x')
  await open()
  await ferry()
  await go(landingSpots[1])
  const q = await inside(landingSpots[1], 'red')
  assert.equal(q.prompt, 'Board Island Line')
  await use()
  assert.equal((await snap('aboard', 13)).act, 'ferry')
  await tap('pkStops', 'g')
  const space = await page.evaluate(() => {
    const r = (id) => document.getElementById(id).getBoundingClientRect()
    return r('fcPorts').top - r('seaStopCall').bottom
  })
  assert(space > 1)
  await shot('choose')
  await tap('pkTransfer', 't')
  await tap('pkStops', 'g')
  await shot('blue')
  await tap('pkJump0')
  await snap('freight', 18)
  await tap('pkEnd', 'x')
  assert.equal((await snap('disembark', 7)).place, 'Long Wharf · Blue Line')
  await open()
  await go(marks[2])
  await inside(marks[2], 'docks')
  await open()
  await go(marks[5])
  await inside(marks[5], 'landing')
  console.log('port', harbour, 'planned map stops', 4 * (11 + 11 + 4))
})
