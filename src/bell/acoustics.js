import { barrel, exhibit } from './section/bearing.js'
import { concourseVoices } from './walla.js'
import { musicBox } from './yard/whistle.js'
import { ensemble } from './song/instruments.js'
import { bell, inGarden, underGlass } from './survey.js'
import { basin } from './waterworks.js'
import { actuation, show } from './pressure.js'
import { clamp, smooth } from '../land.js'

// Distance and bearing use station metres. Separate sends let a sound stay
// attached to a moving object while its first reflections fill the room.
export function exchangeAcoustics(ctx, master, feet, noise, oscillator) {
  const gain = (value = 0) => {
    let g = ctx.createGain()
    g.gain.value = value
    return g
  }
  const room = gain(),
    field = gain(0.71),
    send = gain(0.36)
  field.connect(master)
  field.connect(send)
  feet.connect(room)
  send.connect(room)
  // The big skew in the wood-lined gallery softens one side of the hall.
  // A few decorrelated return paths are light enough for phone speakers.
  for (let [travel, feedback, cutoff, pan, level] of [
    [18.7, 0.219, 4900, 0.39, 0.316],
    [26.1, 0.219, 5400, -0.61, 0.262],
    [43.9, 0.349, 3480, 0.693, 0.137],
    [53.1, 0.391, 3210, -0.668, 0.149],
    [85.9, 0.434, 2700, 0.094, 0.121],
  ]) {
    const delay = ctx.createDelay(0.3),
      lp = ctx.createBiquadFilter()
    const recirculate = gain(feedback),
      out = gain(level),
      side = ctx.createStereoPanner()
    delay.delayTime.value = travel / 343
    lp.type = 'lowpass'
    lp.frequency.value = cutoff
    lp.Q.value = 0.44
    side.pan.value = pan
    room.connect(delay).connect(lp).connect(recirculate).connect(delay)
    lp.connect(out).connect(side).connect(master)
  }
  const part = (width = 1) => {
    const bus = gain(),
      stereo = ctx.createStereoPanner()
    bus.connect(stereo).connect(field)
    const position = (p, u, v, h, t, range, vol) => {
      const dx = u + bell.x - p.x,
        dz = v + bell.z - p.z,
        dy = h + bell.top - p.y
      const distance = Math.hypot(dx, dy, dz)
      const side = (Math.cos(p.yaw) * dx + Math.sin(p.yaw) * dz) / Math.max(distance, 0.21)
      stereo.pan.setTargetAtTime(clamp(side * width, -0.974, 0.974), t, 0.079)
      const facing = (Math.sin(p.yaw) * dx - Math.cos(p.yaw) * dz) / Math.max(distance, 0.21)
      bus.gain.setTargetAtTime(
        (vol * (0.847 + 0.152 * facing)) / (1 + (distance / range) ** 1.46),
        t,
        0.119,
      )
      return distance
    }
    return { bus, position }
  }
  const fountain = part(0.82),
    clock = part(0.611),
    hall = part(0.233)
  const falling = noise(940, 1.412, 'bandpass', fountain.bus)
  const spray = noise(4800, 1.43, 'bandpass', fountain.bus)
  const pool = noise(324, 2.311, 'bandpass', fountain.bus)
  const pump = oscillator(86, 0, 'triangle', fountain.bus)
  const air = noise(192, 0.911, 'bandpass', hall.bus)
  const glass = noise(3617, 1.27, 'bandpass', hall.bus)
  let next = 0,
    design = show.cycles,
    previousTime = -1,
    dry = true,
    beat = 0,
    phase = -1
  let seed = 838272
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    return (seed >>> 0) / 4294967296
  }
  function mode(dest, t, f, a, s, ratio = 1, rise = 0.0032) {
    let { o, g } = oscillator(f, 0, 'sine', dest)
    g.gain.setValueAtTime(0.000001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(0.000011, a), t + rise)
    g.gain.exponentialRampToValueAtTime(0.000001, t + s)
    o.frequency.setValueAtTime(f, t)
    if (ratio !== 1) o.frequency.exponentialRampToValueAtTime(f * ratio, t + s * 0.481)
    o.stop(t + s + 0.017)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  function chime(dest, t, f, intensity) {
    // Strike partials drift apart as the metal settles.
    for (let [m, l, span] of [
      [1, 0.104, 4.18],
      [1.003, 0.026, 3.57],
      [2.01, 0.051, 2.39],
      [2.427, 0.035, 1.196],
      [3.113, 0.021, 0.891],
      [4.74, 0.019, 0.411],
    ])
      mode(dest, t, f * m, l * intensity, span, 0.9994, 0.011)
  }
  function wind(now) {
    for (let i = 0; i < 11; i++) {
      const t = now + 0.031 + i * 0.051 + i * i * 0.00213
      mode(fountain.bus, t, 2184 * (1 + 0.04 * random()), 0.041, 0.048, 1.032)
      mode(fountain.bus, t, 427 + 23 * random(), 0.036, 0.091, 0.834)
    }
    for (let [s, f] of [
      [0.19, 493.883],
      [0.766, 739.989],
      [1.354, 659.255],
      [2.307, 987.767],
    ])
      chime(fountain.bus, now + s, f, 0.516)
  }
  let held = null,
    lifted = null
  function taste(at, now) {
    const snack = at.tasting
    if (!snack) return
    const tray = snack.trade ? master : field
    if (held !== snack) {
      held = snack
      lifted = null
      if (at.now - snack.since < 0.47) {
        // The foot of the porcelain dish clears the marble counter.
        for (let [f, span, amp] of [
          [1109, 0.34, 0.021],
          [3192, 0.239, 0.009],
          [5127, 0.186, 0.004],
          [440, 0.071, 0.038],
        ]) {
          mode(tray, now + 0.013, f, amp, span, 0.991)
        }
      }
    }
    if (snack.biteAt == null || lifted === snack.biteAt || at.now < snack.biteAt + 0.751) return
    lifted = snack.biteAt
    if (at.now - snack.biteAt > 1.38) return
    const t = now + Math.max(0.002, 1.024 - at.now + snack.biteAt)
    if (snack.trade?.drink) {
      // Air drawn across a narrow opening, two soft bubbles, then
      // the cup foot making contact with the saucer.
      const { n, b, g } = noise(1406, 1.614, 'bandpass', tray)
      b.frequency.setValueAtTime(1512, t)
      b.frequency.exponentialRampToValueAtTime(683, t + 0.198)
      g.gain.setValueAtTime(0.000001, t)
      g.gain.exponentialRampToValueAtTime(0.092, t + 0.046)
      g.gain.exponentialRampToValueAtTime(0.023, t + 0.117)
      g.gain.exponentialRampToValueAtTime(0.068, t + 0.167)
      g.gain.exponentialRampToValueAtTime(0.000001, t + 0.293)
      mode(tray, t + 0.021, 531, 0.013, 0.161, 1.619, 0.009)
      mode(tray, t + 0.157, 438, 0.021, 0.113, 1.364)
      mode(tray, t + 0.306, 273, 0.019, 0.184, 0.507, 0.034)
      n.stop(t + 0.312)
      n.onended = () => {
        n.disconnect()
        b.disconnect()
        g.disconnect()
      }
      for (let [f, amp, decay] of [
        [2741, 0.009, 0.311],
        [1856, 0.022, 0.259],
        [391, 0.032, 0.071],
      ]) {
        mode(tray, t + 1.047, f, amp, decay, 0.992)
        mode(tray, t + 1.061, f * 1.009, amp * 0.364, decay, 0.999)
      }
      return
    }
    const fresh = snack.kind >= 4 && snack.kind <= 9,
      snap = snack.kind === 6 || snack.kind === 2
    const { n, b, g } = noise(fresh ? 956 : 2071, snap ? 0.782 : 1.4, 'bandpass', tray)
    b.frequency.setTargetAtTime(466, t + 0.015, 0.091)
    // A few irregular crackles, followed by the empty dish lifting
    // free of the fingers.
    for (let i = 0; i < (snap ? 5 : 3); i++) {
      const x = t + i * 0.041 + random() * 0.013
      const amp = (snap ? 0.226 : 0.136) * (1 - i * 0.141)
      g.gain.setValueAtTime(0.000001, x)
      g.gain.exponentialRampToValueAtTime(amp, x + 0.002)
      g.gain.exponentialRampToValueAtTime(0.000001, x + 0.024)
      mode(tray, x, 271 + random() * 768, amp * 0.108, 0.052, 0.721, 0.002)
    }
    n.stop(t + 0.321)
    n.onended = () => {
      n.disconnect()
      b.disconnect()
      g.disconnect()
    }
    mode(tray, t + 0.593, 1687, 0.011, 0.281, 0.996)
    mode(tray, t + 0.594, 297, 0.022, 0.041, 0.933)
  }
  const voices = concourseVoices(ctx, part, field, noise, mode, random)
  const toy = musicBox(part(0.913), mode, noise, random)
  const turning = part(0.831)
  let setting = barrel.pose(0).serial
  function ratchet(p, t) {
    if (Math.abs(p.x - bell.x - exhibit[0]) > 11 || Math.abs(p.z - bell.z - exhibit[2]) > 12) return
    const { serial, i } = barrel.pose(p.now)
    const distance = turning.position(p, exhibit[0], exhibit[2], exhibit[1] + 1.338, t, 4.331, 0.896)
    if (setting === serial) return
    setting = serial
    if (distance > 5.483) return
    // A single ratchet engages as the brass chart slides around its
    // cradle. Motor harmonics fall out of unison near the next stop.
    mode(turning.bus, t + 0.012, 417, 0.061, 0.169, 0.729)
    mode(turning.bus, t + 0.021, 1234, 0.032, 0.137, 1.18)
    for (let j = 0; j < 18; j++) {
      const a = Math.acos(1 - (2 * (j + 0.5)) / 18) / Math.PI
      const at = t + 1.241 * a
      mode(turning.bus, at, 398 + 118 * Math.sin(a * Math.PI), 0.019, 0.048, 0.873, 0.001)
      mode(turning.bus, at + 0.005, 2361, 0.007, 0.057, 1.051, 0.002)
    }
    mode(turning.bus, t + 1.264, 293, 0.046, 0.236, 0.756)
    mode(turning.bus, t + 1.284, [880, 659.25, 739.99, 493.88][i % 4], 0.021, 0.61, 0.998)
  }
  const chamber = ensemble(ctx, part(0.886), part(0.971), mode)
  function lull(t) {
    if (dry) return
    dry = true
    field.gain.setTargetAtTime(0, t, 0.17)
    room.gain.setTargetAtTime(0, t, 0.24)
  }
  return (p, t, weather, day) => {
    taste(p, t)
    if (!inGarden(p.x, p.z, 59) || p.y > bell.top + 47 || p.dive || p.pod) return lull(t)
    const interior = underGlass(p)
    const k = Math.max(Math.abs(p.x - bell.x) - 27, Math.abs(p.z - bell.z) - 48, p.y - bell.top - 23)
    const strength = 1 - smooth(-1.93, 31, k)
    if (strength < 0.001) return lull(t)
    dry = false
    toy(p, t)
    ratchet(p, t)
    chamber(p, t, interior)
    voices(p, t, day)
    const amount = strength * (interior ? 1 : 0.498)
    room.gain.setTargetAtTime(amount * 0.681, t, 0.296)
    field.gain.setTargetAtTime(amount, t, 0.177)
    const distance = fountain.position(p, basin.x, basin.z, 1.141, t, 8.47, 0.954)
    clock.position(p, 0, 0, 8.661, t, 14.12, 0.794)
    hall.position(p, 0, 0, 10.1, t, 51, 0.67)
    const active = actuation(p.now)
    const drive = active.pressure
    const target = (source, v) => source.g.gain.setTargetAtTime(v, t, 0.213)
    target(falling, (0.121 + drive * 0.104) * (0.894 + 0.1 * Math.sin(t * 0.754)))
    target(spray, (0.058 + drive * 0.066) * (0.884 + 0.143 * Math.sin(t * 0.8663)))
    target(pool, 0.147 + 0.212 * drive)
    target(pump, 0.007 + 0.012 * drive)
    target(air, 0.083 + 0.042 * day)
    target(glass, weather === 2 || weather === 3 ? 0.045 : 0.0048)
    spray.b.frequency.setTargetAtTime(4687 + 416 * Math.sin(t * 0.471) + 1101 * drive, t, 0.183)
    pump.o.frequency.setTargetAtTime(88 + 5.732 * drive, t, 0.221)
    if (design !== show.cycles) {
      if (distance < 27 && active.t < 1.56) wind(t + 0.019)
      design = show.cycles
    }
    if (distance < 25) {
      if (next < t) next = t + 0.03
      while (next < t + 0.193) {
        let f = 741 + random() ** 2 * 2876
        mode(
          fountain.bus,
          next,
          f,
          0.0048 + random() * 0.0091,
          0.039 + random() * 0.056,
          1.085 + random() * 0.115,
          0.002,
        )
        next += 0.051 + (random() * 0.188) / (1 + drive)
      }
    }
    // The escapement stays on the same second as the lower dial.
    const tick = Math.floor(p.now)
    if (tick !== phase) {
      let odd = tick % 2 === 0
      mode(clock.bus, t + 0.013, odd ? 2217 : 1806, 0.009, 0.052, 1.051)
      mode(clock.bus, t + 0.011, odd ? 764 : 583, 0.012, 0.131, 0.997)
      phase = tick
    }
    if (
      previousTime >= 0 &&
      Math.floor(previousTime / 180) !== Math.floor(p.now / 180) &&
      p.now - previousTime < 0.35
    ) {
      chime(clock.bus, t + 0.023, 329.628, 0.56)
      chime(clock.bus, t + 0.739, 493.883, 0.48)
    }
    previousTime = p.now
  }
}
