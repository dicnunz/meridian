import { clamp, smooth } from './land.js'
import { south, coordinates, lock } from './south.js'

// Close, metallic vibrations reach the pilot through the carriage. After
// the collar releases only life support and the craft motors remain.
export function launchSound(ctx, master, noise, oscillator) {
  const bay = ctx.createStereoPanner()
  bay.connect(master)
  const fan = noise(686, 1.58, 'bandpass', bay)
  const pump = oscillator(109.73, 0, 'sine', bay)
  const spindle = oscillator(194, 0, 'triangle')
  const sleeve = noise(731, 1.017, 'bandpass')
  const grip = noise(126, 0.971, 'lowpass')
  const rail = noise(192, 0.973, 'bandpass')
  const carrier = oscillator(131, 0)
  const rumble = oscillator(27, 0)
  const { min, max, sin, cos, abs, hypot } = Math
  let active = null,
    position = 0,
    previous = 0,
    last = 0,
    on = false,
    near = false
  function strike(t, f, level, duration, fall = 1, type = 'sine') {
    const { o, g } = oscillator(f, 0, type)
    g.gain.setValueAtTime(0.000001, t)
    g.gain.exponentialRampToValueAtTime(level, t + 0.0057)
    g.gain.exponentialRampToValueAtTime(0.000001, t + duration)
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f * fall, t + duration * 0.46)
    o.stop(t + duration + 0.014)
    o.onended = () => g.disconnect()
  }
  function air(t, f, level, rise, duration) {
    const { n, g, b } = noise(f, 1.183, 'bandpass')
    g.gain.setValueAtTime(0.000001, t)
    g.gain.linearRampToValueAtTime(level, t + rise)
    g.gain.exponentialRampToValueAtTime(0.000001, t + rise + duration)
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(f * 0.667, t + rise + duration * 0.19)
    n.stop(t + rise + duration + 0.016)
    n.onended = () => g.disconnect()
  }
  function latch(t, amount) {
    strike(t, 124, 0.107 * amount, 0.482, 0.651)
    strike(t + 0.002, 375, 0.043 * amount, 0.267, 0.737, 'triangle')
    strike(t + 0.032, 531, 0.018 * amount, 0.296, 0.86)
    air(t, 1414, 0.117 * amount, 0.008, 0.143)
    air(t + 0.017, 258, 0.221 * amount, 0.018, 0.43)
  }
  function cue(t, up) {
    for (let j = 0; j < 2; j++) {
      const f = (up ? j : 1 - j) ? 831.13 : 622.25
      strike(t, f, 0.024, 0.924)
      strike(t + 0.001, f * 2.016, 0.007, 0.53)
      t += 0.158
    }
  }
  return (p, t) => {
    const g = p.pod?.gate
    const inside = p.deck === south && !p.lift
    const param = (v, n, sec = 0.052) => v.setTargetAtTime(n, t, sec)
    const gain = (v, n, sec) => param(v.g.gain, n, sec)
    if (inside || near) {
      const { u, v } = coordinates(p.x, p.z)
      const z = lock.z - 5.53 - v
      const d = max(4, hypot(u, z))
      const level = inside ? 0.887 / (1 + (d / 15) ** 2) : 0
      param(bay.pan, clamp((-u * cos(p.yaw) + z * sin(p.yaw)) / d, -0.943, 0.943), 0.116)
      gain(fan, (0.084 + 0.019 * sin(t * 1.163)) * level, 0.186)
      param(fan.b.frequency, 638 + 58 * sin(t * 0.856), 0.176)
      gain(pump, 0.036 * level, 0.135)
      near = inside
    }
    if (g !== active) {
      if (g) {
        const launch = !g.inbound
        cue(t, launch)
        if (launch) latch(t + 0.068, 0.497)
        position = g.distance
        previous = g.lock
      } else if (inside && active?.inbound) {
        cue(t, false)
        air(t + 0.036, 1861, 0.094, 0.146, 0.793)
      }
      active = g
    }
    const tube = g?.tube && g.distance < lock.length + 83
    if (tube) {
      const s = clamp(g.speed / 164)
      const h = clamp(g.lock)
      const leaf = 2 * Math.sqrt(h * (1 - h))
      const behind = g.inbound
      const track = clamp(((g.distance + 12) * 24) / (lock.length + 12), 0, 24.2)
      const old = clamp(((position + 12) * 24) / (lock.length + 12), 0, 24.2)
      const contact = 1 - smooth(0, 5, g.distance - lock.length)
      gain(spindle, 0.033 * leaf, 0.082)
      param(spindle.o.frequency, 114 + 77 * leaf + 17 * h, 0.081)
      param(sleeve.b.frequency, 576 + 653 * leaf, 0.066)
      gain(sleeve, 0.136 * leaf, 0.057)
      gain(grip, 0.375 * leaf, 0.052)
      gain(rail, (0.019 + 0.334 * s) * contact)
      param(rail.b.frequency, 129 + 186 * s)
      gain(rumble, 0.074 * s * contact)
      param(rumble.o.frequency, 31 + 21 * s)
      gain(carrier, 0.022 * s * contact)
      param(carrier.o.frequency, 87 + 392 * s)
      if ((h === 1 && previous < 1) || (previous > 0 && h === 0)) {
        latch(t, 0.851)
        air(t + 0.036, 1027, 0.081, 0.027, 0.553)
      }
      if (position <= lock.length !== g.distance <= lock.length) {
        if (abs(position - g.distance) < 167) {
          latch(t, behind ? 0.59 : 0.858)
          air(t, 481, 0.314, 0.069, 0.969)
        }
      } else if (Math.floor(track) !== Math.floor(old) && s > 0.018 && t - last > 0.109) {
        last = t
        strike(t, 138, 0.026 + s * 0.011, 0.157, 0.658)
        air(t, 289 + 330 * s, 0.093, 0.017, 0.137)
      }
      position = g.distance
      previous = h
      on = true
    } else if (on) {
      for (let channel of [spindle, sleeve, grip, rail, carrier, rumble]) gain(channel, 0, 0.073)
      on = false
    }
  }
}
