import assert from 'node:assert/strict'
import { canalVisit } from './walk.js'
import { across, lines } from '../../src/cays/piers.js'
import { global, harbour } from '../../src/cays/book.js'
await canalVisit('island-line', async ({ page, config, snap, tap, land, hold, use, touch }) => {
  const call = (id, k) => tap('pk' + id, k)
  const read = async (name, n = 1) => {
    const result = await snap(name, n)
    const q = await page.evaluate(() => {
      let c = check.p.pastime?.sea
      const $ = (s) => document.getElementById(s)
      if (!c) return null
      const q = c.boat
      return {
        time: c.timecode,
        x: q.x,
        z: q.z,
        ship: c.aboard,
        view: c.view,
        pan: c.pan,
        deck: [c.deckU, c.deckV],
        zoom: c.zoom,
        eta: q.eta,
        phase: q.elapsed,
        ports: q.port.title + ' / ' + q.next.title,
        now: q.docked ? q.port.title : null,
        goal: c.goal?.title,
        rate: c.speed,
        paused: !c.auto,
        table: c.table,
        sky: check.p.sheltered,
        age: q.elapsed,
        whistle: c.whistles,
        aim: c.observed?.eye,
        ticket: $('seaTitle').textContent,
        chart: $('fcTitle').textContent,
        notes: $('pkMessage').textContent,
        mark: $('pkEnd').title,
      }
    })
    assert(q, name)
    console.log('sailing', name, q)
    return { ...result, ...q }
  }
  const a = lines[0].stops[1]
  const ashore = across(a, 1.912)
  await config({ hour: 16.332, weather: 0, scale: '.872', fov: 68 })
  await land({ ...global(ashore.x, ashore.z), yaw: 0, pitch: -0.1 })
  const door = await snap('entrance', 19)
  assert.equal(door.prompt, 'Board Island Line')
  await hold('w', 113)
  const slip = await snap('slip', 13)
  assert(slip.y < door.y - 0.515)
  assert.equal(slip.prompt, 'Board Island Line')
  await hold('w', 128)
  const hall = await snap('platform', 9)
  assert(hall.y < 3.347 && !hall.wall)
  await use()
  const start = await read('bow', 11)
  assert.equal(start.now, 'Citrine')
  assert.equal(start.ship, 'Firecrest')
  assert(!start.paused && start.view === 0)
  await call('View', 'v')
  const helm = await read('helm', 11)
  assert(helm.view === 1 && helm.sky)
  await call('View', 'v')
  const cabin = await read('saloon', 126)
  assert(cabin.view === 2 && cabin.sky)
  await hold('w', 97)
  const stroll = await read('steps', 7)
  assert(Math.abs(stroll.deck[1]) < 1.134)
  await call('Pause', 'Space')
  const still = await read('pause', 19)
  assert(still.paused)
  await call('View', 'v')
  await call('Horn', 'f')
  const trail = await read('chase', 83)
  assert(trail.view === 3 && !trail.sky && trail.whistle === 1)
  assert.equal(still.time, trail.time)
  await call('Pause', 'Space')
  const cast = await read('cast', 737)
  assert(!cast.paused && !cast.now && cast.x > trail.x)
  await call('View', 'v')
  const glance = await read('top', 651)
  assert(glance.view === 4 && !glance.paused && glance.x > 30)
  await call('View', 'v')
  const wake = await read('wake', 233)
  assert(wake.view === 5)
  await call('View', 'v')
  await read('before', 431)
  await call('View', 'v')
  await config({ weather: 4 })
  await read('rain', 219)
  await config({ weather: 0 })
  await call('Sun', 'l')
  await call('View', 'v')
  await read('cabinNight', 205)
  await call('Photo', 'k')
  assert.equal(await page.evaluate(() => check.p.photoCount), 1)
  await call('View', 'v')
  await read('channel', 281)
  await call('View', 'v')
  await read('rooftops', 194)
  await call('Next', 'e')
  const halt = await read('cathedral', 13)
  assert(halt.now === 'Cathedral' && halt.paused)
  await call('Sun', 'l')
  await call('Prev', 'q')
  const stepBack = await read('return', 7)
  assert(stepBack.now === 'Citrine' && stepBack.paused)
  await call('Stops', 'g')
  const times = await read('island', 12)
  assert(times.table && times.chart === 'Island Line')
  await tap('fcRide2')
  const goal = await read('request', 11)
  assert(!goal.paused && goal.goal === 'Cathedral')
  await call('Gear', 'r')
  await call('Gear', 'r')
  const reached = await read('arrive', 811)
  assert.equal(reached.now, 'Cathedral')
  assert.equal(reached.goal, undefined)
  assert(reached.paused && reached.rate === 6)
  await call('Stops', 'g')
  await call('Transfer', 't')
  const change = await read('transfer', 12)
  assert(change.ship === 'Kingfisher' && change.now === 'Citrine')
  await call('Stops', 'g')
  const blue = await read('blue', 7)
  assert(blue.table && blue.chart === 'Blue Line')
  await tap('pkJump0')
  const north = await read('long', 5)
  assert(north.now === 'Long Wharf' && north.paused)
  await call('Hide', 'h')
  await read('clean', 4)
  await call('Show', 'h')
  await call('View', 'v')
  await call('View', 'v')
  await call('Gear', 'r')
  await call('Gear', 'r')
  await call('Pause', 'Space')
  const underway = await read('leave', 1173)
  assert(underway.now === null && !underway.paused)
  await page.evaluate(() =>
    check.p.pastime.pad(
      (i) => i === 2,
      () => 0,
      0,
      0,
      0.651,
      -0.34,
      0,
      0,
    ),
  )
  const pad = await read('pad', 45)
  assert(pad.view === 1 && pad.pan > 0.36)
  await page.evaluate(() => check.p.pastime.pad(() => false, null))
  await call('Center', 'c')
  await read('centre', 11)
  await call('End', 'x')
  const back = await snap('ashore', 13)
  assert.equal(back.prompt, 'Board Blue Line')
  assert(!back.wall && !back.act && back.mode === 'walk')
  assert.equal(back.place, 'Albion · Blue Line')
  await hold('w', 217)
  const after = await snap('ramp', 10)
  assert(after.y > back.y + 0.662 && !after.wall)
  await hold('w', 93)
  const street = await snap('street', 11)
  assert(street.x > harbour.x - 42 && !street.wall)
  const s = await page.evaluate(() => [check.settings.hour, check.settings.weather])
  assert.deepEqual(s, [16.332, 0])
  if (touch) {
    await page.setViewportSize({ width: 390, height: 844 })
    const at = across(lines[1].stops[6], -12.47, 0.836)
    await land({ ...global(at.x, at.z), yaw: -1.571, pitch: -0.066 })
    const wharf = await snap('phonePier', 34)
    assert.equal(wharf.prompt, 'Board Blue Line')
    await use()
    await read('phone', 21)
    await call('View', 'v')
    await call('View', 'v')
    await read('phoneCab', 18)
    await call('Stops', 'g')
    await read('phoneMenu', 8)
    await page.setViewportSize({ width: 568, height: 320 })
    await read('shortMenu', 9)
    await tap('pkJump1')
    const off = await read('short', 8)
    assert(off.now === 'Albion')
    await call('End', 'x')
    const last = await snap('walkoff', 8)
    assert(!last.act && last.prompt === 'Board Blue Line')
  }
})
