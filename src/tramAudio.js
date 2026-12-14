import { totalTime, tramLimit, cable } from './zenith.js'

// Cabin ventilation, rollers, inverter and the paired door warning.
// Speed and rail-joint timing come from the same motion as the cabin.
export function makeTramAudio(ctx, master, noise, tone) {
  const inside = ctx.createGain()
  const doors = ctx.createStereoPanner()
  doors.connect(inside)
  inside.connect(master)
  inside.gain.value = 0
  const ventilation = noise(320, 0.67, 'lowpass', inside)
  const travel = noise(180, 1.18, 'bandpass', inside)
  const hiss = noise(1613, 1.1, 'bandpass', doors)
  const clack = noise(438, 2.26, 'bandpass', inside)
  const field = tone(42, 0, 'sine', inside)
  const bearing = tone(127, 0, 'sine', inside)
  const motor = tone(92, 0, 'sine', doors)
  const rungs = Math.ceil(cable / 92)
  let active = null,
    last = 0,
    step = 0
  function pluck(at, hz, amplitude, duration, dest) {
    const { o, g } = tone(hz, 0, 'sine', dest)
    g.gain.setValueAtTime(0.0001, at)
    g.gain.linearRampToValueAtTime(amplitude, at + 0.013)
    g.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    o.stop(at + duration + 0.04)
    o.onended = () => g.disconnect()
  }
  function bell(t, arrival = false) {
    const notes = arrival ? [698.46, 523.25] : [523.25, 698.46]
    for (const [i, n] of notes.entries()) {
      const at = t + 0.27 * i
      pluck(at, n, 0.033, 1.154, doors)
      pluck(at, n * 2.01, 0.009, 0.871, doors)
      pluck(at, n * 2.947, 0.004, 0.552, doors)
    }
  }
  return (p, t) => {
    const car = p.tram
    if (!car) {
      if (active) inside.gain.setTargetAtTime(0, t, 0.214)
      active = null
      return
    }
    if (car !== active) {
      active = car
      inside.gain.setTargetAtTime(1, t, 0.079)
      last = car.age - 0.41
      step = p.dist
      if (car.age < 1.67) bell(t)
    }
    const { age, pose } = car
    const pace = pose.speed / tramLimit
    const door = 4 * pose.open * (1 - pose.open)
    const roll = Math.abs(Math.sin(pose.progress * rungs * Math.PI))
    const join = Math.exp(-5.37 * roll)
    const set = (q, v, a = 0.11) => q.g.gain.setTargetAtTime(v, t, a)
    set(ventilation, 0.116 + 0.032 * Math.sin(t * 0.731), 0.37)
    set(travel, pace * (0.11 + 0.164 * pace + 0.021 * Math.cos(t * 3.782)), 0.131)
    travel.b.frequency.setTargetAtTime(111 + 306 * pace, t, 0.191)
    set(field, 0.006 + 0.019 * pace)
    field.o.frequency.setTargetAtTime(43.1 + 39.47 * pace, t, 0.171)
    set(bearing, 0.004 + 0.009 * Math.sqrt(pace))
    bearing.o.frequency.setTargetAtTime(123.17 + 139.91 * pace, t, 0.132)
    set(clack, pace * (0.023 + 0.236 * join), 0.023)
    set(hiss, 0.093 * door, 0.071)
    doors.pan.setTargetAtTime(0.69 * Math.cos(p.yaw), t, 0.173)
    set(motor, 0.019 * door, 0.043)
    motor.o.frequency.setTargetAtTime(191 + 277 * Math.sqrt(door), t, 0.042)
    if (age > totalTime - 8.19 && last <= totalTime - 8.19) bell(t, true)
    for (let target of [1.576, 3.689, totalTime - 3.55, totalTime - 1.437]) {
      if (age >= target && last < target) {
        pluck(t, 111, 0.064, 0.219, doors)
        pluck(t + 0.061, 272, 0.032, 0.139, doors)
      }
    }
    if (p.dist - step > 0.824 && car.h < 0.08) {
      step = p.dist
      pluck(t, 109 + 0.763 * Math.sin(t), 0.037, 0.207, inside)
      pluck(t + 0.016, 216, 0.014, 0.124, inside)
    }
    last = age
  }
}
