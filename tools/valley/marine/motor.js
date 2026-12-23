// Match the mechanical and acoustic states while changing direction,
// hitting spray, crossing into rain and completing a final park.
import { Vector4 } from 'three'
import assert from 'node:assert/strict'
import { sensors } from '../../../src/motors/onboard.js'
import { marineSensors, reduction } from '../../../src/valley/audio/propeller.js'
import { arcLimit, sweepMotor } from '../../../src/valley/keel/crank.js'
import { bladeSpindle, bladeTilt, screenAt } from '../../../src/valley/keel/pattern.js'
import { outboard } from '../../../src/valley/keel/outboard.js'

const { PI, sin, cos, max, min, abs, exp, hypot } = Math
let back = 0,
  clips = 0,
  sweeps = 0,
  samples = 0,
  top = 0,
  stud = 0,
  fit = 0
const base = screenAt(0, 0),
  edge = screenAt(0, 1)
for (let j = 0; j <= 324; j++) {
  const a = arcLimit * cos((j * PI) / 162)
  for (let k = 0; k <= 96; k++) {
    const r = 0.051 + (0.288 * k) / 96
    const x = bladeSpindle[0] + r * sin(a)
    const y = bladeSpindle[1] + r * cos(a) * cos(bladeTilt)
    const z = bladeSpindle[2] + r * cos(a) * sin(bladeTilt)
    const g = (y - base[1]) / (edge[1] - base[1])
    const p = screenAt(x * 2, g)
    assert(g > 0.045 && g < 0.967 && abs(x) < 0.619)
    fit = max(fit, hypot(x - p[0], y - p[1], z - p[2]))
    stud++
  }
}
assert(fit < 0.00023)
for (const rate of [18, 24, 30, 50, 60, 72, 96, 120, 144, 180]) {
  const uv = new Vector4(0, 0, 0, 0)
  const wiper = sweepMotor(),
    input = sensors(),
    drive = outboard(uv),
    dt = 1 / rate
  let speed = 0,
    last = 0,
    n = 0,
    previous = 0
  const p = { mode: 'boat', boat: {}, heading: 0, yaw: 0, roll: 0, now: 0 }
  for (let i = 0; i <= rate * 28; i++) {
    const t = i * dt
    p.now = t
    p.v = (t < 12 ? 1 : -1) * 15 * sin((t * PI) / 12) ** 2
    p.boat.throttle = t < 12 ? 0.92 : -0.61
    p.boat.steer = 0.89 * sin(t * 0.771)
    p.boat.spray = t > 4 && t < 6 ? 0.67 : 0
    p.rainLevel = t > 8 && t < 21 ? 0.51 + 0.277 * sin(2.47 * t) : 0
    if (i === rate * 2) p.boat.fender = { speed: 9.4, t }
    if (i === rate * 4) delete p.boat.fender
    const wipe = wiper(p, t, dt)
    const u = input(p, t),
      s = marineSensors(p, t)
    drive(p, t, dt)
    const command = (s.stern ? -1 : 1) * s.rpm * s.idler
    const wanted = command + (speed - command) * exp(-dt / 0.086)
    const angle = last + ((command * dt + 0.086 * (speed - wanted)) * 2 * PI) / (60 * reduction)
    assert(abs(sin(angle) - sin(uv.w)) < 1e-9)
    assert(u.rpm === s.rpm && u.wipe === wipe.load)
    assert(abs(uv.x - p.boat.steer) < 1e-6)
    assert(uv.y >= 0 && uv.y <= 1 && Number.isFinite(uv.w))
    top = max(top, uv.y)
    if (u.reverseWiper) {
      assert(wipe.count === previous + 1)
      assert(wipe.phase >= PI === u.reverseWiper < 0)
      n++
      sweeps++
    } else assert(wipe.count === previous)
    previous = wipe.count
    if (angle < last) back++
    if (t > 24) assert(!wipe.rate && !wipe.phase && !u.wipe)
    last = angle % (2 * PI)
    speed = wanted
    samples++
  }
  assert(n > 16 && n % 2 === 0)
  clips++
}
assert(back > samples * 0.4)
console.log({ clips, samples, sweeps, back, top, stud, fit })
