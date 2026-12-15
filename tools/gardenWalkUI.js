import { strict as assert } from 'node:assert'
import { excursion } from './shops/outing.js'
import { concourses } from '../src/cityPlans.js'
import { setHeightMap, urban, wrap } from '../src/land.js'
import { surveyImage } from './encode.js'
setHeightMap(surveyImage().rgba)
const trips = []
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 31; j++) {
    if (!urban(i, j)) continue
    const lots = concourses(i, j)
    for (let d of lots.values()) {
      if (!d.link) continue
      const east = d.link.west === d.u
      const other = lots.get((east ? d.link.east : d.link.west) * 16 + d.v)
      const dir = east ? 1 : -1
      const x = wrap(d.a + d.side * (d.rx - 0.846))
      const end = other.a - other.side * 0.28
      const length = dir * wrap(end - x)
      trips.push({
        x,
        z: d.b,
        deck: d.id,
        dir,
        yaw: dir * Math.PI * 0.5,
        pitch: 0,
        length,
        expected: other.id,
        height: other.roof,
      })
    }
  }
await excursion('walkway', async ({ page, out, shot, report, options }) => {
  const resize = (width, height) => page.setViewportSize({ width, height })
  const select = async (i) => {
    await page.keyboard.press('m')
    await page.locator('#destinations button').nth(i).click()
    const detail = await page.locator('#survey').innerText()
    console.log('selected', i, detail)
    assert(detail.includes('Roof walk'))
    assert(await page.locator('#roadTrip').isDisabled())
  }
  const tick = async (hour = 15.037, scale = '.86') => {
    const result = await page.evaluate(
      ([hour, scale]) => {
        const { p, frame, renderer, settings, scene } = check
        settings.hour = hour
        settings.scale = scale
        frame(performance.now(), undefined, p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        const q = p.deck?.link
        const data = check.U.movement?.value.image.data
        let packed = 0
        if (q && data && scene.children.some((o) => o.visible && o.userData.kind === 'ensemble')) {
          // People beyond portrait range share a draw. The palette
          // carries each actor's actual root in the last four texels.
          for (let i = 240; i < data.length; i += 256) {
            if (data[i] < q.x0 - 4 || data[i] > q.x1 + 4 || Math.abs(data[i + 2] - q.z) > 1.6) continue
            if (Math.abs(data[i + 1] - q.from) < Math.abs(q.rise) + 0.5) packed++
          }
        }
        return {
          packed,
          x: p.x,
          y: p.y,
          z: p.z,
          mode: p.mode,
          deck: p.deck?.id,
          span: p.deck?.link?.id,
          bodies: scene.children.filter(
            (o) => o.visible && o.userData.kind === 'citizen' && Math.abs(o.position.y - p.y) < 11,
          ).length,
          action: document.querySelector('#liftlabel').textContent,
          gl: gl.getError(),
        }
      },
      [hour, scale],
    )
    assert.equal(result.gl, 0)
    return result
  }
  const moves = await page.evaluate((list) => {
    let n = 0,
      count = 0,
      step = 0,
      drift = 0,
      errors = []
    const { visit, keys, move, p } = check
    for (const trip of list) {
      visit(trip)
      keys.add('KeyW')
      keys.add('ShiftLeft')
      if (p.deck?.id !== trip.deck) {
        errors.push('Failed to land ' + trip.deck)
        continue
      }
      let dist = 0,
        peak = 0
      const dt = count % 3 === 0 ? 1 / 29 : count % 3 === 1 ? 1 / 57 : 1 / 103
      while (dist < trip.length && dist < 166 && n < 2000000) {
        const at = p.x,
          h = p.y
        move(dt)
        n++
        let dx = Math.abs(p.x - at)
        if (dx < 1e-7) {
          errors.push('Cannot leave ' + trip.deck + ' at ' + dist)
          break
        }
        if (dx > 1000) dx = 30000 * Math.PI - dx
        peak = Math.max(peak, Math.abs(h - p.y) / dt)
        dist += dx
      }
      keys.clear()
      if (p.deck?.id !== trip.expected) errors.push(trip.deck + ' landed on ' + p.deck?.id)
      if (p.mode !== 'walk' || p.wet) errors.push('Dropped from ' + trip.deck)
      if (peak > 1.941) errors.push('Rise ' + peak + ' at ' + trip.deck)
      step = Math.max(step, peak)
      drift = Math.max(drift, Math.abs(p.z - trip.z), Math.abs(p.y - 1.72 - trip.height))
      count++
    }
    keys.clear()
    visit(check.places[0])
    return { n, count, step, drift, issues: errors.length, errors: errors.slice(0, 11) }
  }, trips)
  console.log('real motion', moves)
  assert.equal(moves.issues, 0)
  assert(moves.drift < 0.001 && moves.count > 258)
  report.movement = moves
  await tick()
  for (let i of [35, 36, 37, 38]) {
    await select(i)
    if (i === 35 || i === 37) await shot('map' + i)
    await page.locator('#travel').click()
    const q = await tick()
    assert(q.mode === 'walk' && q.deck && q.span)
    assert.equal(q.action, 'Lobby')
    await shot('near' + i, q)
    const at = await page.evaluate(() => {
      const { p, move, keys, mode } = check
      const mid = p.deck.link.x0 + 0.455 * p.deck.link.span
      keys.add('KeyW')
      let frames = 0
      while (p.x < mid && frames++ < 3050) move(1 / 60)
      keys.clear()
      for (let i = 0; i < 42; i++) move(1 / 60)
      p.pitch = -0.029
      const x = p.x,
        z = p.z,
        y = p.y
      mode('fly')
      mode('walk')
      return [p.mode, p.deck?.id, Math.hypot(x - p.x, z - p.z, y - p.y)]
    })
    assert(at[0] === 'walk' && at[1] && at[2] < 0.01)
    const sunset = await tick(19.816)
    assert(sunset.bodies + sunset.packed > 0)
    await shot('evening' + i, sunset)
    if (i === 36) {
      await page.click('#atlasBtn')
      await page.click('#save')
      await page.click('#recall')
      const here = await tick(10.061)
      assert(Math.hypot(sunset.x - here.x, sunset.z - here.z, sunset.y - here.y) < 0.05)
      await shot('recall', here)
    }
    await page.keyboard.press('x')
    await page.keyboard.press('x')
    const low = await tick()
    assert(!low.deck && low.mode === 'walk' && low.y < q.y - 10)
    if (i === 35) await shot('lobby', low)
    if (i === 36) await resize(844, 390)
    if (i === 37) await resize(440, 834)
  }
})
