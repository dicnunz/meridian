import assert from 'node:assert/strict'
import { dynamics, newDrive, rockBody } from '../../src/motors/dynamics.js'
import { ride } from '../../src/motors/ride.js'
import { fleet } from '../../src/motors/tuning.js'
import { turnTime } from '../../src/works/admission.js'
import { gamepadFeedback, contactForce } from '../../src/valley/padFeedback.js'

function logger() {
  let resets = 0,
    log = [],
    t = 0
  const device = {
    reset() {
      resets++
    },
    playEffect(id, o) {
      assert.equal(id, 'dual-rumble')
      assert(o.strongMagnitude > 0 && o.strongMagnitude < 0.75)
      assert(o.weakMagnitude > 0 && o.weakMagnitude < 0.63)
      assert(o.startDelay === 0 && o.duration >= 35 && o.duration <= 140)
      if (log.length) assert(t - log.at(-1).t >= 76 - 1e-6)
      log.push({ t, ...o })
      return Promise.resolve('complete')
    },
  }
  const h = gamepadFeedback(turnTime)
  return {
    log,
    h,
    get resets() {
      return resets
    },
    tick(player, ms, fresh) {
      t = ms
      h.press({ id: 'pad', index: 0, vibrationActuator: fresh ? { ...device } : device }, player, ms)
    },
  }
}

const responses = []
for (const hz of [10, 20, 24, 30, 50, 60, 72, 90, 120, 144, 165, 240]) {
  const e = logger()
  const p = { mode: 'walk', valveHand: { at: 0.385 }, now: 0 }
  for (let i = 0; i < 2 * hz; i++) {
    p.now = i / hz
    e.tick(p, p.now * 1000)
  }
  assert.equal(e.log.length, 2)
  const key = e.log.length
  p.valveHand = null
  p.contactStep = { time: 2, landing: 0.74, groundType: 'tile' }
  for (let i = 0; i < hz; i++) {
    p.now = 2 + i / hz
    e.tick(p, p.now * 1000, true)
  }
  assert.equal(e.log.length, key + 1)
  p.mode = 'boat'
  p.boat = { fender: { speed: 8, t: 3 }, spray: 0.623 }
  for (let i = 0; i < hz; i++) {
    p.now = 3 + i / hz
    e.tick(p, p.now * 1000, true)
  }
  assert.equal(e.log.length, key + 2)
  e.h.quiet()
  e.h.quiet()
  assert.equal(e.resets, 1)
  const gear = logger()
  let drive = 0,
    contact = 0
  for (let model = 0; model < 8; model++) {
    const c = { mode: 'drive', heading: 0, yaw: 0, v: 0, y: 0, model, trip: 0, now: 0 }
    const w = newDrive(c)
    const step = 1 / hz
    const at = gear.log.length
    for (let i = 0; i < 8 * hz; i++) {
      c.now = i * step + model * 10
      if (i === 0) w.last = c.now
      if (i === 6 * hz) rockBody(w, 9, 1, c.now)
      dynamics(c, step, i < hz ? 0 : 1, 0, false, false, 0, i >= 4 * hz && i < 5 * hz ? 0.81 : 0)
      ride(c, w, step, fleet[model].softness)
      gear.tick(c, c.now * 1000, i % 3 === 2)
      if (i < hz) assert.equal(gear.log.length, at)
    }
    const pulses = gear.log.slice(at)
    assert(pulses.length > 0)
    const close = pulses.filter((o) => o.strongMagnitude > 0.49)
    assert.equal(close.length, 1)
    drive += pulses.length
    contact += close.length
  }
  responses.push([hz, drive, contact])
}
const motion = gamepadFeedback(turnTime)
const scene = { mode: 'boat', now: 1, boat: { fender: { t: 1, speed: 1 } } }
let fails = 0
for (const device of [
  null,
  {},
  {
    get vibrationActuator() {
      throw Error('missing')
    },
  },
  {
    vibrationActuator: {
      playEffect() {
        fails++
        throw Error('unavailable')
      },
    },
  },
  {
    vibrationActuator: {
      playEffect() {
        fails++
        return Promise.reject(Error('unavailable'))
      },
      reset() {
        throw Error()
      },
    },
  },
]) {
  for (let k = 0; k < 3; k++) {
    scene.now++
    scene.boat.fender.t = scene.now
    motion.press(device, scene, scene.now * 1000)
    await Promise.resolve()
  }
  motion.quiet()
}
assert.equal(fails, 2)
assert(!contactForce({ mode: 'drive' }, turnTime))
console.log('Gamepad signals. Poll Hz / road pulses / strong impacts', responses)
