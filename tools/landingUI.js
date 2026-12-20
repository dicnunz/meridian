// Exercise an unpaused start with no development API or privileged access
// to the world. In the late case, time the last selection immediately after
// submission of the first full frame and before the GPU fence is released.
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import { oneFile } from './isolated.js'
import { entrances, localTime } from '../src/entryRoutes.js'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const [root = 'dist', out = 'qa/boarding', id = 'flight', when = 'late', device = 'mouse'] =
  process.argv.slice(2)
const touch = device === 'touch'
const chosen = entrances.find((e) => e.id === id)
assert(chosen, 'Unknown entrance ' + id)
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
const errors = [],
  log = { errors, id, when, device }
try {
  const page = await browser.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1024, height: 576 },
    hasTouch: touch,
    isMobile: touch,
  })
  page.setDefaultTimeout(450000)
  const local = await oneFile(page, root + '/index.html')
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(-680))
  })
  await page.addInitScript(
    ({ when, id }) => {
      const api = WebGL2RenderingContext.prototype
      const fence = api.fenceSync
      window.progress = []
      const $ = (id) => document.getElementById(id)
      let seen = ''
      new MutationObserver((_, observer) => {
        const stage = window.ready ? 'playing' : $('loadmsg')?.textContent
        if (!stage || stage === seen) return
        seen = stage
        window.progress.push([
          stage,
          Math.round(performance.now()),
          parseInt($('loading')?.style.getPropertyValue('--stages') || '0', 10),
        ])
        if (window.ready) observer.disconnect()
      }).observe(document, { subtree: true, childList: true, attributes: true })
      api.fenceSync = function (...args) {
        const ticket = fence.apply(this, args)
        if (
          when === 'late' &&
          !window.afterFirst &&
          $('loadmsg')?.textContent === 'Lighting the first view'
        ) {
          window.afterFirst = {
            ready: !!window.ready,
            active: document.querySelector('[data-start][aria-pressed="true"]').dataset.start,
          }
          document.querySelector('[data-start="' + id + '"]').click()
          window.afterFirst.next = document.querySelector('[data-start][aria-pressed="true"]').dataset.start
        }
        return ticket
      }
    },
    { when, id },
  )
  const shot = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 95, timeout: 90000 })
  const tap = async (sel) => {
    const b = page.locator(sel)
    if (touch) await b.tap()
    else await b.click()
  }
  const query = when === 'preset' ? '?start=' + id : ''
  await page.goto(local.root + query, { waitUntil: 'commit' })
  await page.waitForSelector('#arrivalOptions')
  log.first = await page.getAttribute('[data-start][aria-pressed=true]', 'data-start')
  const prior = when === 'late' ? (id === 'city' ? 'farm' : 'city') : id
  assert.equal(log.first, when === 'preset' ? id : 'city')
  await tap('#arrivalSound')
  assert.equal(await page.getAttribute('#arrivalSound', 'aria-pressed'), 'true')
  await tap('[data-start="' + prior + '"]')
  await page.keyboard.press('5')
  assert.equal(await page.getAttribute('[data-start][aria-pressed=true]', 'data-start'), prior)
  await shot('opening')
  await page.waitForFunction(
    () => window.ready || document.getElementById('loading').hasAttribute('data-failed'),
  )
  log.ready = await page.evaluate(() => {
    const $ = (id) => document.getElementById(id)
    return {
      ready: !!window.ready,
      progress: window.progress,
      error: $('loadmsg').textContent,
      menu: $('menu').open,
      hidden: $('loading').hidden,
      late: window.afterFirst,
      place: $('place').textContent,
      world: typeof window.check,
      coords: $('coords').textContent,
      time: $('time').textContent,
      status: $('audio').getAttribute('aria-pressed'),
      tour: !$('tourbar').hidden,
      sound: $('tourAudio').getAttribute('aria-pressed'),
      shot: $('shot').textContent,
      walk: $('walk').classList.contains('active'),
      fly: $('fly').classList.contains('active'),
      locked: $('hud').inert || $('tourbar').inert,
    }
  })
  console.log(log.ready)
  writeFileSync(out + '/landing.json', JSON.stringify(log, null, 2))
  await shot('landing')
  const state = log.ready
  assert(state.ready && state.hidden && !state.menu && !state.locked)
  if (when === 'late') assert.deepEqual(state.late, { ready: false, active: prior, next: id })
  const stages = state.progress.map((row) => row[2])
  assert.deepEqual(stages.slice(0, 7), [0, 1, 2, 3, 4, 5, 6])
  assert.deepEqual(stages.slice(-2), [9, 9])
  assert.deepEqual(
    stages,
    stages.toSorted((a, b) => a - b),
  )
  assert.equal(state.world, 'undefined')
  assert.equal(state.tour, id === 'tour')
  assert.equal(state.sound, 'true')
  assert.equal(state.status, 'true')
  if (id === 'tour') {
    assert(state.shot)
    await tap('#tourPlay')
    await tap('#tourNext')
    await page.waitForFunction((prev) => document.getElementById('shot').textContent !== prev, state.shot)
    await tap('#take')
    assert(await page.isHidden('#tourbar'))
  } else {
    assert.equal(state.time, localTime(chosen.hour))
    assert.equal(state.walk, id !== 'flight')
    assert.equal(state.fly, id === 'flight')
    if (id === 'farm') assert.equal(state.place, chosen.name)
    await page.keyboard.down('w')
    try {
      await page.waitForFunction(
        (prev) => document.getElementById('coords').textContent !== prev,
        state.coords,
        { timeout: 50000 },
      )
    } finally {
      await page.keyboard.up('w')
    }
  }
  await tap('#audio')
  assert.equal(await page.getAttribute('#tourAudio', 'aria-pressed'), 'false')
  await tap('#helpBtn')
  await page.waitForSelector('#menu[open]')
  await shot('controls')
  await page.keyboard.press('Escape')
  const context = await page.evaluate(() => {
    const gl = document.getElementById('game').getContext('webgl2')
    return gl.isContextLost() || gl.getError()
  })
  assert.equal(context, 0)
  assert.deepEqual(local.requests, [local.root])
  assert.deepEqual(errors, [])
  console.log(id, when, device, 'passed')
} finally {
  writeFileSync(out + '/landing.json', JSON.stringify(log, null, 2))
  await browser.close()
}
