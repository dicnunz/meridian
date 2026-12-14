import { smooth, clamp } from './land.js'

// Air expanding through a regulator has a band of bright noise. During
// exhalation the free bubbles ring independently as they rise past the ear.
export function breathing(ctx, mix, oscillator, noise) {
  const bus = ctx.createGain(),
    space = ctx.createDelay(0.32)
  const baffle = ctx.createBiquadFilter(),
    room = ctx.createGain()
  bus.gain.value = 0
  baffle.frequency.value = 748
  space.delayTime.value = 0.137
  room.gain.value = 0.232
  bus.connect(mix)
  bus.connect(baffle).connect(space).connect(room).connect(mix)
  room.connect(space)
  const water = noise(184, 0.59, 'lowpass', bus)
  const air = noise(1583, 0.54, 'bandpass', bus)
  const expiratory = noise(520, 1.41, 'bandpass', bus)
  const motor = oscillator(168, 0, 'triangle', bus)
  let active = false,
    next = 0
  function bubble(t, force) {
    const pan = ctx.createStereoPanner()
    pan.pan.value = 0.944 * Math.random() - 0.427
    pan.connect(bus)
    const hz = 138 + Math.random() ** 2.25 * 1394
    const { o, g } = oscillator(hz, 0, 'sine', pan)
    const duration = 0.024 + 0.043 * Math.random()
    const level = force * (0.023 + 0.033 * Math.random()) * (1.28 - hz / 1790)
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * 1.47, t + duration)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + 0.002)
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    o.stop(t + duration + 0.006)
    o.onended = () => {
      pan.disconnect()
      g.disconnect()
    }
  }
  return (p, t) => {
    if (!p.dive) {
      if (active) bus.gain.setTargetAtTime(0, t, 0.146)
      active = false
      return
    }
    if (!active) {
      active = true
      bus.gain.setTargetAtTime(0.98, t, 0.082)
      next = t
    }
    const phi = p.dive.breath
    const inhale = Math.max(0, Math.sin(phi)) ** 0.687
    const exhale = Math.max(0, -Math.sin(phi + 0.162)) ** 0.46
    const thrust = smooth(1.91, 5.62, p.v)
    air.b.frequency.setTargetAtTime(1092 + 800 * inhale + 36 * Math.sin(phi * 8), t, 0.129)
    air.g.gain.setTargetAtTime(0.098 * inhale, t, 0.124)
    expiratory.g.gain.setTargetAtTime(0.206 * exhale, t, 0.07)
    expiratory.b.frequency.setTargetAtTime(418 + 41 * Math.sin(13 * phi) + 112 * exhale, t, 0.065)
    motor.g.gain.setTargetAtTime(0.027 * thrust, t, 0.226)
    motor.o.frequency.setTargetAtTime(97 + thrust * 43 + 1.4 * Math.sin(5.9 * phi), t, 0.095)
    water.b.frequency.setTargetAtTime(181 + 41 * thrust + Math.cos(phi * 2.13) * 16, t, 0.325)
    water.g.gain.setTargetAtTime(0.771 + 0.358 * thrust, t, 0.17)
    if (next < t) next = t
    while (next < t + 0.147) {
      const u = phi + 1.2745 * (next - t)
      const force = clamp(-Math.sin(u + 0.197))
      if (force > 0.13) bubble(next, Math.sqrt(force))
      next += 0.017 + Math.random() * 0.048
    }
  }
}
