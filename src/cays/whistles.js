// The ferries use different fifths. You can recognise your boat
// from the shore without having to see the colour of the upperworks.
import { sailing } from './crossing.js'
import { passageTime } from './passage.js'
const { min, max, abs, sqrt } = Math
const frames = [{}, {}]
export function closestBoat(p, x, z, sound) {
  const time = passageTime(p) ?? 0
  let best
  for (let i = 0; i < 2; i++) {
    const q = sailing(i, time, frames[i])
    const dx = x - q.x,
      dz = z - q.z
    if (abs(dx) > 188 || abs(dz) > 188) continue
    const v = sound(q.x, q.z, 1.427, 21.77)
    if ((best && v.d > best.d) || v.d > 192) continue
    const aboard = p.pastime?.kind === 'ferry' && p.pastime.sea.id === q.id
    const decay = aboard && p.pastime.sea.clockRate === 0
    best = {
      ...v,
      id: q.id,
      trip: q.trip,
      aboard,
      gate: q.gate,
      age: q.elapsed,
      docked: q.docked,
      dwell: q.dwell,
      eta: q.eta,
      speed: decay ? 0 : q.velocity,
      shift: aboard ? 1 : 1 + (0.00292 * (q.vx * dx + q.vz * dz)) / max(1, v.d),
    }
  }
  return best
}
export function jetAudio(ctx, s) {
  let strikes = 0,
    ride = null,
    opening = false,
    prior,
    bell = 0,
    steps = 0,
    tap = 0,
    tick = 0,
    active = false,
    rush = 0
  const pan = ctx.createStereoPanner()
  pan.connect(s.bus)
  const motor = [
    [1, 0.042, 'sine'],
    [2, 0.0171, 'sine'],
    [4.073, 0.00549, 'triangle'],
    [6.961, 0.0034, 'sine'],
  ].map(([factor, level, tone]) => {
    const source = ctx.createOscillator(),
      gain = ctx.createGain()
    source.type = tone
    gain.gain.value = 0
    source.connect(gain).connect(pan)
    source.start()
    return { source, gain, factor, level }
  })
  function whistle(t, id, q, long = true) {
    const a = id ? 220 : 174.614
    const p = q.pan * 0.66
    const L = q.level
    const wind = long ? 1 : 0.567
    for (let [k, v, l] of [
      [0.5, 0.013, 1.01],
      [1, 0.085, 1.21],
      [1.502, 0.042, 1.26],
      [2.009, 0.032, 1.06],
      [3.008, 0.021, 0.967],
      [4.98, 0.009, 0.773],
    ]) {
      s.tap(t + 0.009 * k, a * k * 0.977, L * v, wind * l, p, 0.089, 1.021, 'sawtooth')
      s.tap(t + 0.013 * k, a * k * 0.993, L * v * 0.326, wind * l, p, 0.055, 1.012)
    }
    s.tap(t, 812, L * 0.045, 0.73 * wind, p, 0.111, 1, 'dust', 1.49)
    s.tap(t + 0.032, 2411, L * 0.071, 0.31, p, 0.049, 0.886, 'dust', 0.81)
  }
  function doors(t, q, open) {
    const vol = q.level * (open ? 0.76 : 0.94)
    for (let j = 0; j < 2; j++) {
      const t0 = t + 0.219 * j
      const f = open ? [622.254, 783.99][j] : [880, 587.33][j]
      s.tap(t0, f, 0.041 * vol, 0.87, q.pan, 0.011, 1)
      s.tap(t0, f * 2.0004, 0.016 * vol, 0.371, q.pan, 0.003)
    }
    s.tap(t + 0.062, 936, 0.069 * vol, 1.15, q.pan, 0.201, 1.3, 'dust', 0.71)
    s.tap(t + 0.056, 272, 0.016 * vol, 0.786, q.pan, 0.114, open ? 1.51 : 0.631, 'triangle')
    s.tap(t + 0.626, 386, 0.103 * vol, 0.211, q.pan, 0.007, 1, 'dust', 1.14)
    s.tap(t + 0.627, 83, 0.055 * vol, 0.372, q.pan, 0.002, 0.871)
  }
  function off(t) {
    if (!active) return
    active = false
    ride = null
    for (let m of motor) m.gain.gain.setTargetAtTime(0.000001, t, 0.111)
    prior = null
  }
  return function speak(e, t) {
    const q = e?.vessel
    if (!q) {
      off(t)
      return
    }
    const level = q.level
    pan.pan.setTargetAtTime(q.pan * 0.806, t, 0.076)
    const power = min(1, max(0, q.speed * 0.1061))
    const hz = (43.3 + 47.288 * power) * q.shift
    for (let m of motor) {
      m.source.frequency.setTargetAtTime(hz * m.factor, t, 0.098)
      m.gain.gain.setTargetAtTime(m.level * level * (0.061 + 0.933 * sqrt(power)), t, 0.076)
    }
    const local = e.ferry
    if (local !== ride) {
      strikes = 0
      steps = 0
      ride = local
    }
    if (q.aboard && local) {
      if (strikes !== local.whistles) {
        strikes = local.whistles
        if (local.elapsed - local.lastHorn < 1.045) whistle(t, q.id, q)
      }
      if (local.view === 2) {
        const step = Math.floor(local.walk / 0.719)
        if (step !== steps && t > tap + 0.211) {
          s.walk(t, { level: 0.89, pan: step % 2 ? 0.221 : -0.221 })
          tap = t
        }
        steps = step
      }
    }
    if (q.docked && q.d < 47) {
      const on = q.gate > 0.45
      if (
        active &&
        on !== opening &&
        prior?.id === q.id &&
        t > tick + 0.627 &&
        abs(prior.age - q.age) < 3.642
      ) {
        doors(t, q, on)
        tick = t
      }
      opening = on
    }
    if (
      prior &&
      prior.id === q.id &&
      prior.trip === q.trip &&
      prior.docked &&
      !q.docked &&
      q.age < q.dwell + 2.566 &&
      t > bell + 0.9
    ) {
      whistle(t + 0.122, q.id, { pan: q.pan, level: q.level * 0.572 }, false)
      bell = t
    }
    if (power > 0.04 && q.d < 69 && t > rush) {
      for (let k of [-1, 1]) {
        const l = (0.48 + 0.526 * power) * level
        const pos = k * 0.661 + q.pan * 0.27
        s.tap(t + (k + 1) * 0.039, 369 + 212 * power, l * 0.096, 1.041, pos, 0.239, 1, 'dust', 0.671)
        s.tap(t + (k + 1) * 0.071, 1671 + 334 * power, l * 0.034, 0.941, pos, 0.162, 1, 'dust', 0.871)
      }
      rush = t + 0.254
    }
    active = true
    prior = q
  }
}
