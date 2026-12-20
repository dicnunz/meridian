// Use a real held W and steer by heading, one simulation step at
// a time. The harness never writes a position between the two banks.
import assert from 'node:assert/strict'
import { canalVisit } from './walk.js'
import { pin, harbour } from '../../src/cays/book.js'
import { streets } from '../../src/cays/lots.js'
import { sheetCentre, sheetScale, bookOfNames, landingSpots } from '../../src/cays/directory.js'
import { fieldFor, portJourney } from '../../src/cays/laneGuide.js'
import { C, L } from '../../src/land.js'
import { pickupSpot } from '../../src/carshare.js'
await canalVisit('pilot-aid', async ({ page, hold, config, land, touch, tap, step, snap, shot, use }) => {
  const { marks } = bookOfNames()
  const target = marks[1],
    start = pin()
  const heading = async (n) => {
    const s = await snap(n, 3)
    const result = await page.evaluate(() => {
      const el = (id) => document.getElementById(id)
      const nav = el('streetDial'),
        turn = el('bearing')
      return {
        visible: !nav.hidden,
        steer: !turn.hidden,
        label: nav.lastElementChild.textContent,
        direction: turn.textContent,
        mapped: turn.classList.contains('onPavement'),
      }
    })
    console.log(n, result)
    return { ...s, ...result }
  }
  const click = async (q) => {
    const b = await page.locator('#map').boundingBox()
    const x = b.x + b.width * (0.5 + ((q.x - sheetCentre.x) * sheetScale) / C)
    const y = b.y + b.height * (0.5 + ((q.z - sheetCentre.z) * sheetScale) / L)
    if (touch) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    assert((await page.textContent('#selected')).includes(q.name))
  }
  await config({ hour: 14.62, weather: 0, scale: '.761' })
  await land(start)
  await step(31)
  await tap('atlasBtn', 'm')
  await click(target)
  const detail = page.locator('#footPreview')
  assert(await detail.isVisible())
  await detail.click()
  await shot('course')
  await tap('target')
  const startState = await heading('first')
  assert(startState.visible && startState.mapped && startState.steer)
  await tap('streetDial')
  assert(await detail.isVisible())
  await shot('ticket')
  await page.keyboard.press('Escape')
  const { line } = portJourney(fieldFor(target), start)
  console.log('path length', line.length, line.points.length)
  await page.evaluate(
    ({ pts, x, z }) =>
      (window.proofWalk = {
        index: 1,
        stops: 0,
        moved: 0,
        ticks: 0,
        stuck: 0,
        pts: pts.map((a) => [a[0] + x, a[1] + z]),
      }),
    { pts: line.points, ...harbour },
  )
  await page.keyboard.down('w')
  let finished = false
  for (let j = 0; j < 28; j++) {
    const out = await page.evaluate(() => {
      const { move, p } = check,
        s = proofWalk
      for (let k = 0; k < 1794; k++) {
        const x = p.x,
          z = p.z
        let aim = s.pts[s.index]
        if (!aim) break
        const d = Math.hypot(aim[0] - x, aim[1] - z)
        if (d < (s.index === s.pts.length - 1 ? 0.351 : 0.274)) {
          s.index++
          continue
        }
        p.yaw = Math.atan2(aim[0] - x, z - aim[1])
        move(1 / 60)
        const u = Math.hypot(p.x - x, p.z - z)
        s.stuck = u < 0.001 ? s.stuck + 1 : 0
        if (s.stuck > 270) break
        if (u < 0.001) s.stops++
        s.moved += u
        s.ticks++
      }
      const { pts, ...out } = s
      return { ...out, done: s.index === pts.length, from: [p.x, p.y, p.z], goal: pts[s.index] }
    })
    console.log('course', j, out)
    if (out.done) {
      finished = true
      break
    }
    const action = await heading('walk' + j)
    assert(!action.wall && action.mode === 'walk')
    if (out.stuck > 270) break
    assert((action.visible && action.mapped) || out.index > line.points.length - 2)
  }
  await page.keyboard.up('w')
  const last = await heading('atTower')
  assert(finished)
  assert.equal(last.prompt, 'Climb Watch Light')
  assert(!last.steer)
  await land(landingSpots[1])
  await step(12)
  await tap('atlasBtn', 'm')
  await page.locator('#seaLayers [data-sheet=ferries]').click()
  await click(landingSpots[4])
  await shot('timetable')
  await tap('footPreview')
  await shot('footing')
  await tap('target')
  assert((await heading('interchange')).mapped)
  await use()
  const ride = await heading('sail')
  assert(!ride.visible && ride.act === 'ferry')
  await tap('pkStops', 'g')
  await tap('pkTransfer', 't')
  await tap('pkStops', 'g')
  await tap('pkJump0')
  await tap('pkEnd', 'x')
  const dock = await heading('dock')
  assert(dock.place.startsWith('Long Wharf'))
  await hold('w', 266)
  await heading('exit')
  await land(marks[5])
  await step(13)
  await tap('elevator', 'k')
  await step(8, false)
  await config({ hour: 17.74 })
  const launch = await heading('skiff')
  assert(launch.visible && launch.mode === 'boat')
  await page.evaluate(() => (check.p.pitch = -0.727))
  await snap('plotter', 4)
  await page.evaluate(() => (check.p.pitch = -0.062))
  await hold('w', 176)
  await tap('cockpit', 'c')
  await heading('boat')
  await tap('elevator', 'k')
  const berthed = await snap('returned', 16)
  assert.equal(berthed.mode, 'walk')
  const car = streets().bays.find((q) => q.id === 8100155)
  await land(pickupSpot(car))
  await step(18)
  await use()
  await step(24)
  await tap('cruise', 'r')
  await step(198, false)
  const drive = await heading('drive')
  assert(drive.visible && drive.mode === 'drive')
  for (let j = 0; j < 4; j++) {
    await page.keyboard.press('c')
    await step(196, false)
    assert((await heading('cab' + j)).visible)
  }
})
