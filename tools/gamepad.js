import { launchOptions } from './chromium.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { radial } from '../src/controller.js'
for (let k = 0; k < 180; k++) {
  const a = (Math.PI * k) / 90
  const probe = (r) => radial(Math.cos(a) * r, Math.sin(a) * r)
  assert.deepEqual(probe(0.137), [0, 0])
  let prev = 0
  for (let j = 0; j < 135; j++) {
    const v = probe(j * 0.01),
      d = Math.hypot(...v)
    assert(d <= 1.0000001 && d >= prev - 0.000001)
    prev = d
  }
}
const root = process.argv[2] || 'dist'
const browser = await chromium.launch(launchOptions())
try {
  const page = await browser.newPage({ viewport: { width: 747, height: 483 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(420000)
  await page.route('http://127.0.0.1:3000/**', (r) =>
    r.fulfill({ path: root + '/index.html', contentType: 'text/html' }),
  )
  await page.goto('http://127.0.0.1:3000/?still')
  await page.waitForFunction(() => window.ready)
  const input = await page.evaluate(() => {
    let { p, move, frame, mode, settings, places, visit, landAt } = check
    settings.scale = '.4'
    const pad = {
      id: 'Simulated standard layout',
      index: 0,
      mapping: 'standard',
      connected: true,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    }
    Object.defineProperty(navigator, 'getGamepads', { value: () => [pad] })
    let now = performance.now(),
      step = 0
    const id = (k) => document.getElementById(k)
    const checkOK = (truth, k) => {
      if (!truth)
        throw new Error(
          k +
            ' at ' +
            step +
            ' ' +
            JSON.stringify([
              p.x,
              p.y,
              p.z,
              p.mode,
              p.yaw,
              p.v,
              p.zoom,
              id('menu').open,
              document.activeElement.id,
            ]),
        )
      samples.push(k)
    }
    const samples = []
    function tick(n = 1) {
      while (n-- > 0) move(1 / 60)
    }
    function poll(buttons = [], axes = [], time = 36) {
      pad.axes = [0, 0, 0, 0].map((_, i) => axes[i] || 0)
      for (let [i, key] of pad.buttons.entries()) {
        key.pressed = buttons.includes(i)
        key.value = key.pressed ? 1 : buttons[i] === 0.47 ? 0.47 : 0
      }
      now += time
      frame(now, undefined, 9 + step++ * 0.032)
    }
    const tap = (b) => {
      poll([b])
      poll()
    }
    const x = p.x,
      z = p.z
    poll([], [0.053, 0.059, 0.036, 0.049])
    tick(10)
    checkOK(Math.hypot(p.x - x, p.z - z) < 0.01, 'Dead zone')
    const yaw = p.yaw
    poll([], [0.124, -0.911, 0.461, 0.406])
    tick(40)
    checkOK(Math.hypot(p.x - x, p.z - z) > 0.81 && p.yaw > yaw + 0.2, 'Walk and look')
    poll([6])
    checkOK(p.zoom === 4, 'Hold to zoom')
    poll()
    checkOK(p.zoom === 1, 'Restore zoom')
    tap(14)
    checkOK(p.mode === 'drive', 'Start driving')
    poll([7])
    tick(62)
    checkOK(p.v > 5.9, 'Throttle')
    const lastV = p.v
    poll([0])
    tick(36)
    checkOK(p.v < lastV * 0.32, 'Brake')
    tap(3)
    checkOK(p.driveCam === 1, 'Driving camera')
    tap(5)
    checkOK(!!p.cruise, 'Cruise')
    tap(12)
    const low = p.y
    poll([7])
    tick(52)
    checkOK(p.y > low + 36 && p.mode === 'fly', 'Ascend')
    const upper = p.y
    poll([6])
    tick(68)
    checkOK(p.y < upper - 12, 'Descend')
    tap(15)
    checkOK(p.mode === 'rail' && p.rail, 'Board train')
    tap(3)
    checkOK(p.rail, 'Change train view')
    tap(13)
    checkOK(p.mode === 'walk', 'Return to ground')
    tap(8)
    checkOK(id('menu').open && !id('atlas').hidden, 'Open map')
    tap(13)
    const index = [...id('destinations').children].indexOf(document.activeElement)
    checkOK(index >= 0, 'Choose landmark')
    tap(3)
    tap(0)
    checkOK(!id('menu').open && Math.hypot(p.x - places[index].x, p.z - places[index].z) < 28, 'Travel')
    tap(9)
    const before = settings.hour
    tap(15)
    checkOK(id('menu').open && !id('settings').hidden && settings.hour !== before, 'Adjust time')
    tap(13)
    tap(13)
    tap(15)
    checkOK(settings.weather === 1, 'Adjust weather')
    tap(5)
    checkOK(id('padHelp').open && !id('help').hidden, 'Controls')
    tap(1)
    checkOK(!id('menu').open, 'Close modal')
    tap(9)
    tap(12)
    checkOK(document.activeElement.id === 'garageBtn', 'Find garage')
    tap(0)
    checkOK(!id('garage').hidden && document.activeElement.id === 'model', 'Enter garage')
    tap(15)
    tap(4)
    tap(13)
    tap(14)
    tap(13)
    tap(0)
    checkOK(
      p.mode === 'drive' && p.model === 7 && p.paint === 2 && p.driveCam === 3 && !id('menu').open,
      'Choose car and paint',
    )
    visit(places[11])
    poll()
    tap(2)
    checkOK(p.derby, 'Start practice')
    poll([], [0.676, -0.631])
    tick(7)
    const aim = p.derby.aim
    tap(0)
    checkOK(aim !== 0 && p.derby, 'Aim and swing')
    tap(1)
    checkOK(!p.derby, 'Leave practice')
    landAt(-22050.696, 29671.28, 0)
    poll()
    tap(2)
    tick(79)
    checkOK(p.cafeSeat?.t === 1, 'Sit')
    tap(1)
    checkOK(!p.cafeSeat, 'Stand')
    poll([], [0.5, 0, 0.81, 0.11])
    const facing = p.yaw
    pad.connected = false
    poll()
    tick(40)
    checkOK(p.yaw === facing && id('padHint').hidden, 'Disconnect')
    return samples
  })
  console.log(input.join(', '))
  assert(!errors.length, errors.join('\n').slice(0, 1800))
} finally {
  await browser.close()
}
