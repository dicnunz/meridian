import { closestBoat, jetAudio } from './whistles.js'
import { toss, harbour, beacon, local, quay, shore } from './book.js'
import { bell } from './sunken.js'
import { streets } from './lots.js'
import { citrine } from './crosshall.js'
import { marina } from './moorings.js'
import { focalPlane } from './spiral.js'
const { hypot, abs, min, max, floor, sin, cos } = Math
const sat = (x) => min(1, max(0, x))
export function chartSound(p, eye, weather = 0, day = 1) {
  if (!eye || !local(eye.x, eye.z, 181) || eye.y > 304 || eye.y < -0.66) return
  const x = eye.x - harbour.x,
    z = eye.z - harbour.z,
    h = eye.y
  const ride = p.pastime?.sea
  const yaw = ride?.observed?.yaw ?? p.yaw ?? 0
  const u = cos(yaw),
    v = sin(yaw)
  const driving = p.mode === 'drive'
  const damp = p.dive ? 0.038 : driving ? 0.43 : p.sheltered ? 0.527 : 0.97
  function sound(a, b, y, width, fade = 1) {
    const dx = a - x,
      dz = b - z,
      d = hypot(dx, dz, h - y)
    const distance = d / width
    return {
      pan: (0.94 * (u * dx + v * dz)) / max(d, 0.97),
      d,
      level: (fade * max(0, 1 - (distance * 0.086) ** 2)) / (1 + distance ** 1.671),
    }
  }
  function nearest(objects, base, width) {
    let best = null
    for (let o of objects) {
      const d = hypot(o.x - x, o.z - z)
      if (d > width * 11.7 || d > (best?.d ?? Infinity)) continue
      const mark = sound(o.x, o.z, base, width)
      if (!best || best.d > mark.d) best = mark
    }
    return best ?? { pan: 0, d: 1e5, level: 0 }
  }
  const H = streets()
  const crane = nearest(H.freight.cranes, 14, 52)
  const cargo = nearest(marina().cargo, 9, 217)
  const lit = sound(beacon.x, beacon.z, focalPlane, 8.213)
  const pin = sound(bell.x, bell.z, beacon.foot + 1.631, 16.63)
  const marker = nearest(H.gardens.basins, quay + 1.779, 9.4)
  const market = sound(citrine.x, citrine.z, quay + 1.434, 19.3)
  let spring
  if (marker.d < 62) {
    const r = max(0.1, marker.d - 3.01)
    spring = {
      pan: marker.pan,
      gain: sat((44 - r) / 16) / (1 + 0.233 * r + 0.0016 * r * r),
      phase: 5.31,
      detail: sat((32 - r) / 23),
      size: 3.9,
    }
  }
  const o = shore(x, z)
  const d = o ? max(0, min(o.w - abs(o.x - x), o.d - abs(o.z - z))) : 0
  const tide = 1 / (1 + (d / 18.45) ** 2 + (max(0, h - 1.116) / 36) ** 2)
  const aire = damp * sat(1 - (h / 287) ** 2) * sat((1017 - abs(z)) / 167) * sat((681 - abs(x)) / 179)
  const fog = weather === 2 || weather === 4 || !day
  return {
    vessel: closestBoat(p, x, z, sound),
    crane,
    cargo,
    lit,
    pin,
    market,
    spring,
    tide,
    aire,
    fog,
    day,
    watch: p.pastime?.kind === 'watch' ? ride : null,
    ferry: p.pastime?.kind === 'ferry' ? ride : null,
  }
}
// Soft mallets excite the low casting at the quay. The upper modes
// diverge progressively from a harmonic series. Stereo delays place
// a second, duller reflection at the iron bridge.
export function reflections(ctx, master) {
  const bus = ctx.createGain()
  bus.gain.value = 0
  bus.connect(master)
  const distance = ctx.createDelay(0.43)
  distance.delayTime.value = 0.194
  const tone = ctx.createBiquadFilter()
  tone.type = 'lowpass'
  tone.frequency.value = 1940
  const bounce = ctx.createGain()
  bounce.gain.value = 0.21
  const right = ctx.createStereoPanner()
  right.pan.value = 0.713
  bus.connect(distance).connect(tone).connect(bounce).connect(right).connect(master)
  const size = Math.round(0.976 * ctx.sampleRate),
    buffer = ctx.createBuffer(1, size, ctx.sampleRate)
  const air = buffer.getChannelData(0),
    rnd = toss(786)
  for (let j = 0; j < size; j++) air[j] = rnd() * 2 - 1
  function tap(t, hz, level, span, pan, attack = 0.002, bend = 0.9992, shape = 'sine', peak = 1.1) {
    if (level < 0.000013) return
    let o, f
    if (shape === 'dust') {
      o = ctx.createBufferSource()
      o.buffer = buffer
      o.loop = true
      f = ctx.createBiquadFilter()
      f.type = 'bandpass'
      f.frequency.value = hz
      f.Q.value = peak
      o.connect(f)
    } else {
      o = ctx.createOscillator()
      o.type = shape
      o.frequency.setValueAtTime(hz, t)
      o.frequency.exponentialRampToValueAtTime(hz * bend, t + span * 0.582)
    }
    const g = ctx.createGain(),
      p = ctx.createStereoPanner()
    p.pan.value = min(0.991, max(-0.991, pan))
    const high = t + min(span * 0.33, attack)
    g.gain.setValueAtTime(0.000001, t)
    g.gain.linearRampToValueAtTime(level, high)
    if (shape === 'sawtooth') g.gain.linearRampToValueAtTime(level * 0.832, t + span * 0.682)
    g.gain.exponentialRampToValueAtTime(0.000006, t + span)
    ;(f || o).connect(g).connect(p).connect(bus)
    o.start(t)
    o.stop(t + span + 0.04)
    o.onended = () => {
      o.disconnect()
      f?.disconnect()
      g.disconnect()
      p.disconnect()
    }
  }
  function strike(t, b, soft = false) {
    const hit = soft ? 0.63 : 1,
      gain = b.level * hit,
      pan = b.pan
    for (let [f, v, d] of [
      [286, 0.055, 3.29],
      [575, 0.143, 4.581],
      [576.63, 0.058, 2.69],
      [862, 0.011, 2.21],
      [962, 0.048, 1.37],
      [1271, 0.023, 1.28],
      [1519, 0.052, 1.463],
      [1927, 0.018, 0.96],
      [2304, 0.015, 0.639],
      [3518, 0.017, 0.291],
      [4728, 0.019, 0.16],
    ]) {
      tap(t, f, v * gain, d, pan, 0.0024)
    }
    tap(t, 3011, gain * 0.107, 0.081, pan, 0.002, 1, 'dust', 1.916)
    tap(t, 684, gain * 0.169, 0.095, pan, 0.003, 1, 'dust', 1.01)
  }
  function diesel(t, q) {
    const freq = 93.141,
      g = q.level
    for (let j of [1, 2, 3, 5]) {
      tap(t + 0.011 * j, freq * j * 0.991, (g * 0.067) / j, 3.74, q.pan, 0.154, 1.011, 'sawtooth')
      tap(t, freq * 1.498 * j, (g * 0.032) / j, 3.71, q.pan, 0.317, 1.013, 'sawtooth')
    }
    tap(t, 381, g * 0.048, 2.311, q.pan, 0.273, 1, 'dust', 2.33)
  }
  function gull(t, q) {
    const a = rnd(),
      hz = 718 + 155 * a
    for (let j = 0; j < 3; j++) {
      const f = hz * (1 - 0.083 * j)
      tap(t, f, 0.026 * q.level, 0.841, q.pan, 0.186, 1.193, 'triangle')
      tap(t + 0.091, f * 2.175, 0.017 * q.level, 0.676, q.pan, 0.107, 1.078, 'sine')
      tap(t + 0.263, f * 1.117, 0.023 * q.level, 0.464, q.pan, 0.051, 0.615, 'triangle')
      tap(t, f * 1.269, 0.036 * q.level, 0.751, q.pan, 0.197, 1, 'dust', 8)
      t += 0.464 + 0.114 * rnd()
    }
  }
  function chain(t, q) {
    const f = 466.16 + rnd() * 78
    tap(t, 1931, q.level * 0.135, 0.352, q.pan, 0.003, 1, 'dust', 1.01)
    tap(t, f, 0.034 * q.level, 1.31, q.pan, 0.002)
    tap(t, f * 2.439, 0.016 * q.level, 1.21, q.pan)
    tap(t + 0.093, f * 0.66, 0.037 * q.level, 1.181, -q.pan * 0.418, 0.001)
  }
  function walk(t, q) {
    const pitch = 178.2 + 21.81 * rnd()
    tap(t, pitch, 0.027 * q.level, 0.321, q.pan, 0.002, 0.892)
    tap(t, 414, 0.153 * q.level, 0.122, q.pan, 0.003, 1, 'dust', 0.972)
    tap(t, 3806, 0.063 * q.level, 0.103, q.pan, 0.006, 1, 'dust', 1.983)
    tap(t + 0.043, 954, 0.011 * q.level, 0.418, q.pan)
  }
  function surf(t, q) {
    const h = 0.61 + 0.51 * rnd()
    tap(t, 563, 0.071 * q.level, 0.982 * h, q.pan, 0.212, 1, 'dust', 1.21)
    tap(t + 0.184, 1432, 0.042 * q.level, 0.686 * h, q.pan * 0.71, 0.191, 1, 'dust', 1.126)
    tap(t + 0.264, 2214, 0.027 * q.level, 0.812 * h, q.pan * 0.63, 0.124, 1, 'dust', 1.35)
    const a = 314 + rnd() * 741
    tap(t + 0.11, a, 0.01 * q.level, 0.19, q.pan, 0.007, 1.24)
    tap(t + 0.248, a * 1.222, 0.007 * q.level, 0.17, q.pan, 0.006, 1.39)
  }
  function glass(t, q) {
    const a = rnd(),
      freq = 487 + 91 * a
    tap(t, 1102, 0.071 * q.level, 0.066, q.pan, 0.002, 1, 'dust', 1.03)
    tap(t, freq, 0.026 * q.level, 0.186, q.pan, 0.003)
    tap(t + 0.047, freq * 1.416, 0.017 * q.level, 0.262, q.pan)
    tap(t + 0.407, 2.14 * freq, 0.041 * q.level, 0.066, q.pan, 0.001, 1, 'dust', 3.61)
  }
  return { tap, strike, diesel, gull, chain, walk, surf, glass, bus }
}
export function harbourSound(ctx, master) {
  const s = reflections(ctx, master)
  const waterBus = jetAudio(ctx, s)
  const random = toss(269184)
  let active = false,
    last = 0,
    mech = 0,
    crane = 0,
    call = 0,
    fog = 0,
    wash = 0,
    clink = 0,
    foot = 0,
    lastTap = 0
  let started = -1,
    played = 0
  function frame(e, p, t = ctx.currentTime) {
    if (!e || e.aire < 0.005) {
      if (active) s.bus.gain.setTargetAtTime(0, t, 0.141)
      active = false
      waterBus(null, t)
      return
    }
    s.bus.gain.setTargetAtTime(e.aire, t, 0.16)
    if (!active || t < last || t - last > 3.48) {
      active = true
      mech = t + 0.267
      call = t + 3.241
      fog = t + 6.42
      wash = t + 0.053
      crane = t + 0.511
      clink = t + 0.195
    }
    last = t
    waterBus(e, t)
    const bells = p.signalBell
    if (bells && e.pin.d < 137 && p.now < bells.notes.at(-1) + 0.67) {
      if (started !== bells.start) {
        started = bells.start
        played = 0
      }
      // Schedule pairs together to retain the exact interval, even on
      // a long video frame. The envelope fades on leaving the district.
      for (; played < bells.notes.length; played++) {
        const d = bells.notes[played] - p.now
        if (d > 0.971) break
        if (d > -0.31) s.strike(t + max(0.001, d), e.pin, played % 2)
      }
    }
    if (e.watch?.view === 0) {
      const step = floor(e.watch.s * 0.5 + 0.211)
      if (step !== foot && t > lastTap + 0.118) {
        s.walk(t, { level: 0.918, pan: step % 2 ? 0.221 : -0.221 })
        foot = step
        lastTap = t
      }
    }
    if (t >= mech && e.lit.level > 0.01) {
      s.tap(t, 781, 0.037 * e.lit.level, 0.076, e.lit.pan, 0.003, 1, 'dust', 1.36)
      s.tap(t, 341, 0.012 * e.lit.level, 0.172, e.lit.pan)
      mech = t + 0.53937
    }
    if (t >= wash && e.tide > 0.086) {
      s.surf(t, { level: e.tide * (0.531 + 0.286 * random()), pan: 1.77 * random() - 0.885 })
      wash = t + 0.248 + 0.625 * random()
    }
    if (t >= clink && e.market.level > 0.033) {
      s.glass(t, { level: e.market.level * 0.78, pan: random() * 1.62 - 0.81 })
      clink = t + 0.974 + 1.977 * random()
    }
    if (t >= crane && e.crane.level > 0.014) {
      s.chain(t, e.crane)
      crane = t + 3.711 + random() * 5.17
    }
    if (t >= call && e.day > 0.161) {
      s.gull(t, { level: (0.54 + 0.46 * random()) * e.tide, pan: random() * 1.621 - 0.81 })
      call = t + 11.09 + 13 * random()
    }
    if (t >= fog && e.cargo.level > 0.064) {
      if (e.fog || e.cargo.d < 379) s.diesel(t, e.cargo)
      fog = t + 41.291 + 34 * random()
    }
  }
  frame.tones = s
  return frame
}
