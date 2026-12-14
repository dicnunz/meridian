import { chromium } from 'playwright'
import { launchOptions } from './chromium.js'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch(launchOptions())
const [root = 'dist', out = 'qa/stepsUI'] = process.argv.slice(2)
fs.mkdirSync(out, { recursive: true })
const errors = []
try {
  const page = await browser.newPage({ viewport: { width: 1184, height: 745 }, hasTouch: true })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (route) =>
    route.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  page.on('pageerror', (e) => {
    console.log(e)
    errors.push(String(e))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 1040))
      errors.push(m.text().slice(0, 700))
    }
  })
  await page.addInitScript(() => {
    const start = AudioBufferSourceNode.prototype.start
    window.footnotes = 0
    AudioBufferSourceNode.prototype.start = function () {
      const b = this.buffer
      if (b?.sampleRate === 24000 && b.numberOfChannels === 1 && b.duration < 0.5) window.footnotes++
      return start.apply(this, arguments)
    }
  })
  await page.goto('http://127.0.0.1:3000/?still&site=3')
  await page.waitForFunction(() => window.ready)
  await page.keyboard.press('b')
  const take = async (name, n = 0, keys = [], pose = {}, at, options = {}) => {
    const state = await page.evaluate(
      ({ n, keys, pose, at, options }) => {
        const { move, p, landAt, settings, frame, U, scene } = check
        if (at) landAt(...at)
        Object.assign(settings, options)
        Object.assign(p, pose)
        for (let code of keys) check.keys.add(code)
        for (let i = 0; i < n; i++) move(1 / 60)
        check.keys.clear()
        frame(performance.now(), undefined, p.now)
        const actor = scene.children.find((a) => a.userData.kind === 'first person')
        return {
          count: U.shoeCount.value,
          where: [p.x, p.y, p.z].map((v) => v.toFixed(2)),
          contact: p.contactStep?.groundType,
          events: window.footnotes,
          traces: p.impact || 0,
          first: actor?.visible,
          back: p.hiker?.backing,
          air: p.hiker?.air,
          mode: p.mode,
        }
      },
      { n, keys, pose, at, options },
    )
    console.log(name, JSON.stringify(state))
    assert(!errors.length, errors.join('\n'))
    await page.screenshot({ path: out + '/' + name + '.jpg', quality: 95, timeout: 98200 })
    return state
  }
  const fwd = ['KeyW']
  const first = await take('mountain', 0, [], { footView: false }, [-35150, 9235, 0, -0.56], {
    scale: '1',
    hour: 15.76,
    weather: 1,
    fov: 64,
  })
  const path = await take('treads', 171, fwd, { pitch: -1.516 })
  assert(path.first && path.count >= 6 && path.contact === 'snow' && path.traces > 4)
  const jump = await take('leap', 17, ['KeyW', 'Space'])
  assert.equal(path.traces, jump.traces)
  assert(jump.air > 0.85)
  const landing = await take('landing', 57, [])
  const turn = await take('trace', 61, [], { yaw: Math.PI, pitch: -0.72 })
  assert(turn.count >= 6)
  const reverse = await take('reverse', 48, ['KeyS'], { pitch: -1.47 })
  assert(reverse.back)
  const third = await take('wanderer', 2, [], { footView: true, pitch: -0.442 })
  assert(!third.first)
  await take('pocket', 106, ['KeyW', 'KeyQ'], { pitch: -0.77, footView: false, yaw: Math.PI }, null, {
    scale: '.46',
  })
  const stages = [
    ['wheat', [60, -25190, 1.292, -0.372]],
    ['meadow', [48, -25191, 2.002, -0.37]],
    ['driveway', [5.67, -25187, 1.178, -0.21]],
    ['sand', [58, -25790, 1.49, -0.213]],
    ['storm', [0, -25180, -0.393, -0.42]],
  ]
  for (const [id, [x, z, a, tilt]] of stages) {
    const wet = id === 'storm'
    const walk = await take(
      id,
      131,
      fwd,
      { footView: false, rainLevel: wet ? 1 : 0, sheltered: false },
      [x, z, a, tilt],
      { scale: '1', hour: 14.67, weather: wet ? 3 : 0 },
    )
    const back = await take(id + 'back', 53, [], { yaw: a + Math.PI, pitch: -0.869 })
    assert(back.count > 0)
    if (id === 'wheat' || id === 'meadow')
      await take(id + 'side', 51, fwd, { footView: true, pitch: -0.363 })
  }
  assert((await page.evaluate(() => window.footnotes)) > 1)
  assert(!errors.length, errors.join('\n'))
  console.log('OK')
} finally {
  await browser.close()
}
