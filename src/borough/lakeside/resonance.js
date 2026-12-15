// Voices of a Hollis car. Most short sounds are excited modes of a
// piece of metal, a drum of air or the hollow wood beneath the seats.
// Set the pitch at playback, so seven cars share these impulse buffers.
const { max, min, round, cos, exp, sin, PI } = Math
const sampleRate = 24000,
  tau = (2 * PI) / sampleRate

// [frequency, strength, seconds to -60dB, onset in seconds]
const modes = {
  gong: [
    [293.5, 0.29, 2.24],
    [587, 0.59, 3.12],
    [590.7, 0.27, 2.94],
    [724.3, 0.19, 2.34, 0.001],
    [914.8, 0.11, 1.62],
    [1198, 0.23, 1.38],
    [1213, 0.12, 1.24],
    [1641, 0.14, 0.559],
    [2354, 0.067, 0.714],
    [3118, 0.081, 0.31],
    [3545, 0.064, 0.184],
    [4611, 0.041, 0.223],
    [6183, 0.05, 0.062],
    [8719, 0.034, 0.049],
  ],
  call: [
    [744.83, 0.381, 1.26],
    [753.42, 0.23, 1.21],
    [1301.6, 0.33, 0.612],
    [1357.8, 0.19, 0.553],
    [2069.1, 0.231, 0.547],
    [2178.8, 0.184, 0.456],
    [2722.2, 0.116, 0.425],
    [3571.1, 0.093, 0.326],
    [4092.6, 0.101, 0.341],
    [5038.8, 0.11, 0.181],
    [7675.1, 0.13, 0.089],
    [9243.7, 0.063, 0.061],
  ],
  bar: [
    [493.883, 0.679, 1.766],
    [495.111, 0.111, 1.377],
    [985.84, 0.098, 1.196],
    [1479.42, 0.016, 1.056],
    [1946.594, 0.068, 0.812],
    [3071.3, 0.034, 0.348],
    [5421.94, 0.024, 0.188],
  ],
  join: [
    [58, 0.461, 0.278],
    [105, 0.268, 0.341],
    [111, 0.246, 0.183],
    [137, 0.17, 0.261],
    [193, 0.182, 0.117],
    [281, 0.24, 0.097],
    [328, 0.273, 0.112],
    [508, 0.164, 0.084],
    [695, 0.151, 0.095],
    [1034, 0.084, 0.072],
    [1671, 0.101, 0.219],
    [2593, 0.112, 0.098],
    [3762, 0.061, 0.067],
    [7117, 0.083, 0.064],
    [326, 0.216, 0.082, 0.0121],
    [1688, 0.083, 0.071, 0.0083],
    [4189, 0.103, 0.069, 0.0097],
  ],
  knock: [
    [67, 0.371, 0.244],
    [91, 0.256, 0.221],
    [217, 0.219, 0.153],
    [261, 0.351, 0.158],
    [482, 0.218, 0.092],
    [689, 0.197, 0.146],
    [1024, 0.109, 0.124],
    [1536, 0.094, 0.075],
    [3096, 0.126, 0.061],
    [6601, 0.071, 0.021],
  ],
  click: [
    [173, 0.231, 0.095],
    [198, 0.186, 0.089],
    [243, 0.209, 0.069],
    [303, 0.278, 0.081],
    [716, 0.287, 0.042],
    [911, 0.261, 0.064],
    [1042, 0.166, 0.063],
    [1447, 0.211, 0.091],
    [1833, 0.189, 0.04],
    [2174, 0.111, 0.038],
    [3694, 0.063, 0.055],
    [5654, 0.119, 0.032],
    [6274, 0.067, 0.059],
    [8325, 0.152, 0.016],
    [1460, 0.146, 0.032, 0.012],
    [3132, 0.187, 0.034, 0.014],
    [6397, 0.108, 0.021, 0.015],
  ],
  tick: [
    [1364, 0.23, 0.193],
    [1817, 0.31, 0.266],
    [1963, 0.24, 0.266],
    [2347, 0.27, 0.198],
    [2787, 0.15, 0.332],
    [3828, 0.164, 0.222],
    [4715, 0.141, 0.271],
    [5931, 0.097, 0.17],
    [7062, 0.155, 0.062],
  ],
  sole: [
    [77, 0.239, 0.216],
    [122, 0.334, 0.18],
    [204, 0.224, 0.179],
    [244, 0.372, 0.119],
    [419, 0.113, 0.086],
    [526, 0.166, 0.057],
    [1039, 0.094, 0.057],
    [4273, 0.141, 0.016],
    [371, 0.113, 0.13, 0.067],
    [118, 0.165, 0.161, 0.081],
    [513, 0.125, 0.116, 0.094],
    [2253, 0.082, 0.061, 0.097],
  ],
}
let prepared
export function recordCar() {
  return new Map(
    [...Object.keys(modes), 'glide', 'swerve', 'wipe', 'whistle', 'valve'].map((name) => [
      name,
      renderVoice(name),
    ]),
  )
}
export function keepVoices(data) {
  if (data instanceof Map) prepared = data
}
export function carriageVoices(ctx) {
  const bank = new Map()
  function voice(name) {
    if (bank.has(name)) return bank.get(name)
    const data = prepared?.get(name) ?? renderVoice(name)
    const sample = ctx.createBuffer(1, data.length, sampleRate)
    sample.getChannelData(0).set(data)
    bank.set(name, sample)
    return sample
  }
  return { voice, bank }
}
function renderVoice(name) {
  let seed = 331325505
  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return seed / 2147483648
  }
  for (let ch of name) seed = Math.imul(seed, 31) ^ ch.charCodeAt(0)
  const notes = modes[name]
  const wet = name === 'valve'
  const whistle = name === 'whistle'
  const drag = name === 'swerve' || name === 'glide'
  const glass = name === 'wipe'
  const ring = name === 'gong' || name === 'bar' || name === 'call'
  const length = wet
    ? 0.961
    : whistle
      ? 1.846
      : glass
        ? 0.241
        : drag
          ? 0.862
          : max(...notes.map((a) => a[2] + (a[3] || 0))) + 0.011
  const v = new Float32Array(Math.ceil(sampleRate * length))
  const n = v.length
  if (notes) {
    for (let [hz, gain, time, delay = 0] of notes) {
      const r = exp(-6.91 / (time * sampleRate))
      const offset = round(delay * sampleRate)
      const A = 2 * r * cos(tau * hz),
        B = r * r
      let a = 0,
        b = (-gain * sin(tau * hz)) / r
      const end = min(offset + round(sampleRate * time), n)
      for (let j = offset; j < end; j++) {
        const y = A * a - B * b
        v[j] += y
        b = a
        a = y
      }
    }
  }
  // Noise runs through a low body resonance and a brighter edge.
  // Stay deterministic to permit comparisons in a silent browser.
  const f = wet ? 1461 : whistle ? 921 : glass ? 1384 : drag ? 468 : 2108
  const a = 1 - exp(-tau * f)
  const b = 1 - exp(-tau * (wet ? 409 : whistle ? 417 : glass ? 581 : drag ? 234 : 911))
  let high = 0,
    low = 0,
    old = 0,
    throat = 0,
    phase = 0,
    peak = 0.001
  for (let j = 0; j < n; j++) {
    const t = j / sampleRate,
      u = j / n
    const w = random()
    high += a * (w - high)
    low += b * (high - low)
    const band = high - low
    const bright = w - high
    if (whistle) {
      const attack = 1 - exp(-t * 16)
      const fall = min(1, max(0, (1.5 - t) / 0.321))
      const air = exp(-max(0, t - 1.048) * 5.82)
      throat += 0.0181 * (band - throat)
      phase += tau * (0.944 + 0.065 * attack + 0.0017 * sin(t * 29) + 0.026 * throat - 0.049 * (1 - fall))
      const whistle =
        sin(293.665 * phase + 0.037 * band) +
        0.29 * sin(587.33 * phase) +
        0.279 * sin(440 * phase) +
        0.071 * sin(881.43 * phase)
      v[j] = (0.996 * whistle * attack * fall + 0.134 * bright + 0.458 * band) * air * (1 - exp(-65 * t))
    } else if (wet) {
      const valve =
        (1 - exp(-t * 166)) *
        (0.451 + 0.612 * exp(-t * 7)) *
        (1 - 0.332 * exp(-((t - 0.082) ** 2) / 0.00084))
      v[j] = (1.123 * band + 0.223 * bright + 0.673 * low) * valve * exp(-t * 5.42)
    } else if (drag) {
      const force = sin(PI * u) ** 0.626
      const ratio = name === 'glide' ? 1 - u : u
      phase += tau * (0.32 + 0.68 * force)
      v[j] =
        (0.91 * band +
          0.541 * low +
          0.027 * bright +
          0.042 * sin(phase * 191) +
          0.023 * sin(phase * 382) +
          0.028 * sin(phase * 263)) *
        force
      v[j] *= 0.739 + 0.101 * sin(phase * 28) + 0.114 * sin(phase * 9 + 1) + 0.221 * ratio
    } else if (glass) {
      phase += tau * (0.43 + 0.1 * sin(t * 31)) * (1 - u)
      v[j] =
        (0.611 * band + 0.163 * bright + 0.194 * sin(phase * 614)) * sin(PI * ease(u)) ** 2 * exp(-t * 8.6)
    } else {
      const strength = ring
        ? name === 'bar'
          ? 0.073
          : 0.277
        : name === 'sole'
          ? 0.326
          : name === 'join'
            ? 1.196
            : 0.493
      const decay = ring ? 264 : name === 'sole' ? 51 : 163
      v[j] += strength * (band + 0.22 * bright + low * 0.43) * exp(-t * decay)
      v[j] *= min(1, t * (ring ? (name === 'bar' ? 192 : 1791) : 2491))
    }
    // Roll off DC before normalising and taper the last few cycles.
    old += 0.005 * (v[j] - old)
    v[j] = (v[j] - old) * min(1, (n - j) / 137, j / 8)
    peak = max(peak, Math.abs(v[j]))
  }
  for (let j = 0; j < n; j++) v[j] /= peak
  return v
}
const ease = (u) => u * u * (3 - 2 * u)
