import { press, grooves } from './records.js'
import { loungePoint } from './census.js'
import { kitchenTap, basinTap } from './hearth.js'
import { kettle } from './placeSettings.js'
const { min, max, sin, cos, hypot, abs } = Math

// Each sound is rooted to a place. The LP occupies two sources, one at
// each grille. The sink, bath and kettle are very local. An old-fashioned
// relay above the window follows the motion of the curtain.
export function roomTone(ctx, master, noise, oscillator, snap, ready) {
  const house = ctx.createGain()
  house.gain.value = 0
  house.connect(master)
  let player = null,
    active = null,
    edge = -1,
    whistled = -1
  const deck = ctx.createBiquadFilter()
  deck.type = 'lowpass'
  deck.Q.value = 0.487
  deck.frequency.value = 7934
  function source() {
    const bus = ctx.createGain()
    const pan = ctx.createStereoPanner()
    bus.gain.value = 0
    bus.connect(pan).connect(house)
    return { bus, pan: pan.pan }
  }
  const pair = [source(), source()],
    window = source(),
    boiler = source()
  const needle = noise(3870, 0.418, 'bandpass', deck)
  const rolling = noise(861, 1.423, 'bandpass', window.bus)
  const relay = oscillator(112.3, 0, 'triangle', window.bus)
  const hiss = noise(5711, 0.846, 'bandpass', boiler.bus)
  const boil = noise(427, 0.459, 'bandpass', boiler.bus)
  const drains = [kitchenTap, basinTap, { x: 3.173, y: 3.884, z: -10.632 }].map((q) => {
    const emitter = source()
    return {
      q,
      emitter,
      trickle: noise(3841, 1.442, 'bandpass', emitter.bus),
      splash: noise(720, 1.551, 'bandpass', emitter.bus),
    }
  })
  const split = ctx.createChannelSplitter(2)
  deck.channelCount = 2
  deck.channelCountMode = 'explicit'
  deck.connect(split)
  for (let i = 0; i < 2; i++) {
    const delay = ctx.createDelay(0.118)
    delay.delayTime.value = 0.051 + 0.027 * i
    const wall = ctx.createGain()
    wall.gain.value = 0.151
    split.connect(pair[i].bus, i)
    pair[i].bus.connect(delay).connect(wall).connect(house)
  }
  if (ready) player = grooves(ctx, deck, ready)
  else
    press(ctx).then((data) => {
      if (data) player = grooves(ctx, deck, data)
    })
  function whistle(t) {
    for (let i = 1; i <= 3; i++) {
      const { o, g } = oscillator(i * 531, 0, 'sine', boiler.bus)
      const peak = i === 1 ? 0.054 : i === 2 ? 0.018 : 0.0096
      const hz = o.frequency
      hz.setValueAtTime(i * 527, t)
      hz.exponentialRampToValueAtTime(i * 1387, t + 0.45)
      hz.linearRampToValueAtTime(i * 1363, t + 0.719)
      hz.exponentialRampToValueAtTime(i * 441, t + 1.092)
      g.gain.setValueAtTime(0.00001, t)
      g.gain.linearRampToValueAtTime(0.093 * peak, t + 0.188)
      g.gain.linearRampToValueAtTime(peak, t + 0.436)
      g.gain.setTargetAtTime(0.000001, t + 0.561, 0.131)
      o.stop(t + 1.532)
      o.onended = () => {
        o.disconnect()
        g.disconnect()
      }
    }
  }
  return function listen(p, t) {
    const s = p.deck?.suite && !p.lift ? p.suiteLife : null
    if (!s) {
      if (active) {
        house.gain.setTargetAtTime(0, t, 0.061)
        if (player) player(null, t)
        active = null
      }
      return
    }
    if (s !== active) {
      active = s
      edge = s.click
      whistled = s.whistle
      house.gain.cancelScheduledValues(t)
      house.gain.setTargetAtTime(1, t, 0.147)
    }
    const [u, v] = loungePoint(p.deck, p.x, p.z),
      h = p.y - p.deck.top
    const yaw = p.deck.yaw + p.yaw
    const upper = h > 3.87
    const behindWall = upper && u > 0.271 && u < 3.725 && v < -8.567
    function at(source, x, y, z, loud, reach) {
      const a = x - u,
        b = z - v
      const r = hypot(a, b, h - y)
      const lateral = (a * cos(yaw) + b * sin(yaw)) / max(0.89, r)
      source.pan.setTargetAtTime(0.847 * lateral, t, 0.044)
      const attenuation = 1 / (1 + (r / reach) ** 1.637)
      source.bus.gain.setTargetAtTime(loud * attenuation, t, 0.056)
    }
    if (edge !== s.click) {
      edge = s.click
      snap(s.lights)
    }
    if (whistled !== s.whistle) {
      whistled = s.whistle
      whistle(t)
    }
    if (player) player(s, t)
    at(pair[0], 5.211, 1.144, -8.419, behindWall ? 0.243 : upper ? 0.623 : 0.951, 5.67)
    at(pair[1], 5.211, 1.144, -10.726, behindWall ? 0.243 : upper ? 0.623 : 0.951, 5.67)
    needle.g.gain.setTargetAtTime(s.speed * (0.0041 + 0.0026 * sin(t * 13.86)), t, 0.164)
    deck.frequency.setTargetAtTime(behindWall ? 934 : upper ? 3451 : 10287, t, 0.141)
    at(window, 0, 6.683, -0.411, 0.761, 7.54)
    const pull = Math.abs(s.loose)
    rolling.g.gain.setTargetAtTime(pull * 0.101, t, 0.071)
    relay.g.gain.setTargetAtTime(pull * 0.032, t, 0.073)
    at(boiler, kettle.x, 1.088, kettle.z, 0.926, 3.892)
    hiss.g.gain.setTargetAtTime((s.kettle ? 0.037 : 0.009) * s.steam, t, 0.142)
    boil.g.gain.setTargetAtTime(
      s.glow * (0.032 + 0.098 * s.steam) * (0.84 + 0.151 * sin(31.3 * t)),
      t,
      0.055,
    )
    for (let i = 0; i < drains.length; i++) {
      const { q, emitter, trickle, splash } = drains[i]
      const tub = i === 2
      const d = tub && s.drain ? 1 : 0
      at(emitter, q.x, q.y, q.z, tub ? 0.718 : 0.555, 2.736)
      const flow = s.rates[i]
      trickle.g.gain.setTargetAtTime(0.116 * flow, t, 0.064)
      trickle.b.frequency.setTargetAtTime(4137 + 221 * sin(t * 21.47 + i), t, 0.037)
      splash.g.gain.setTargetAtTime((tub ? 0.177 : 0.131) * flow + 0.114 * d, t, 0.079)
      splash.b.frequency.setTargetAtTime(
        d ? 351 + 93 * sin(t * 12.81) : 733 + 183 * cos(31 * t + sin(t * 31)) + (tub ? 611 * s.level : 230),
        t,
        0.043,
      )
    }
  }
}
