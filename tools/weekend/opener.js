// Exercise the same buttons that a visitor can press. Capture a
// rendered view and the actual nearby action at each landing.
import { chromium } from 'playwright'
import { launchOptions } from '../chromium.js'
import { oneFile } from '../isolated.js'
import { requestedCard, travelLink } from '../../src/weekend/pass.js'
import { cards, count, sections } from '../../src/weekend/stops.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
const [root = 'dist', out = 'qa/highlights', ...args] = process.argv.slice(2)
const probe = args.includes('calc'),
  coarse = args.includes('touch')
const browser = await chromium.launch(launchOptions())
mkdirSync(out, { recursive: true })
const issues = [],
  errors = [],
  visited = [],
  demos = [],
  views = []
const expect = {
  dog: /^Meet Basil$/,
  miniature: /^Model railway$/,
  fluke: /sky organ/,
  skiff: /Launch skiff/,
  orrery: /fountain/,
  tram: /^(Wait for car|Board car)/,
  bakery: /^Pack /,
  garden: /Dawn express/,
  piano: /band/,
  camera: /Photo walks/,
  flowers: /Arrange flowers/,
  watch: /Climb Watch Light/,
  red: /Island Line/,
  cycle: /bicycle/,
  blue: /Blue Line/,
  coffee: /Garden table/,
  wheel: /Ride wheel/,
  horse: /Ride carousel/,
  ring: /Ring Toss/,
  star: /Lucky Star/,
  comet: /trapeze/,
  race: /Race sailboats/,
  chess: /chess/,
  soccer: /football/,
  court: /tennis/,
  gantry: /crane/,
  bat: /Batting practice/,
  aerostat: /Balloon/,
  plane: /Floatplane/,
  butterfly: /Photograph /,
  mural: /Meadowgold/,
  moons: /sky organ/,
}
const condition = (ok, ...what) => {
  if (!ok) issues.push(what.join(' '))
}
try {
  const page = await browser.newPage({
    hasTouch: coarse,
    reducedMotion: 'reduce',
    viewport: coarse ? { width: 390, height: 844 } : { width: 1216, height: 720 },
  })
  page.setDefaultTimeout(480000)
  page.on('pageerror', (e) => {
    console.log('ERROR', e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const s = m.text().slice(0, 1800)
      console.log(s)
      errors.push(s)
    }
  })
  const site = await oneFile(page, root + '/index.html')
  const direct = args.includes('links')
  await page.goto(site.root + '?still&site=34' + (direct ? '&visit=fluke' : '') + (probe ? '&calc' : ''), {
    waitUntil: 'commit',
  })
  await page.waitForFunction(() => window.ready)
  console.log('ready', probe, coarse)
  const shot = async (name) => {
    if (probe && !args.includes('debug')) return
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95 })
    views.push(name)
  }
  const trace = async (code) => {
    if (args.includes('debug'))
      console.log(code, await state(), await page.evaluate(() => document.activeElement.id))
  }
  const key = async (s) => {
    await page.keyboard.press(s)
    await trace(s)
  }
  const tap = async (sel) => {
    await (coarse ? page.tap(sel) : page.click(sel))
    await trace(sel)
  }
  const state = () =>
    page.evaluate(() => {
      const $ = (id) => document.getElementById(id)
      return {
        tab: $('wkGroup').textContent,
        key: $('wkPlaces').querySelector('[aria-current="true"]')?.dataset.way,
        light: $('wkLight').getAttribute('aria-pressed'),
        open: $('menu').open && !$('weekend').hidden,
        count: $('wkShelf').textContent.trim(),
        chosen: $('wkHeart').getAttribute('aria-pressed'),
      }
    })
  const render = async (n = 3) =>
    page.evaluate((n) => {
      const { p, move, frame, settings, blocked, renderer } = check
      for (let i = 0; i < n; i++) move(1 / 60)
      frame(performance.now(), undefined, p.now)
      const $ = (id) => document.getElementById(id)
      const gl = renderer.getContext()
      return {
        x: p.x,
        y: p.y,
        z: p.z,
        kind: p.mode,
        act: p.pastime?.kind,
        place: $('place').textContent,
        bearing: !$('bearing').hidden && $('bearing').textContent.trim(),
        label: $('elevator').hidden ? '' : $('liftlabel').textContent,
        lost: gl.isContextLost(),
        error: gl.getError(),
        pod: !!p.pod,
        dive: !!p.dive,
        cruise: !!p.cruise,
        light: settings.hour,
        weather: settings.weather,
        wall: blocked(p.x, p.y, p.z, 0.267),
        open: $('menu').open,
        draws: renderer.info.render.calls,
      }
    }, n)
  const enter = async (i = 0) => {
    if (coarse || i % 7 === 6) {
      if (coarse) {
        await key('t')
        await tap('#wkSettings')
      } else await tap('#wkOpen')
    } else await key('9')
    assert.equal((await state()).open, true)
  }
  const pick = async (c) => {
    const pageIndex = Math.floor(c.id / count)
    if ((await state()).tab !== sections[pageIndex])
      await tap('#wkTopics button:nth-child(' + (1 + pageIndex) + ')')
    await tap('#wkPlaces [data-way="' + c.key + '"]')
    assert.equal((await state()).key, c.key)
  }
  if (direct) {
    const start = await render()
    assert.match(start.label, expect.fluke)
    assert.equal(start.weather, 0)
    assert.equal(start.light, cards.find((x) => x.key === 'fluke').hour)
    assert.equal(await page.evaluate(() => localStorage.getItem('meridian-weekend-v1')), null)
    await shot('entrance')
  }
  await page.evaluate((probe) => {
    document.getElementById('hud').hidden = false
    Object.assign(check.settings, { hour: 11.716, weather: 1, scale: probe ? '.4' : '.872' })
  }, probe)
  await render()
  await key('/')
  await tap('#wkHelp')
  assert.equal((await state()).key, 'fluke')
  await shot('entry')
  await tap('#wkHeart')
  await key('ArrowRight')
  await tap('#wkHeart')
  await key('ArrowRight')
  await tap('#wkShelf')
  await shot('shelf')
  await key('Home')
  await key('Shift+ArrowDown')
  assert.equal((await state()).key, 'fluke')
  await shot('saved')
  await tap('#wkLight')
  await tap('#wkGo')
  const unchanged = await render()
  assert.equal(unchanged.weather, 1)
  assert.equal(unchanged.light, 11.716)
  await enter()
  await tap('#wkLight')
  await pick(cards[6])
  await key('g')
  const pin = await render()
  assert(pin.bearing)
  assert.equal(pin.x, unchanged.x)
  await shot('bearing')
  await tap('#bearing')
  await enter()
  const pad = await page.evaluate(() => {
    const p1 = {
      id: 'Highlights test',
      index: 0,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      connected: true,
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })),
    }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [p1] })
    const { frame, p } = check
    const items = []
    let t = performance.now()
    for (const k of [15, 13, 2, 11, 11, 1]) {
      for (let j = 1; j >= 0; j--) {
        p1.buttons[k].value = j
        p1.buttons[k].pressed = !!j
        frame((t += 53), undefined, p.now)
      }
      const $ = (id) => document.getElementById(id)
      items.push([
        $('wkPlaces').querySelector('[aria-current="true"]').dataset.way,
        $('wkHeart').getAttribute('aria-pressed'),
        $('wkLight').getAttribute('aria-pressed'),
        $('menu').open,
      ])
    }
    delete navigator.getGamepads
    return items
  })
  console.log('pad', pad)
  assert.equal(pad[0][0], 'flowers')
  assert.equal(pad[1][0], 'watch')
  assert.equal(pad[2][1], 'true')
  assert.equal(pad[3][2], 'false')
  assert.equal(pad[4][2], 'true')
  assert.equal(pad[5][3], false)
  const requested = args
    .find((q) => q.startsWith('only='))
    ?.slice(5)
    .split(',')
  for (const c of cards) {
    if (requested && !requested.includes(c.key)) continue
    const link = new URL(travelLink(c), site.root)
    const choice = requestedCard(link.searchParams)
    assert.equal(choice, c)
    if (direct) {
      await page.evaluate((c) => check.landAtActivity(c), choice)
      if (c.id % 6 === 0) {
        await enter(c.id)
        assert.equal((await state()).key, c.key)
        await shot('chapter' + c.id)
        await key('Escape')
      }
    } else {
      await enter(c.id)
      await pick(c)
      if (c.id % 6 === 0) await shot('chapter' + c.id)
      if (coarse || c.id % 2) await tap('#wkGo')
      else await key('Enter')
    }
    const a = await render()
    visited.push({ key: c.key, ...a })
    console.log(c.id, c.key, a.kind, a.place, a.label, a.wall ? 'blocked' : '', a.draws)
    condition(!a.open && Number.isFinite(a.x + a.y + a.z) && !a.lost && !a.error, c.key, 'travel')
    condition(probe || a.draws > 0, c.key, 'no draws')
    condition(
      c.key === 'orbit' || (Math.abs(a.light - c.hour) < 0.001 && a.weather === 0),
      c.key,
      'atmosphere',
      a.light,
      a.weather,
    )
    if (c.key === 'orbit') condition(a.pod, c.key, 'pod')
    else if (c.key === 'bridge') condition(a.cruise && a.kind === 'drive', c.key, 'drive')
    else if (c.key === 'reef') condition(a.dive, c.key, 'dive')
    else {
      condition(!a.wall, c.key, 'obstacle')
      if (c.button === 'X') condition(!!a.label, c.key, 'no nearby action')
    }
    if (c.key in expect) condition(expect[c.key].test(a.label), c.key, 'unexpected action', a.label)
    assert.deepEqual(errors, [])
    await shot(c.key)
    if (
      args.includes('play') &&
      ['dog', 'wheel', 'fluke', 'flowers', 'cycle', 'watch', 'red', 'orbit', 'reef', 'bat'].includes(c.key)
    ) {
      await key(c.button.toLowerCase())
      const b = await render(27)
      demos.push({ key: c.key, ...b })
      await shot('in-' + c.key)
      console.log('action', c.key, b.act, b.kind)
      await key(c.button.toLowerCase())
      await render(4)
    }
  }
  condition(site.requests.length === 1, 'Requests', ...site.requests)
  console.log('issues', issues)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log('verified', visited.length, 'landings', views.length, 'shots')
} finally {
  writeFileSync(out + '/result.json', JSON.stringify({ issues, errors, visited, demos, views }, null, 2))
  await browser.close()
}
