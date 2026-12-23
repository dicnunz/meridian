// Exercise the game's real standard-pad poll in a browser. Supply an
// instrumented actuator because no physical controller is plugged in.
import assert from 'node:assert/strict'
import { test } from './slipTrial.js'
await test(async (page) => {
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const r = await page.evaluate(() => {
    const { p, pollPad, paused, analog, move, landAt, piers } = check
    const events = []
    const buttons = Array.from({ length: 17 }, () => ({ value: 0, pressed: false }))
    const pad = {
      id: 'standard',
      index: 0,
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons,
      vibrationActuator: {
        playEffect(type, o) {
          events.push({ type, ...o })
          return Promise.resolve('complete')
        },
        reset() {
          events.push('stop')
          return Promise.resolve('complete')
        },
      },
    }
    Object.defineProperty(navigator, 'getGamepads', {
      configurable: true,
      value: () => (pad.connected ? [pad] : []),
    })
    let now = 0
    function frame() {
      now += 1000 / 60
      pollPad(now)
    }
    function set(i, v) {
      buttons[i].value = v
      buttons[i].pressed = v > 0.5
    }
    function hit(i) {
      set(i, 1)
      frame()
      set(i, 0)
      frame()
    }
    window.stick = { pad, events, frame, hit, set }
    const entered = paused()
    hit(0)
    const go = !paused() && !analog.jump
    const d = piers[0],
      s = 46.61,
      r = -2.043
    landAt(d.x + d.u * s - d.v * r, d.z + d.v * s + d.u * r, d.yaw, -0.31)
    check.nearby()
    const prompt = document.getElementById('verb').textContent
    hit(2)
    for (let k = 0; k < 132; k++) {
      frame()
      move(1 / 60)
    }
    const seated = p.mode === 'boat' && !p.slip
    set(7, 0.18)
    frame()
    const crawl = analog.moveY
    set(7, 1)
    for (let k = 0; k < 258; k++) {
      frame()
      move(1 / 60)
    }
    const speed = p.v
    set(7, 0)
    if (p.boat) p.boat.fender = { speed: 7.73, t: p.now }
    for (let k = 0; k < 14; k++) {
      frame()
      move(1 / 60)
    }
    const num = events.length
    hit(9)
    const stopped = paused() && !analog.active
    const last = events.at(-1)
    hit(9)
    const back = !paused()
    return {
      focus: document.hasFocus(),
      entered,
      go,
      prompt,
      seated,
      crawl,
      speed,
      num,
      last,
      stopped,
      back,
      events,
    }
  })
  console.log(r)
  assert(r.focus && r.entered && r.go && r.seated && r.crawl === -0.18 && r.speed > 6)
  assert(r.events.some((o) => o.type === 'dual-rumble' && o.strongMagnitude > 0.42))
  assert(r.last === 'stop' && r.stopped && r.back)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const safe = await page.evaluate(() => {
    const { p, analog } = check,
      { pad, events, frame, set } = stick
    const count = events.length
    p.now += 1
    p.boat.fender = { speed: 11.2, t: p.now }
    set(6, 0.22)
    for (let k = 0; k < 19; k++) {
      frame()
      p.now += 0.017
    }
    const light = analog.moveY
    pad.connected = false
    frame()
    return {
      count,
      n: events.length,
      neutral: !analog.active && !analog.moveX && !analog.moveY,
      hint: document.getElementById('key').textContent,
      light,
    }
  })
  console.log(safe)
  assert(safe.count === safe.n && safe.neutral && safe.hint === 'E' && safe.light === 0.22)
  assert.deepEqual(errors, [])
}, true)
