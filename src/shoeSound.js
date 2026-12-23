// Generate a few variations of each contact on first use. The grains
// represent individual stones, leaf stems, snow crystals or droplets.
// One mono source and a panner are all a playing foot needs.
const tau = Math.PI * 2
export const foleyRate = 24000
export const materials = [
  'wood',
  'tile',
  'road',
  'gravel',
  'snow',
  'grass',
  'leaves',
  'sand',
  'shore',
  'wet',
  'water',
  'steel',
]
export function soleSample(material, variant = 0) {
  const rate = foleyRate
  const duration = material === 'steel' ? 0.612 : material === 'tile' || material === 'wood' ? 0.483 : 0.386
  const out = new Float32Array(Math.ceil(duration * rate))
  let seed = 853195 + Math.imul(41851, variant) + Math.imul(93481, materials.indexOf(material) + 1)
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const drift = 0.937 + 0.114 * random()
  function knock(at, pitch, tail, gain, ratio = 1.1) {
    const begin = Math.round(rate * at),
      end = Math.min(out.length, begin + Math.ceil(rate * tail * 8))
    const decay = Math.exp(-1 / (rate * tail)),
      base = (tau * pitch * drift) / rate
    let phase = 0,
      envelope = 1
    for (let i = begin; i < end; i++) {
      out[i] += Math.min(1, (i - begin) * 0.042) * envelope * gain * Math.sin(phase)
      phase += base * (1 + (ratio - 1) * envelope)
      envelope *= decay
    }
  }
  function brush(at, pitch, q, attack, tail, gain) {
    // Constant-peak bandpass, so narrow resonances keep ringing briefly
    // after their excitation without adding discontinuities to the mix.
    const begin = Math.round(rate * at)
    const end = Math.min(out.length, begin + Math.ceil(rate * tail * 6.71 + rate * attack))
    const k = (tau * pitch * drift) / rate,
      a = Math.sin(k) / (2 * q),
      b0 = a / (1 + a),
      a1 = (2 * Math.cos(k)) / (1 + a),
      a2 = (a - 1) / (1 + a)
    const decay = Math.exp(-1 / (rate * tail))
    let u = 0,
      v = 0,
      y = 0,
      z = 0
    const ramp = Math.max(1, attack * rate)
    let amp = gain
    for (let i = begin; i < end; i++) {
      const x = random() * 2 - 1
      const n = b0 * (x - v) + a1 * y + a2 * z
      out[i] += amp * n * Math.min(1, (i - begin) / ramp)
      v = u
      u = x
      z = y
      y = n
      if (i > begin + ramp) amp *= decay
    }
  }
  const slap = 0.023 + 0.021 * random(),
    release = 0.109 + 0.033 * random()
  const hard = material === 'steel' || material === 'wood' || material === 'road' || material === 'tile' || material === 'wet'
  const loose = material === 'gravel' || material === 'leaves' || material === 'grass'
  // Initial compression of the heel, then contact of the flexible sole.
  knock(0.001, 76, 0.023, hard ? 0.328 : 0.313, 1.93)
  knock(slap, 114, 0.018, hard ? 0.242 : 0.185, 1.42)
  brush(0, 139, 0.683, 0.003, 0.031, hard ? 2.142 : 2.71)
  brush(0.006, 365, 0.621, 0.003, 0.026, hard ? 1.17 : 0.784)
  brush(slap, 612, 0.873, 0.006, 0.031, hard ? 1.036 : 0.563)
  brush(release, 984, 0.72, 0.014, 0.026, 0.142)
  if (hard) {
    brush(0.001, 1523, 0.943, 0.001, 0.009, 0.512)
    brush(slap + 0.001, 3049, 1.72, 0.001, 0.011, 0.231)
    brush(release, 1674, 1.371, 0.002, 0.019, 0.163)
  }
  if (hard) {
    // Uneven little slip-stick impulses as the lugs cease sliding.
    // The cuff and fabric follow the motion of the leg a little later.
    const roll = 0.016 + 0.031 * random()
    const rustle = 0.7 + random() * 0.64
    for (let i = 0; i < 17; i++) {
      const t = random()
      brush(slap + t * roll, 855 + random() * 1926, 2.2, 0.0003, .0041,
        0.215 * (1.07 - t) * (1.7 - random()))
    }
    brush(release - 0.034, 1320, 0.73, 0.032, 0.043, 0.16 * rustle)
    brush(release, 2583, 1.02, 0.024, 0.025, 0.094 * rustle)
    brush(0.162, 571, 0.872, 0.053, 0.037, 0.097 * rustle)
    if (material === 'tile' && variant % 3 !== 0) {
      const f = 878 + 380 * random()
      const dur = 0.007 + random() * .019
      knock(release, f, dur, 0.054, 1.124)
      knock(release + 0.005, 2.11 * f, dur * .619, 0.031, .911)
    }
  }
  if (material === 'steel') {
    // Hinged slats against two long carrying beams. The short ring is
    // inharmonic and rattles once when the forefoot takes the load.
    for (let [f, gain, decay] of [
      [81, 0.179, 0.095], [157, 0.231, 0.073], [279, 0.122, 0.15],
      [470, 0.149, 0.087], [757, 0.096, 0.078], [1092, 0.068, 0.088], [1779, 0.056, 0.137],
    ]) {
      knock(0.002, f, decay, gain, 1.0023)
      knock(slap + 0.007, f, 0.73 * decay, gain * 0.615, 1.0009)
    }
    for (let n of [0.004, slap, slap + 0.018, release]) {
      brush(n, 2826, 2.78, 0.0007, 0.011, n === release ? 0.11 : 0.32)
      brush(n + 0.002, 6224, 2.03, 0.0013, 0.013, 0.127)
    }
  }
  if (material === 'wood') {
    for (let f of [109, 206, 257, 363, 674]) {
      knock(0.004, f, 0.039, 0.276 * (126 / f) ** 0.65, 1.022)
      knock(slap, f, 0.026, 0.106 * (117 / f) ** 0.73, 1.014)
    }
    brush(slap, 523, 3.1, 0.003, 0.031, 0.61)
  }
  if (material === 'tile') {
    knock(0.003, 508, 0.024, 0.103)
    knock(0.001, 1674, 0.011, 0.068)
    brush(0.006, 3120, 2.48, 0.002, 0.019, 0.23)
    if (variant % 3 === 1) knock(release, 1259, 0.017, 0.056, 1.23)
  }
  if (loose) {
    const rock = material === 'gravel',
      leaves = material === 'leaves'
    const grains = rock ? 42 : leaves ? 47 : 24
    brush(0.003, rock ? 810 : 1220, 0.802, 0.019, 0.053, 0.744)
    brush(slap, rock ? 3406 : 4014, 1.13, 0.008, 0.052, rock ? 0.281 : leaves ? 0.492 : 0.196)
    for (let i = 0; i < grains; i++) {
      const t = random() ** 1.72
      const at = 0.012 + t * 0.159
      const amp = (0.5 + random()) * (rock ? 0.51 : leaves ? 0.362 : 0.226) * (1 - 0.63 * t)
      const f = (rock ? 784 : leaves ? 1714 : 2192) + random() * (rock ? 2830 : 4720)
      brush(at, f, rock ? 3.2 : 1.706, 0.00036, 0.0016 + random() * 0.0052, amp)
      if (rock && i % 4 === 1) knock(at, f * 0.69, 0.0027, 0.094, 1.24)
    }
    if (!rock) brush(release - 0.028, 1704, 0.741, 0.026, 0.036, leaves ? 0.516 : 0.374)
  }
  if (material === 'sand' || material === 'shore') {
    brush(0.003, 455, 0.56, 0.006, 0.051, 1.38)
    brush(0.016, 1800, 0.7, 0.012, 0.036, 0.517)
    brush(slap + 0.013, 4462, 1.52, 0.017, 0.029, 0.427)
    brush(release, 2403, 0.83, 0.017, 0.023, 0.254)
    for (let j = 0; j < 32; j++)
      brush(0.017 + 0.117 * random(), 1980 + random() * 4390, 2.5, 0.00082, 0.00145, 0.204)
  }
  if (material === 'snow') {
    brush(0.001, 375, 0.65, 0.011, 0.049, 1.13)
    brush(0.025, 1221, 1.34, 0.021, 0.046, 1.48)
    brush(0.039, 3108, 1.45, 0.022, 0.036, 0.821)
    for (let j = 0; j < 88; j++) {
      const t = random(),
        d = 0.001 + random() * 0.003
      brush(
        0.018 + 0.11 * t,
        930 + random() * 3773,
        1.05 + t * 1.58,
        0.001,
        d,
        (0.251 + random() * 0.471) * (0.51 + Math.sin(t * Math.PI)),
      )
    }
    brush(release, 1139, 1.73, 0.008, 0.019, 0.316)
    for (let j = 0; j < 6; j++) knock(0.039 + j * 0.007, 627 + random() * 130, 0.007, 0.074, 0.87)
  }
  if (material === 'water' || material === 'shore' || material === 'wet') {
    const depth = material === 'water' ? 1.12 : material === 'shore' ? 0.742 : 0.524
    brush(0.012, 785, 0.49, 0.013, 0.051, 1.28 * depth)
    brush(0.033, 2653, 0.63, 0.013, 0.039, 0.76 * depth)
    for (let i = 0; i < 30 * depth; i++) {
      const t = 0.026 + 0.219 * random() ** 1.5
      const f = 744 + random() * 3728
      knock(t, f, 0.003 + random() * 0.004, 0.142 * depth, 0.71)
      brush(t, f, 1.82, 0.001, 0.003, 0.396 * depth)
    }
    brush(release, 4179, 0.891, 0.003, 0.038, 0.463 * depth)
  }
  // A tight early reflection distinguishes timber rooms and stone foyers.
  if (material === 'tile' || material === 'wood') {
    for (let [ms, attenuation] of [
      [18, 0.167],
      [27, -0.096],
      [46, 0.081],
      [82, 0.039],
      [119, -0.024],
    ]) {
      const lag = Math.round(ms * rate * 0.001)
      const amount = material === 'tile' ? attenuation : attenuation * 0.621
      for (let j = out.length - 1; j >= lag; j--) out[j] += out[j - lag] * amount
    }
  }
  let power = 0,
    peak = 0
  for (let i = 0; i < out.length; i++) {
    out[i] *= Math.min(1, (out.length - 1 - i) / 312)
    peak = Math.max(peak, Math.abs(out[i]))
    power += out[i] ** 2
  }
  const level = Math.min(0.658 / peak, 0.051 / Math.sqrt(power / (rate * 0.42)))
  for (let i = 0; i < out.length; i++) out[i] *= level
  return out
}
export function shoeSound(ctx, destination) {
  const cache = new Map()
  let serial = 0
  function step(t, event, interior = false, catchFoot = false) {
    const material = (event.groundType === 'road' || event.groundType === 'tile') && event.wet > 0.12 ? 'wet' : event.groundType
    serial++
    const index = (serial * 3 + Math.floor(serial / 3) + Math.floor(serial / 9)) % 7
    const key = material + index
    let buffer = cache.get(key)
    if (!buffer) {
      const data = soleSample(material, index)
      buffer = ctx.createBuffer(1, data.length, foleyRate)
      buffer.getChannelData(0).set(data)
      cache.set(key, buffer)
    }
    const source = ctx.createBufferSource()
    const gain = ctx.createGain(),
      ear = ctx.createStereoPanner()
    source.buffer = buffer
    source.playbackRate.value = 0.889 + Math.min(8, event.speed) * 0.033 + 0.029 * Math.sin(serial * 18.64)
    if (event.landing) source.playbackRate.value *= catchFoot ? .817 : .939
    ear.pan.value = event.side * (interior ? 0.103 : 0.149) * (catchFoot ? -1 : 1)
    gain.gain.value = (interior ? 0.612 : 1) * (0.469 + event.impulse * 0.671) * (0.979 + 0.063 * Math.sin((serial * 41) % 197))
    if (catchFoot) gain.gain.value *= .518
    source.connect(gain)
    gain.connect(ear)
    ear.connect(destination)
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      ear.disconnect()
    }
    source.start(t)
    if (event.landing && !catchFoot) step(t + .083 - .041 * event.landing, event, interior, true)
  }
  return step
}
