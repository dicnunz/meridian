// Start at the printed guide, travel to both real conductors, then
// use the keyboard, mouse, touchscreen, photo album and file download.
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import { excursion } from '../shops/outing.js'
await excursion('nocturne', async ({ page, key, shot, click, out, options }) => {
  const fine = options.includes('fine')
  await page.evaluate(() => {
    const { p, settings, frame } = check
    document.getElementById('hud').hidden = false
    Object.assign(settings, { weather: 3, hour: 14.172, cycle: 19, scale: 0.55 })
    frame(performance.now(), undefined, p.now + 0.1)
  })
  const layout = async () => {
    const data = await page.evaluate(() => {
      const root = document.getElementById('pastime')
      const all = [...root.querySelectorAll('button:not([hidden])')].filter(
        (q) => q.getClientRects().length,
      )
      const outside = []
      for (let b of all) {
        const r = b.getBoundingClientRect()
        if (
          r.x < -0.5 ||
          r.right > innerWidth + 0.5 ||
          r.top < -0.5 ||
          r.bottom > innerHeight + 0.5 ||
          b.scrollWidth > b.clientWidth + 1
        )
          outside.push(b.id || b.innerText)
        if (!b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
          outside.push('blocked ' + b.id)
      }
      return { outside, buttons: all.length }
    })
    if (!options.includes('loose')) assert.deepEqual(data.outside, [])
    return data
  }
  async function advance(name, dt = 0, quality = 1, expect = true) {
    const data = await page.evaluate(
      ({ dt, quality }) => {
        const { p, settings, frame, move, renderer, U, camera, scene } = check
        const $ = (v) => document.getElementById(v)
        settings.scale = quality
        for (let j = 0; j < Math.round(dt * 100); j++) move(0.01)
        frame(performance.now(), undefined, p.now + dt)
        const c = p.pastime?.concert
        const act = scene.children.filter((o) => o.visible && o.layers.isEnabled(0))
        const drones = act
          .filter((o) => ['arch-fleet', 'moon-fleet'].includes(o.userData.kind))
          .map((o) => o.geometry.instanceCount)
        const physical = act
          .filter((o) => o.userData.kind === 'flight-inlay')
          .reduce((a, b) => a + b.geometry.instanceCount, 0)
        const g = renderer.getContext()
        return {
          on: !!c,
          when: c?.elapsed,
          show: c?.id,
          live: c?.theme,
          record: c?.recording,
          armed: c?.armed,
          notes: c?.take?.length,
          view: $('otLens')?.textContent,
          clean: $('pastime').classList.contains('clean'),
          description: $('otMessage')?.innerText,
          lit: c?.cues.filter((c) => c[2] > 0).length,
          spot: $('liftlabel').textContent,
          drones,
          physical,
          pitch: camera.rotation.x,
          fov: camera.fov,
          error: g.getError(),
          lost: g.isContextLost(),
          hour: settings.hour,
          cycle: settings.cycle,
          weather: settings.weather,
          projection: U.lightingScore.value.map((s) => s.z),
          frames: p.photoCount || 0,
        }
      },
      { dt, quality },
    )
    if (name) {
      if (data.on) Object.assign(data, await layout())
      await shot(name, data)
    }
    assert.equal(data.on, expect)
    assert(!data.error && !data.lost)
    return data
  }
  async function open(i) {
    await key('5')
    await page.locator('#dayTopics button').nth(4).click()
    await page
      .locator('#dayList button')
      .nth(4 + i)
      .click()
    await shot('brochure' + i)
    await click('dayVisit')
    const status = await advance('street' + i, 0.46, 0.55, false)
    assert.equal(status.spot, 'Play the sky organ')
    assert.equal(status.drones.length, 0)
    const before = await page.evaluate(() => {
      const { p, settings } = check
      return [settings.hour, settings.cycle, settings.weather, p.yaw, p.pitch, p.zoom, p.x, p.y, p.z]
    })
    if (fine) await key('x')
    else await click('elevator')
    await page.waitForSelector('#otLens')
    const q = await advance('start' + i, 0, 1)
    assert.equal(q.show, i)
    assert.equal(q.cycle, 0)
    assert.equal(q.weather, 0)
    assert.equal(q.projection[i], 1)
    assert(q.drones.includes([3490, 4858][i]))
    assert(q.live && !q.notes)
    // While audio is enabled the key lights and poses follow the audio
    // clock. Mute for precise stepping. World time must still advance.
    await key('b')
    await advance(null, 0, 0.51)
    await key('m')
    return before
  }
  for (let i of [0, 1]) {
    const name = i ? 'moon' : 'whale'
    const before = await open(i)
    await key('r')
    assert((await advance(name + 'Standby', 0.1)).armed)
    if (!fine) {
      for (let k of [0, 3, 5, 7]) await page.locator('[data-tone="' + k + '"]').tap()
    } else for (let k of [1, 4, 6, 8]) await key(String(k))
    const response = await advance(name + 'Pulse', 0.18)
    assert.equal(response.notes, 4)
    assert(response.record && response.lit >= 4)
    const down = await page.locator('[data-tone="7"]').boundingBox()
    const up = await page.locator('[data-tone="0"]').boundingBox()
    await page.mouse.move(down.x + down.width * 0.5, down.y + 8)
    await page.mouse.down()
    await page.mouse.move(up.x + up.width * 0.5, up.y + 8, { steps: 3 })
    await page.mouse.up()
    const after = await advance(name + 'Slide', 0.46, 0.55)
    assert.equal(after.notes, 12)
    const end = await advance(name + 'Loop', 15)
    assert(!end.record && !end.armed && end.notes === 12)
    await click('otErase')
    assert.equal((await advance(null, 0.3, 0.51)).notes, 0)
    await key('c')
    assert.equal((await advance(null, 0.1, 0.51)).notes, 12)
    const download = page.waitForEvent('download', { timeout: 30000 })
    await click('otSave')
    const track = await download
    assert(track.suggestedFilename().endsWith('.wav'))
    await track.saveAs(out + '/' + name + '.wav')
    const wav = fs.readFileSync(out + '/' + name + '.wav')
    assert.equal(wav.length, 44 + (i ? 12 : 15) * 44100 * 4)
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF')
    const steady = await advance(null, 0.05, 0.55)
    await page.mouse.move(702, 307)
    await page.mouse.down()
    await page.mouse.move(603, 404, { steps: 3 })
    const pan = await advance(name + 'Drag', 0.06, 0.55)
    assert(pan.pitch > steady.pitch + 0.097)
    await page.mouse.up()
    await key('v')
    let view = await advance(name + 'Glide', 1.92)
    assert.equal(view.view, 'Glide')
    await click('otLens')
    assert.equal((await advance(name + 'Above', 4.91)).view, 'Above')
    await key('v')
    const close = await advance(name + 'Escort', 1.98)
    assert(close.physical > 0 && close.view === 'Escort')
    await key('h')
    assert((await advance(name + 'NoKeys', 0.175)).clean)
    await key('k')
    await key('h')
    assert.equal((await advance(name + 'Photo', 0.093)).frames, close.frames + 1)
    await click('otLens')
    for (let [w, h] of [
      [844, 390],
      [390, 844],
      [320, 568],
      [662, 408],
      [1280, 720],
    ]) {
      await page.setViewportSize({ width: w, height: h })
      await advance(name + w, 0.56)
    }
    if (fine) await key('Escape')
    else await click('otLeave')
    const result = await advance('bye' + i, 0, 0.55, false)
    const restored = await page.evaluate(() => {
      const { p, settings } = check
      return [settings.hour, settings.cycle, settings.weather, p.yaw, p.pitch, p.zoom, p.x, p.y, p.z]
    })
    assert.deepEqual(restored, before)
    assert.equal(result.drones.length, 0)
    await page.evaluate(() => {
      const { settings, p } = check
      settings.weather = 0
      settings.hour = 20.2
      p.pitch = 0.956
    })
    const lights = await advance(name + 'Free', 0.432, 1, false)
    assert.equal(lights.projection[i], 1)
    await key('x')
    assert.equal((await advance(name + 'Return', 0, 0.55)).notes, 12)
    const padReport = await page.evaluate((i) => {
      const { p, move, settings, frame } = check
      const pad = {
        id: 'Sky organ playback test',
        index: 0,
        mapping: 'standard',
        connected: true,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      }
      const read = () => JSON.parse(localStorage.getItem('meridian.nocturne.' + i + '.1')).length
      const saved = read()
      settings.scale = 0.4
      Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [pad] })
      const c = p.pastime.concert
      let now = performance.now()
      function poll(button) {
        for (let [k, b] of pad.buttons.entries()) {
          b.pressed = k === button
          b.value = b.pressed ? 1 : 0
        }
        frame((now += 31), undefined, p.now + 0.031)
        if (p.pastime) move(0.031)
      }
      poll(5)
      const tone = document.querySelector('#otKeys .chosen')?.dataset.tone
      poll(3)
      const armed = c.armed
      poll(0)
      poll(0)
      const playing = c.recording
      poll(3)
      poll(2)
      const text = document.getElementById('otLens').textContent
      poll(13)
      const hidden = document.getElementById('pastime').classList.contains('clean')
      poll(1)
      delete navigator.getGamepads
      return {
        saved,
        tone,
        armed,
        playing,
        text,
        hidden,
        recorded: read(),
        stopped: c.stopped && !p.pastime,
      }
    }, i)
    assert.deepEqual(padReport, {
      saved: 12,
      tone: '4',
      armed: true,
      playing: true,
      text: 'Glide',
      hidden: true,
      recorded: 13,
      stopped: true,
    })
    await page.evaluate(() => Object.assign(check.settings, { weather: 3, hour: 14.172 }))
    await advance(null, 0, 0.55, false)
  }
})
