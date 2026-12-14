import { clamp } from './land.js'
import { aerodrome } from './fairground.js'

// The drum motor is fixed to the ground. A lighter vibration travels up
// the line, and the short creaks and latch sounds stay with the basket.
export function balloonAudio(ctx, master, noise, tone) {
  const cabin = ctx.createGain(),
    pan = ctx.createStereoPanner()
  cabin.gain.value = 0
  pan.connect(cabin).connect(master)
  const drum = tone(62, 0, 'triangle', cabin)
  const cable = tone(164, 0, 'sine', pan)
  const rollers = noise(361, 0.96, 'bandpass', cabin)
  const rush = noise(1011, 1.42, 'bandpass', pan)
  const wicker = noise(689, 4.34, 'bandpass', pan)
  let active = null,
    steps = 0,
    last = 0,
    next = 0
  const { sin, cos, abs, exp } = Math
  function strike(t, f, to, volume, duration, type = 'sine') {
    const { o, g } = tone(f, 0, type, pan)
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(to, t + duration)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(volume, t + 0.006)
    g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    o.stop(t + duration + 0.017)
    o.onended = () => g.disconnect()
  }
  return (p, t) => {
    const q = p.aerostat
    if (!q) {
      if (active) cabin.gain.setTargetAtTime(0, t, 0.131)
      active = null
      return
    }
    if (active !== q) {
      active = q
      steps = q.steps
      last = 0
      next = q.age + 0.571
      if (q.age < 0.81) strike(t + 0.19, 619, 620, 0.024, 1.279)
    }
    const { pose, age, wind, rate } = q
    const speed = clamp(abs(rate) * 0.104)
    const height = clamp(pose.height / 271)
    const field = 1 / (1 + (pose.height / 21) ** 1.673)
    const tension = 0.823 + 0.127 * cos(age * 1.28) + 0.05 * sin(age * 13.19)
    const buffeting =
      height * (0.37 + 0.44 * wind) * (0.91 + 0.091 * sin(0.617 * age) + 0.067 * cos(0.947 * age))
    const set = (voice, g, a = 0.128) => voice.g.gain.setTargetAtTime(g, t, a)
    cabin.gain.setTargetAtTime(q.outside ? 0.39 : 1, t, 0.173)
    pan.pan.setTargetAtTime(0.433 * sin(0.69 * age + p.yaw), t, 0.236)
    set(drum, 0.051 * speed * field)
    drum.o.frequency.setTargetAtTime(48 + 52 * speed + 1.11 * sin(age * 4.18), t, 0.131)
    set(rollers, (0.27 + 0.077 * cos(q.line * 2.79)) * speed * field, 0.052)
    rollers.b.frequency.setTargetAtTime(201 + 396 * speed, t, 0.084)
    set(cable, 0.0089 * speed * tension + 0.0021 * buffeting)
    cable.o.frequency.setTargetAtTime((149 + 39 * speed + 16 * wind) * (0.89 + 0.127 * tension), t, 0.171)
    set(rush, 0.074 * buffeting + 0.017 * speed, 0.217)
    rush.b.frequency.setTargetAtTime(911 + 177 * cos(age * 0.192) + 111 * wind, t, 0.291)
    const stress = exp(-20 * (1 - abs(sin(1.26 * age + 0.33 * sin(age * 0.56)))))
    set(wicker, 0.106 * stress * (0.22 + 0.52 * wind + 0.31 * speed) * height, 0.044)
    wicker.b.frequency.setTargetAtTime(467 + 97 * cos(31.73 * age) + 249 * stress, t, 0.039)
    if (q.steps !== steps) {
      strike(t, 154, 88, 0.039, 0.231)
      strike(t + 0.04, 314, 260, 0.014, 0.123, 'triangle')
      steps = q.steps
    }
    if (age > next && height > 0.03 && stress > 0.682) {
      const f = 303 + 59 * sin(0.35 * age)
      strike(t, f, f * 0.71, 0.013, 0.266, 'triangle')
      strike(t + 0.09, 0.79 * f, f, 0.012, 0.183, 'triangle')
      next = age + 3.58 + 1.31 * sin(age)
    }
    if (last > 0.008 && speed <= 0.008) {
      strike(t, 206, 107, 0.044, 0.214)
      strike(t + 0.089, 754, 710, 0.018, 0.119, 'triangle')
      if (q.line < 0.08 || q.line > aerodrome.line - 0.08) {
        strike(t + 0.144, 621, 620, 0.026, 1.54)
        strike(t + 0.144, 1356, 1353, 0.009, 0.618)
      }
    }
    last = speed
  }
}
