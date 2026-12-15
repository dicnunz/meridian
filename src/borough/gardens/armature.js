// Listen for the spur gear, the running carriage and the winch rope.
// All point to the moving trolley, even for someone on the footpath.
import { cycleYard, floorLevel } from './hoist.js'
import { bell } from '../../bell/survey.js'
const { abs, cos, sin, hypot, min, max } = Math
let sites = []
export function shaftLocations(plan) {
  sites = plan.cranes.map((r) => ({ x: r.x + bell.x, y: r.y + 10.352, z: r.z + bell.z, i: r.i }))
  for (let s of plan.sites)
    if (s.type === 'mill' || s.type === 'turbine')
      sites.push({
        x: bell.x + s.x,
        y: s.y + (s.type === 'turbine' ? 6.21 : 3.317),
        z: s.z + bell.z,
        i: s.type === 'mill' ? 2 : 3,
      })
}
export function trolleyTone(p, time, ear) {
  if (!p.hoist && (abs(ear.x - bell.x + 608.63) > 305 || abs(ear.z - bell.z - 88) > 206)) return
  for (let r of sites) {
    if (abs(r.x - ear.x) > 56 || abs(r.z - ear.z) > 56) continue
    if (r.i >= 2) {
      const dx = r.x - ear.x,
        dz = r.z - ear.z,
        d = hypot(dx, dz, r.y - ear.y)
      if (d > 49) continue
      const gain = (1 - (d / 49) ** 2) ** 2 / (1 + 0.078 * d + 0.003 * d * d)
      const pan = (cos(p.yaw) * dx + sin(p.yaw) * dz) / (d + 1.34)
      const angle = time + 1.06 * sin(time * 0.246)
      const gust = 1 + 0.26076 * cos(time * 0.246)
      return { pan, gain, angle, gust, i: r.i, side: 0.2, lift: 0.2 }
    }
    const active = p.hoist?.i === r.i
    let q = active ? p.hoist : cycleYard(time, r.i, {})
    let yaw = active ? 0 : p.yaw
    let dx = r.x + q.x - ear.x,
      dz = r.z + q.z - ear.z
    const d = hypot(dx, dz, r.y - ear.y)
    if (d > 53) continue
    let dxdt, dy, dzdt
    if (!active) {
      const a = cycleYard(time - 0.016, r.i, {})
      dxdt = (q.x - a.x) / 0.016
      dzdt = (q.z - a.z) / 0.016
      dy = (q.y - a.y) / 0.016
    } else {
      dxdt = q.dx
      dzdt = q.dz
      dy = q.dy
    }
    return {
      pan: (cos(yaw) * dx + sin(yaw) * dz) / (1 + d),
      gain: (1 - (d / 53) ** 2) ** 2 / (1 + 0.071 * d + 0.004 * d * d),
      side: min(1, hypot(dxdt, dzdt) * 0.437),
      lift: min(1, abs(dy) * 0.426),
      down: dy < 0,
      load: q.y < floorLevel + 0.09,
      shift: active ? q : null,
      i: r.i,
    }
  }
}
export function induction(ctx, destination, noise, oscillator) {
  const pan = ctx.createStereoPanner()
  pan.connect(destination)
  const shoe = noise(330, 2.411, 'bandpass', pan)
  const gear = oscillator(132, 0, 'triangle', pan)
  const field = oscillator(72, 0, 'sine', pan)
  const bell = oscillator(920, 0, 'sine', pan)
  const line = noise(1330, 2.891, 'bandpass', pan)
  const lamps = [shoe, gear, field, bell, line]
  const sound = (hz, t, amp, dt, s = 1) => {
    const { o, g } = oscillator(hz, 0, 'sine', pan)
    g.gain.setValueAtTime(0.000001, t)
    g.gain.exponentialRampToValueAtTime(amp, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.000001, t + dt)
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * s, t + dt)
    o.stop(t + dt + 0.04)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  let tooth = -1
  let last = null,
    hits = 0,
    load = false,
    logged = false
  return (v, t) => {
    if (!v) {
      if (logged) for (let src of lamps) src.g.gain.setTargetAtTime(0, t, 0.105)
      last = null
      load = logged = false
      return
    }
    logged = true
    const { pan: p, gain: k, side: a, lift: b, shift: q } = v
    pan.pan.setTargetAtTime(p, t, 0.076)
    if (v.i >= 2) {
      const mill = v.i === 2,
        s = v.gust,
        w = v.angle
      const beat = mill ? 0.4972 * w * 40 : w * 1.371 * 3
      const lobe = 0.5 + 0.5 * sin(beat)
      const swish = 0.48 + 0.244 * sin(w * 1.9888 + 2.168)
      field.o.frequency.setTargetAtTime(mill ? 61 + 6.2 * s : 86 + 52 * s, t, 0.122)
      gear.o.frequency.setTargetAtTime(mill ? 113 + 8 * s : 332 + 38 * s, t, 0.088)
      bell.o.frequency.setTargetAtTime(mill ? 339 + 92 * s : 683 + 66 * s, t, 0.086)
      shoe.b.frequency.setTargetAtTime(mill ? 248 + 166 * lobe : 419 + 311 * lobe, t, 0.071)
      line.b.frequency.setTargetAtTime(mill ? 720 + 273 * swish : 1311 + 447 * lobe, t, 0.093)
      const values = mill
        ? [0.222 * lobe + 0.093, 0.014 * swish, 0.022 + 0.018 * swish, 0.002, 0.064 * swish]
        : [0.062 + 0.119 * lobe, 0.009, 0.051 + 0.016 * lobe, 0.004, 0.027 + 0.037 * lobe]
      for (let j = 0; j < values.length; j++) lamps[j].g.gain.setTargetAtTime(k * values[j], t, 0.061)
      const notch = Math.floor(beat / (Math.PI * 2))
      if (mill && tooth !== notch) {
        sound(134 + 12 * sin(tooth * 1.623), t, 0.049 * k, 0.216, 0.729)
        sound(213, t + 0.017, 0.037 * k, 0.131, 0.843)
        if (!(notch % 4)) sound(484, t + 0.038, 0.013 * k, 0.154, 0.91)
        tooth = notch
      }
      load = false
      return
    }
    const power = max(a, b)
    const amount = k * (v.i ? 0.968 : 1)
    const whir = 71.2 + power * 48
    field.o.frequency.setTargetAtTime(whir, t, 0.128)
    gear.o.frequency.setTargetAtTime(113 + a * 82 + b * 32, t, 0.108)
    bell.o.frequency.setTargetAtTime(545 + a * 280 + b * (v.down ? 174 : 326), t, 0.123)
    shoe.b.frequency.setTargetAtTime(245 + 240 * a, t, 0.093)
    line.b.frequency.setTargetAtTime(1640 + 1191 * b, t, 0.061)
    for (let [s, e] of [
      [gear, 0.031 * a + 0.007 * b],
      [field, 0.009 + 0.063 * power],
      [bell, (0.013 * b + 0.005 * a) * (0.938 + 0.062 * sin(t * 24.641))],
      [shoe, 0.263 * a],
      [line, 0.071 * b],
    ]) {
      s.g.gain.setTargetAtTime(e * amount, t, 0.092)
    }
    if (v.load && !load) {
      sound(139, t, 0.121 * amount, 0.256, 0.52)
      sound(670, t, 0.034 * amount, 0.183, 0.68)
      sound(1867, t + 0.061, 0.026 * amount, 0.152, 0.981)
    }
    if (q) {
      if (last !== q) {
        last = q
        hits = q.sound
      }
      if (q.sound !== hits) {
        hits = q.sound
        const notes = q.finished ? [522, 659, 784, 1044, 1318] : q.fail > 0 ? [261, 207] : [880, 1174.66]
        for (let i = 0; i < notes.length; i++) {
          sound(notes[i], t + 0.098 * i, 0.088, 0.513, 0.997)
          sound(notes[i] * 2.177, t + 0.098 * i, 0.022, 0.265)
        }
      }
    }
    load = v.load
  }
}
