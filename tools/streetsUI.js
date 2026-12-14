import { oneFile } from './isolated.js'
import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { bell } from '../src/bell/survey.js'
import { setHeightMap } from '../src/land.js'
import { ridge } from '../src/borough/grade.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { signals } from '../src/borough/semaphore.js'
import { clearance } from '../src/borough/space.js'
import { streetKit } from '../src/borough/easement.js'
import { treeWalk } from '../src/borough/planting.js'
import { nextWindow } from '../src/borough/walkCall.js'
import { roadworks } from '../src/borough/works.js'
import { tiles, registerGround, districts } from '../src/borough/feet.js'
const [root = 'dist', out = 'qa/streetUI', terrain = 'qa/city.rgba'] = process.argv.slice(2)
setHeightMap(fs.readFileSync(terrain))
for (let [g] of roadworks(ridge())) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
const solid = clearance(),
  surface = (x, z, h) => districts(x + bell.x, z + bell.z, h)
const street = streetPlan(surface, solid, signals()),
  trees = treeWalk(surface, solid, street)
const kit = streetKit(surface, solid, null, trees)
const range = (s) => Math.hypot(s.entry[0] - 72, s.entry[1])
const sites = kit.fronts.slice().sort((a, b) => range(a) - range(b))
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 1170, height: 676 }, hasTouch: true })
  const file = await oneFile(page, root + '/index.html')
  page.setDefaultTimeout(340000)
  const errors = []
  const report = (e) => {
    errors.push(String(e))
    console.log(String(e).slice(-1411))
  }
  page.on('pageerror', report)
  page.on('console', (m) => {
    if (m.type() === 'error') report(m.text())
  })
  const begin = Date.now()
  await page.goto(file.root + '?still&site=0', { waitUntil: 'commit' })
  await page.waitForFunction(() => window.ready)
  console.log('ready', Date.now() - begin)
  const key = (k = 'x') => page.keyboard.press(k)
  const plot = (x, z, yaw, pitch = -0.32) =>
    page.evaluate((a) => check.landAt(...a), [x + bell.x, z + bell.z, yaw, pitch])
  const visit = (kind) => {
    const s = sites.find((v) => v.type === kind)
    return plot(...s.entry, -s.a, kind === 'rack' ? -0.526 : -0.342)
  }
  const snap = (name) => page.screenshot({ path: out + '/' + name + '.jpg', quality: 92 })
  async function frame(name, elapsed = 0, code = '', clock = null) {
    const v = await page.evaluate(
      ([elapsed, code, clock]) => {
        let { settings, p, move, frame, renderer, keys, blocked } = check
        Object.assign(settings, { hour: 15.71, fov: 63, scale: '1', weather: 1 })
        const el = (id) => document.getElementById(id)
        if (code) keys.add(code)
        for (let i = 0; i < Math.round(elapsed * 60); i++) move(1 / 60)
        if (code) keys.delete(code)
        frame(performance.now(), undefined, clock ?? p.now)
        const gl = renderer.getContext()
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        return {
          clock: p.now,
          action: el('elevator').hidden ? '' : el('liftlabel').textContent,
          mode: p.mode,
          trip: p.bike?.distance,
          loan: p.bike?.dock,
          sitting: p.cafeSeat?.spot.street,
          call: p.atSignal?.at,
          destination: p.courier?.satchel?.stops[p.courier.leg].spot,
          done: p.delivery?.finished,
          guide: el('errand').hidden ? '' : el('errandName').textContent,
          gl: gl.getError(),
          stuck: blocked(p.x, p.y, p.z, 0.293),
        }
      },
      [elapsed, code, clock],
    )
    console.log(name, JSON.stringify(v))
    if (name) await snap(name)
    assert.equal(v.gl, 0)
    assert.equal(errors.length, 0)
    return v
  }
  await visit('rack')
  let v = await frame('bike')
  assert.equal(v.action, 'Borrow bicycle')
  await key()
  v = await frame('pedal', 1.283, 'KeyW')
  assert(v.loan && v.mode === 'bike' && v.trip > 1.03)
  await page.tap('#elevator')
  v = await frame('back', 0.07)
  assert(v.mode === 'walk' && !v.stuck)
  await visit('bench')
  assert.equal((await frame('bench')).action, 'Sit on bench')
  await page.tap('#elevator')
  v = await frame('sit', 1.2)
  assert(v.sitting && v.action === 'Stand up')
  await key()
  v = await frame('', 0.01)
  assert(!v.sitting && !v.stuck)
  await visit('press')
  assert.equal((await frame('news')).action, 'Read the Arc')
  await key()
  await page.waitForSelector('#reading', { state: 'visible', timeout: 10000 })
  await snap('edition')
  await key('Escape')
  const near = (v) => Math.hypot(v.pair[0][0] - 68.5, v.pair[0][2])
  const post = street.crossings
    .filter((v) => nextWindow(v.l, 9)?.at > 12)
    .sort((a, b) => near(a) - near(b))[0]
  const [x, h, z, a] = post.pair[0]
  await plot(x + Math.sin(a) * 1.683, z + Math.cos(a) * 1.683, -a, -0.038)
  v = await frame('cross', 0, '', 9)
  assert.equal(v.action, 'Request crossing')
  await key()
  v = await frame('wait', 0.071)
  assert(v.call && v.action.startsWith('Walk in '))
  v = await frame('walk', 0, '', v.call + 0.231)
  assert(v.action.startsWith('Walk · '))
  await visit('postal')
  v = await frame('post')
  assert(v.action.includes('3 stops'))
  await key()
  v = await frame('satchel', 0.743)
  assert(v.guide && v.destination)
  for (let i = 0; i < 3; i++) {
    const [x, , z] = v.destination
    await plot(x, z, 0)
    v = await frame('deliver' + i, 0.301)
    assert(v.action.startsWith('Post '))
    await key()
    v = await frame('letter' + i, 0.762)
  }
  assert(v.done && !v.destination && !v.guide)
  console.log('Passed controls, route and article', Date.now() - begin)
} finally {
  await browser.close()
}
