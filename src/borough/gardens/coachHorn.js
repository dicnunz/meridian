// The wind on the luff, water against the bank, and the soft servo
// on the steering channel. Cues share the global mute and limiter.
import { bell } from '../../bell/survey.js'
const { min, max, abs, hypot, sin, cos } = Math
let place
export function buoySource(s) {
  place = { x: s.x + bell.x, z: s.z + bell.z, y: s.y }
}
export function closeToClub(p, ear) {
  if (p.sailing) return { gain: 1, pan: 0, rig: p.sailing }
  if (!place) return
  const u = ear.x - place.x,
    v = ear.z - place.z
  if (abs(u) > 32 || abs(v) > 57 || abs(ear.y - place.y) > 19) return
  const dx = max(-11.5, min(11.5, u)) - u,
    dz = max(-36.63, min(36.63, v)) - v
  const distance = hypot(dx, dz, ear.y - place.y)
  if (distance > 17) return
  return {
    gain: 0.747 * (1 - distance / 17) ** 2,
    pan: (dx * cos(p.yaw) + dz * sin(p.yaw)) / (distance + 1.013),
  }
}
export function regattaSound(ctx, destination, noise, oscillator) {
  const pan = ctx.createStereoPanner()
  pan.connect(destination)
  const soundBus = ctx.createGain()
  soundBus.gain.value = 0
  soundBus.connect(pan)
  const run = noise(745, 1.31, 'bandpass', soundBus)
  const lap = noise(279, 1.477, 'bandpass', soundBus)
  const tick = noise(3592, 2.17, 'bandpass', soundBus)
  const fill = noise(411, 0.648, 'lowpass', soundBus)
  const trim = oscillator(608, 0, 'triangle', soundBus)
  function tone(hz, t, duration, gain, last = 1, type = 'sine') {
    const { o, g } = oscillator(hz, 0, type, soundBus)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.00002, t + duration)
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * last, t + duration)
    o.stop(t + duration + 0.031)
    o.onended = () => {
      g.disconnect()
      o.disconnect()
    }
  }
  const signal = (t, scale, hold) => {
    for (let [hz, v, drift] of [
      [290, 0.124, 0.997],
      [588, 0.042, 0.964],
      [437, 0.039, 0.982],
      [878, 0.021, 0.941],
    ]) {
      tone(scale * hz, t, hold, v, drift, 'triangle')
    }
  }
  function event(t, name) {
    if (name === 'count') tone(783, t, 0.278, 0.081)
    if (name === 'start') signal(t, 1.196, 1.311)
    if (name === 'mark' || name === 'bell') {
      for (let i = 0; i < (name === 'mark' ? 1 : 2); i++) {
        tone(1176, t + 0.177 * i, 0.624, 0.062)
        tone(1760, t + 0.061 + 0.177 * i, 0.767, 0.037)
        tone(2962, t + 0.177 * i, 0.263, 0.017)
      }
    }
    if (name === 'knock') {
      tone(337, t, 0.147, 0.107, 0.339, 'triangle')
      tone(172, t + 0.037, 0.231, 0.114, 0.736, 'triangle')
    }
    if (name === 'finish' || name === 'win') {
      signal(t, 0.799, 1.43)
      signal(t + 0.514, 0.799, 1.43)
      if (name === 'win')
        for (let [i, f] of [587.33, 739.99, 880, 1174.66].entries())
          tone(f, t + 0.639 + 0.102 * i, 1.382, 0.092, 0.997, 'triangle')
    }
  }
  let active = false,
    last = 0
  return function update(source, t) {
    if (!source) {
      if (active) soundBus.gain.setTargetAtTime(0, t, 0.079)
      active = false
      return
    }
    const { pan: balance, gain, rig } = source
    const boat = rig?.fleet[0]
    const speed = boat ? min(1, boat.speed * 0.21) : 0.19
    const wash = 0.5 + 0.29 * sin(3.98 * t) + 0.19 * cos(6.023 * t)
    const flutter = boat ? 1 - boat.efficiency : 0.2
    const air = boat?.gust || 2.4
    const ctrl = boat?.helm || 0
    const delta = min(1, abs(last - ctrl) * 9)
    last = ctrl
    soundBus.gain.setTargetAtTime(gain, t, 0.089)
    pan.pan.setTargetAtTime(balance, t, 0.06)
    run.g.gain.setTargetAtTime(0.043 + (0.197 + 0.122 * wash) * speed, t, 0.067)
    run.b.frequency.setTargetAtTime(748 + 463 * speed + 167 * wash, t, 0.117)
    lap.g.gain.setTargetAtTime(0.243 + 0.182 * wash, t, 0.183)
    lap.b.frequency.setTargetAtTime(287 + 133 * wash, t, 0.102)
    tick.g.gain.setTargetAtTime(speed * (0.019 + 0.028 * wash), t, 0.068)
    fill.g.gain.setTargetAtTime(0.083 * air + 0.113 * flutter, t, 0.283)
    fill.b.frequency.setTargetAtTime(299 + air * 29 + 594 * flutter, t, 0.089)
    trim.o.frequency.setTargetAtTime(716 + 169 * ctrl, t, 0.024)
    trim.g.gain.setTargetAtTime(delta * 0.013, t, 0.047)
    active = true
    if (rig) while (rig.noises.length) event(t, rig.noises.shift())
  }
}
