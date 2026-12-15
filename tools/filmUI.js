import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { excursion } from './shops/outing.js'
import { cameraBodies, filmNames } from '../src/filmstock.js'
const store = 405504
await excursion('filmUI', async ({ page, key, click, get, inspect, shot, out }) => {
  const focus = async () => {
    await page.waitForFunction(
      () =>
        document.getElementById('studio').open &&
        document.getElementById('studio').dataset.ready === 'true' &&
        !document.getElementById('takePhoto').disabled,
    )
    return page.evaluate(() => {
      const $ = (id) => document.getElementById(id)
      return {
        mm: $('focalOut').textContent,
        f: $('stopOut').textContent,
        format: +$('filmFormat').value,
        world: $('freezeLocation').textContent,
        profile: $('emulsion').selectedIndex,
        film: $('emulsion').selectedOptions[0].textContent,
        grain: $('filmGrain').checked,
        w: $('contactPrint').width,
        h: $('contactPrint').height,
      }
    })
  }
  const mount = async () => {
    await click('caseDo')
    const d = await focus()
    assert.ok(await page.locator('#menu').isHidden())
    return d
  }
  await inspect(store, 'rangefinder')
  const mounted = await mount()
  assert.equal(mounted.mm, '35 mm')
  assert.equal(mounted.f, 'f/2')
  assert.equal(mounted.format, 1.5)
  assert.ok(mounted.world.includes(cameraBodies.rangefinder.model))
  await shot('rangefinder', mounted)
  await key('Escape')
  const item = await inspect(store, 'film', false)
  await click('caseKeep')
  await shot('filmBox')
  const loaded = await mount()
  assert.equal(loaded.mm, '35 mm')
  assert.equal(loaded.grain, true)
  assert.equal(loaded.profile, 4 + (item.variant % 4))
  assert.equal(loaded.film, filmNames[loaded.profile])
  await shot('loaded', loaded)
  const signatures = []
  for (let i of [0, 4, 5, 6, 7]) {
    await page.locator('#emulsion').selectOption({ index: i })
    const state = await focus()
    assert.equal(state.profile, i)
    const result = await page.evaluate(() => {
      const c = document.getElementById('contactPrint'),
        ctx = c.getContext('2d')
      const a = ctx.getImageData(0, 0, c.width, c.height).data
      let power = 0,
        colour = 0,
        signature = 0,
        n = 0
      for (let p = 0; p < a.length; p += 76) {
        power += a[p + 1]
        colour += Math.abs(a[p] - a[p + 2])
        n++
        signature = (signature * 31 + a[p + 1]) >>> 0
      }
      return { power: power / n, colour: colour / n, signature }
    })
    signatures.push(result.signature)
    assert.ok(result.power > 14 && result.power < 235)
    if (i === 6) assert.ok(result.colour < 8.1)
    else assert.ok(result.colour > 9)
    await shot('profile' + i, result)
  }
  assert.equal(new Set(signatures).size, 5)
  await page.locator('#filmSize').selectOption('1280')
  const event = page.waitForEvent('download')
  await click('takePhoto')
  const itemFile = await event
  await itemFile.saveAs(out + '/nocturne.jpg')
  await focus()
  const file = readFileSync(out + '/nocturne.jpg')
  assert.ok(file.includes('Nocturne 800'))
  assert.ok(file.includes('Lucent 35 (virtual)'))
  await key('Escape')
  await key('i')
  assert.ok((await get('albumDetails')).includes('Nocturne 800'))
  await shot('album')
  await key('Escape')
  await key('Shift+p')
  const again = await focus()
  assert.equal(again.profile, loaded.profile)
  assert.equal(again.format, mounted.format)
  await click('studioReset')
  const reset = await focus()
  assert.equal(reset.profile, 0)
  assert.equal(reset.format, 0)
  assert.equal(reset.grain, false)
  assert.ok(!reset.world.includes('Lucent 35'))
  await key('Escape')
  await key('1')
  const reload = await mount()
  assert.equal(reload.profile, loaded.profile)
  assert.equal(reload.format, 0)
  await key('Escape')
})
