import { launch } from './browser.js'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
const [name = 'opening', size = '1030', query = '', device = 'desk'] = process.argv.slice(2)
const mobile = device === 'touch'
const width = +size,
  height = mobile ? Math.round(width * 2.03) : Math.round((width * 9) / 16)
const dir = 'qa/' + name
mkdirSync(dir, { recursive: true })
const app = await launch({ width, height, query, instrument: true, isMobile: mobile, hasTouch: mobile })
const { page, warnings, errors, outside, hash } = app
const record = { hash, query, width, height, steps: [], warnings, errors, outside }
const save = () => writeFileSync(dir + '/live.json', JSON.stringify(record, null, 1))
async function stamp(label) {
  const state = await page.evaluate(() => {
    const $ = (k) => document.getElementById(k)
    return {
      time: Math.round(performance.now()),
      ready: !!window.ready,
      failed: $('loading').hasAttribute('data-failed'),
      load: $('loadmsg').textContent,
      entered: $('loading').hidden,
      locked: !!document.pointerLockElement,
      paused: $('pause').open,
      game: [$('game')?.width, $('game')?.height],
      action: $('use').hidden ? null : $('use').textContent.trim(),
      sound: $('mix').textContent,
      old: ['hud', 'tourbar', 'help', 'atlas', 'weekend'].map($).filter(Boolean).length,
      mobile: !$('mobile').hidden,
    }
  })
  console.log(label, state)
  record.steps.push({ label, ...state })
  save()
  assert(!state.failed && !state.old)
  await page.screenshot({ path: dir + '/' + label + '.jpg', type: 'jpeg', quality: 94 })
  return state
}
const tick = (count = 2) =>
  page.evaluate(
    (n) =>
      new Promise((resolve) => {
        function step() {
          if (n-- > 0) requestAnimationFrame(step)
          else resolve()
        }
        step()
      }),
    count,
  )
const tap = async (tok) => (mobile ? page.tap('#' + tok) : page.click('#' + tok))
try {
  await page.waitForSelector('#plate')
  await stamp('loading')
  record.load = await app.ready()
  record.boot = await page.evaluate(() => window.__qaBoot)
  await stamp('title')
  await tap('enter')
  await page.waitForFunction(() => document.querySelector('#loading').hidden)
  const before = await stamp('hall')
  assert(before.entered && before.mobile === mobile && before.sound === 'On')
  if (mobile) {
    const cd = await page.context().newCDPSession(page)
    const push = (type, touchPoints) => cd.send('Input.dispatchTouchEvent', { type, touchPoints })
    await push('touchStart', [
      { x: 82, y: 490, id: 2 },
      { x: 321, y: 444, id: 5 },
    ])
    await push('touchMove', [
      { x: 87, y: 426, id: 2 },
      { x: 278, y: 466, id: 5 },
    ])
    await tick(4)
    await stamp('walk')
    await push('touchEnd', [])
    await tap('rest')
  } else {
    if (!before.locked) {
      await page.mouse.move(554, 298)
      await page.mouse.down()
    }
    await page.mouse.move(459, 310)
    if (!before.locked) await page.mouse.up()
    await page.keyboard.down('w')
    await tick(4)
    await stamp('walk')
    await page.keyboard.up('w')
    await page.keyboard.press('Escape')
  }
  await page.waitForSelector('#pause[open]', { timeout: 30000 })
  assert((await stamp('pause')).paused)
  await tap('sound')
  assert.equal(await page.locator('#mix').textContent(), 'Off')
  await tap('resume')
  await tick(4)
  assert(!(await stamp('resume')).paused)
  assert.equal(errors.length, 0)
} finally {
  record.boot = await page.evaluate(() => window.__qaBoot).catch(() => null)
  save()
  await app.finish()
}
