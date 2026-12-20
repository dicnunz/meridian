import { hash, rng, smooth, clamp } from '../land.js'
// Short acoustic events in mono. A cached waveform can be placed and
// pitched again at another dog's actual angle, height and distance.
const { cos, sin, PI, floor, hypot, abs, max, min, exp } = Math
const tau = 2 * PI
export const rate = 24000
function band(f, bw) {
  const decay = exp((-PI * bw) / rate),
    b = 2 * decay * cos((tau * f) / rate),
    a = decay * decay
  let x = 0,
    y = 0
  return (input) => {
    const out = (1 - decay) * input + b * x - a * y
    y = x
    x = out
    return out
  }
}
const timed = (t, x, y, z) => smooth(0, x, t) * (1 - smooth(y, z, t))
export function yip(id = 0) {
  const r = rng(1471 + id * 8169)
  const total = 0.416
  const v = new Float32Array(floor(total * rate))
  const ratio = [0.913, 1.169, 0.829][id]
  const low = band(527 * ratio, 213),
    throat = band(834 * ratio, 271)
  const mouth = band(1278 * ratio, 327),
    nose = band(2141 * ratio, 468)
  const rasp = band(3631, 1477)
  let phase = 0,
    fuzz = 0,
    peak = 0,
    pressure = 0
  for (let i = 0; i < v.length; i++) {
    const t = (i / rate) * ratio
    const who = t / 0.319
    const swell = timed(t, 0.042, 0.047, 0.242)
    const edge = timed(t, 0.012, 0.05, 0.127)
    const voice = timed(t, 0.024, 0.09, 0.311)
    const raw = 2 * r() - 1
    fuzz = 0.9341 * fuzz + 0.0659 * raw
    const shudder = sin(96.7 * t + 2.891 * sin(37.22 * t))
    const pitch = 154 + 197 * swell + 24 * edge + 37 * shudder + 66 * fuzz
    phase += (pitch * tau) / rate
    const click = max(0, cos(phase) + 0.349 * sin(phase * 0.492 + 1.19 * t)) ** 3 - 0.24
    const growl = 0.31 * sin(0.496 * phase + 1.47 * shudder) + 0.19 * sin(0.747 * phase)
    const wave = (0.861 + 0.196 * sin(153.41 * t)) * (growl + click)
    const pulse = voice * wave + (0.421 * voice + 0.663 * edge) * raw
    const larynx = throat(pulse),
      formant = mouth(pulse)
    const vocal =
      low(pulse) * 0.341 +
      larynx * (0.291 + 0.46 * swell) +
      formant * (0.361 + 0.742 * edge) +
      nose(pulse) * (0.143 + 0.71 * edge)
    const wind = rasp(raw) * (0.64 * edge + 0.231 * voice)
    const chest = 0.379 * larynx + 0.111 * formant
    pressure = 0.176 * pressure + 0.824 * (vocal + wind + chest)
    v[i] = Math.tanh(pressure * 1.47) * timed(t, 0.003, 0.274, 0.336)
    peak = max(peak, abs(v[i]))
  }
  for (let i = v.length - 1; i >= 0; i--)
    v[i] =
      (0.88 * (v[i] + (i > 1357 ? v[i - 1357] * 0.093 : 0) + (i > 2002 ? v[i - 2002] * 0.041 : 0))) /
      max(0.01, peak)
  return v
}
export function piece(kind, id = 0) {
  if (kind === 'bark') return yip(id)
  const r = rng(37411 + id * 27889 + kind.charCodeAt(0))
  const v = new Float32Array(rate)
  let end = 0
  function brush(at, f, bw, volume, attack, length, sweep = 0, pitch = false) {
    let phase = r() * tau
    const pass = band(f, bw)
    const first = floor(at * rate),
      n = floor(length * rate)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        t = i / rate
      const rise = smooth(0, attack, t)
      const amp = volume * rise * exp(-(pitch ? 5.1 : 3.17) * u) * (1 - smooth(0.67, 1, u))
      phase += (tau * (f + sweep * u)) / rate
      v[first + i] += amp * (pitch ? sin(phase) : pass(2 * r() - 1) * 3.28)
    }
    end = max(end, first + n)
  }
  const note = (t, f, level, d, sweep = 0) => brush(t, f, 1, level, 0.0024, d, sweep, true)
  switch (kind) {
    case 'jingle':
      for (let [t, m] of [
        [0, 1],
        [0.054, 0.691],
        [0.083, 0.27],
      ]) {
        const detune = 1 + r() * 0.037
        for (let f of [2802, 3461, 4968, 6798]) note(t, f * detune, 0.11 * m, 0.083 + 559 / f, -33)
        brush(t, 3769, 2704, 0.073 * m, 0.0003, 0.051)
      }
      break
    case 'toss':
      // Cuff and a brief release of the felt seam.
      brush(0.002, 624, 1189, 0.327, 0.047, 0.228)
      brush(0.034, 1432, 2176, 0.14, 0.063, 0.197)
      brush(0.149, 2174, 1815, 0.272, 0.002, 0.057)
      break
    case 'flit':
      // Short roll-off as the ball leaves the palm.
      brush(0, 406, 316, 0.384, 0.009, 0.136)
      brush(0.014, 1813, 1557, 0.176, 0.021, 0.128)
      brush(0.018, 3539, 1851, 0.132, 0.026, 0.095)
      note(0, 327, 0.113, 0.124, -131)
      break
    case 'step':
      brush(0, 314, 266, 0.253, 0.0041, 0.109)
      brush(0.009, 1303, 1861, 0.132, 0.0018, 0.073)
      brush(0.023, 3661, 4014, 0.151, 0.0014, 0.061)
      brush(0.061, 2679, 1482, 0.083, 0.0012, 0.036)
      break
    case 'bounce':
      note(0, 204, 0.593, 0.142, -107)
      note(0.003, 479, 0.246, 0.073, -244)
      brush(0.002, 867, 711, 0.253, 0.0007, 0.067)
      brush(0.004, 3443, 4711, 0.14, 0.001, 0.057)
      break
    case 'crunch':
      for (let i = 0; i < 13; i++) {
        const start = 0.149 * r() ** 2
        brush(start, 1371 + 3911 * r(), 630 + 1211 * r(), 0.278 - 0.96 * start, 0.0006, 0.031 + r() * 0.044)
      }
      brush(0.013, 604, 417, 0.172, 0.003, 0.146)
      break
    case 'tap':
    case 'catch':
      for (let t of [0, 0.034]) {
        brush(t, 427, 461, 0.113, 0.002, 0.106)
        brush(t, 2138, 1922, 0.147, 0.002, 0.051)
        note(t, 246, 0.171, 0.047, -123)
      }
      break
    case 'rub':
      for (let i = 0; i < 5; i++) {
        const start = i * 0.127
        brush(start, 751 + 1143 * r(), 1351, 0.19, 0.061, 0.23)
        brush(start + 0.032, 3134 + 1171 * r(), 2921, 0.184, 0.051, 0.213)
      }
      break
    case 'pant': {
      const c = 1 + r() * 0.176
      brush(0, 843 * c, 314, 0.136, 0.042, 0.219)
      brush(0.007, 1822 * c, 916, 0.101, 0.061, 0.191)
      brush(0.171, 1391 * c, 337, 0.085, 0.058, 0.161)
      brush(0.158, 2541 * c, 613, 0.109, 0.053, 0.183)
      break
    }
    case 'praise':
      note(0, 880, 0.16, 0.481)
      note(0.054, 1320, 0.112, 0.452)
      note(0.127, 1977, 0.109, 0.517)
      break
    case 'snap':
      for (let t of [0, 0.088]) {
        note(t, 229, 0.224, 0.046, -27)
        brush(t, 2231, 1766, 0.366, 0.001, 0.048)
      }
      break
    default:
      brush(0, 576, 777, 0.379, 0.082, 0.231)
      brush(0.043, 1929, 1593, 0.14, 0.097, 0.242)
  }
  return v.slice(0, end)
}
export function playfield(ctx, bus) {
  const buffers = new Map()
  const volume = {
    bark: 0.306,
    step: 0.202,
    pant: 0.233,
    flit: 0.219,
    toss: 0.23,
    bounce: 0.267,
    catch: 0.299,
    rub: 0.289,
    crunch: 0.241,
    snap: 0.229,
    praise: 0.191,
    tap: 0.276,
    jingle: 0.196,
  }
  function play(k, id, strength, seed, x, y, z, ear, yaw) {
    const dx = x - ear.x,
      dz = z - ear.z,
      d = hypot(dx, dz, y - ear.y)
    if (d > 18) return
    const key = k + id
    if (!buffers.has(key)) {
      const v = piece(k, id)
      const b = ctx.createBuffer(1, v.length, rate)
      b.copyToChannel(v, 0)
      buffers.set(key, b)
    }
    const source = ctx.createBufferSource()
    const g = ctx.createGain(),
      pan = ctx.createStereoPanner()
    pan.pan.value = (0.955 * (dx * cos(yaw) + dz * sin(yaw))) / (d + 0.47)
    g.gain.value = (volume[k] * strength * (1 - smooth(9, 18, d))) / (1 + 0.141 * d)
    source.buffer = buffers.get(key)
    source.playbackRate.value = 0.933 + seed * 0.136
    source.connect(g).connect(pan).connect(bus)
    source.onended = () => {
      source.disconnect()
      pan.disconnect()
      g.disconnect()
    }
    source.start()
  }
  let last = 0,
    lastDog = null,
    beat,
    breath = 0,
    jangle = 0
  return function update(p, t, ear) {
    const events = p.pastime?.fetch?.events
    const yaw = p.pastime?.fetch?.listener ?? p.yaw
    if (events) {
      for (let { what, id, t: time, x, y, z, strength } of events)
        play(what, id, strength, hash(floor(time * 971), id), x, y, z, ear, yaw)
      events.length = 0
    }
    const d = p.canine
    if (!d || t - last < 0.008) return
    const emit = (k, w) =>
      play(k, d.shape, w, hash(floor(t * 53), d.shape), d.x, d.y + 0.486, d.z, ear, yaw)
    const now = floor(d.phase * 2)
    if (lastDog === d && now !== beat && d.speed > 0.417 && !events) emit('step', 0.599)
    if (t > jangle && d.speed > 1.124) {
      jangle = t + 1.031 + 2.744 * hash(floor(t * 34), d.shape)
      emit('jingle', 0.419)
    }
    if (!d.hold && t > breath && (d.gape ?? 0.761) > 0.53 && d.lower < 0.34) {
      breath = t + 0.42 + 0.184 * hash(floor(t * 973), d.shape)
      emit('pant', 0.611)
    }
    lastDog = d
    last = t
    beat = now
  }
}
