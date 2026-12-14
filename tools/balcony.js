import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { terraces } from '../src/viaduct.js'
import { passes } from '../src/boardwalk.js'
const [root = 'dist', out = 'qa/terraceUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 872, height: 456 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  const errors = []
  page.on('pageerror', (m) => errors.push(String(m)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 840))
  })
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready, null, { timeout: 420000 })
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 94 })
  const show = async (now) =>
    page.evaluate((now) => {
      let { frame, p } = check
      frame(performance.now(), undefined, now)
      const label = (id) => document.getElementById(id).textContent
      return {
        place: label('place'),
        label: label('liftlabel'),
        scope: p.scope?.label,
        title: label('focal'),
        x: p.x,
        z: p.z,
        y: p.y,
        deck: p.deck?.id,
        state: p.mode,
        seat: !!p.cafeSeat,
        ride: !!p.lift,
        covered: p.sheltered,
      }
    }, now)
  const key = async (i) => (i % 2 ? page.tap('#elevator') : page.keyboard.press('KeyX'))
  await page.keyboard.press('KeyB')
  let report = []
  for (let i = 0; i < 4; i++) {
    const d = terraces[i]
    const pass = passes(d.x + 7, -1, 1).seconds + 1
    const [width, height] = [
      [872, 456],
      [382, 715],
      [654, 323],
      [1180, 648],
    ][i]
    await page.setViewportSize({ width, height })
    await page.evaluate((i) => {
      let { visit, places, settings } = check
      visit(places[16 + i])
      settings.hour = [13, 20, 15, 15][i]
      settings.weather = i === 2 ? 3 : 0
      settings.scale = i === 0 || i === 3 ? '1' : '.44'
    }, i)
    const start = await show(pass - 0.838)
    console.log('Terrace', i, start)
    assert.equal(start.deck, d.id)
    assert.equal(start.place, d.name)
    assert.equal(start.label, 'Watch trains')
    await key(i)
    const viewing = await show(pass + 0.431)
    assert.equal(viewing.label, 'Step away')
    assert(viewing.scope.includes('Westbound') && viewing.scope.includes('Passing'))
    await snap('train' + i)
    if (i % 2) await page.tap('#cockpit')
    else await page.keyboard.press('KeyC')
    const next = await show(pass + 0.574)
    assert(next.scope.includes('Eastbound'))
    if (i === 0) await snap('second')
    await key(1 - i)
    const back = await show(pass + 0.571)
    assert(!back.scope && back.x === start.x && back.z === start.z)
    await page.evaluate(() => {
      let { p } = check
      p.x = p.deck.x - 48 - 0.517
      p.z = p.deck.z + 35.54
      p.yaw = 0
      p.pitch = -0.213
    })
    const bench = await show(pass + 1.6)
    console.log('Bench', bench)
    assert.equal(bench.label, 'Sit on bench')
    if (i === 0) await snap('nextToBench')
    await key(i)
    await page.evaluate(() => {
      for (let j = 0; j < 78; j++) check.move(1 / 60)
    })
    const sat = await show(pass + 2.88)
    assert(sat.seat && sat.label === 'Stand up' && sat.y < bench.y)
    if (i === 0) await snap('sat')
    await key(i)
    const after = await show(pass + 3.36)
    assert(!after.seat && after.x === bench.x && after.z === bench.z)
    await page.evaluate(() => {
      let { p } = check
      p.x = p.deck.x
      p.z = p.deck.z + 7.83
      p.yaw = Math.PI
      p.pitch = 0.114
    })
    const inside = await show(pass + 3.61)
    assert(inside.covered && inside.label === 'Ground lift')
    if (i === 0) await snap('board')
    await key(i)
    const down = await page.evaluate(() => {
      for (let j = 0; j < 656; j++) check.move(1 / 60)
      return check.p.lift.up
    })
    assert.equal(down, false)
    const mid = await show(pass + 14.66)
    assert.equal(mid.label, 'Skip ride')
    if (i === 3) await snap('descent')
    await key(i)
    const foot = await show(pass + 14.77)
    assert(!foot.deck && !foot.ride && foot.label === 'Rail lift')
    await key(i)
    await page.evaluate(() => {
      for (let j = 0; j < 1084; j++) check.move(1 / 60)
    })
    const top = await show(pass + 32.9)
    assert(!top.ride && top.deck === d.id && top.covered)
    assert.equal(top.place, d.name)
    await page.keyboard.press('KeyF')
    const fly = await show(pass + 33.027)
    console.log('Approach', fly)
    assert(fly.state === 'fly' && fly.label === 'Land on terrace')
    if (i === 1) await snap('landing')
    if (i === 1)
      assert(
        await page.evaluate(() => {
          let a = document.getElementById('elevator').getBoundingClientRect(),
            b = document.getElementById('speed').getBoundingClientRect()
          return a.left > b.right + 1 || b.bottom < a.top - 1
        }),
      )
    assert(
      await page.evaluate(() => {
        const element = document.getElementById('elevator')
        const b = element.getBoundingClientRect()
        return element.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
      }),
    )
    await key(i)
    const onFoot = await show(pass + 33.19)
    assert(onFoot.state === 'walk' && onFoot.deck === d.id)
    await page.keyboard.press('KeyN')
    const aboard = await show(pass + 33.34)
    assert(aboard.state === 'rail')
    assert.equal(await page.evaluate(() => check.p.rail.line), i)
    if (i === 0 || i === 2) {
      const walk = await page.evaluate(({ x, z }) => {
        let { p, landAt, frame, keys, move } = check
        landAt(x, z - 314, Math.PI, 0.092)
        frame(performance.now(), undefined, 52)
        keys.add('KeyW')
        for (let j = 0; j < 5380; j++) move(1 / 60)
        keys.clear()
        for (let j = 0; j < 21; j++) move(1 / 60)
        frame(performance.now(), undefined, 143.07)
        return { x: p.x - x, z: p.z - z, caption: document.getElementById('liftlabel').textContent }
      }, d)
      console.log('Approach path', walk)
      assert(Math.abs(walk.x) < 0.01 && walk.z > -5.4 && walk.z < -4.5 && walk.caption === 'Rail lift')
      await snap('path' + i)
    }
    report.push({
      line: i,
      y: top.y,
      ground: foot.y,
      seat: sat.y,
      watch: viewing.scope,
      transfer: aboard.place,
    })
    if (errors.length) break
  }
  console.log(report)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
