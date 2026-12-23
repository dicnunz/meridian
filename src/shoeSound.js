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
  const slap = 0.028 + 0.057 * random() ** 1.17,
    release = 0.107 + 0.081 * random()
  const hard = material === 'steel' || material === 'wood' || material === 'road' || material === 'tile' || material === 'wet'
  const loose = material === 'gravel' || material === 'leaves' || material === 'grass'
  // Initial compression of the heel, then contact of the flexible sole.
  // A flat landing excites most of the floor at once. A heel-first
  // landing has a softer leading edge and a second pressure maximum.
  const flat = Math.max(0, (0.076 - slap) * 20)
  const toe = hard ? 1.471 - 0.723 * flat : 0.954
  knock(0.0037, 71, 0.019, hard ? 0.193 + flat * 0.041 : 0.313, 1.372)
  knock(slap, 97, 0.014, hard ? 0.133 * toe : 0.185, 1.37)
  brush(0, 123, 0.86, 0.009, 0.021, hard ? 1.55 : 2.71)
  brush(0.001, 295, 0.923, 0.004, 0.016, hard ? 0.618 : 0.784)
  brush(slap, 436, 1.149, 0.003, 0.011, hard ? 0.512 * toe : 0.523)
  brush(release, 984, 0.72, 0.014, 0.026, 0.142)
  if (hard) {
    brush(0.0018, 1657, 1.313, 0.0008, 0.004, 0.37)
    brush(0.0021, 4612, 2.866, 0.0004, 0.007, 0.257)
    brush(slap + 0.001, 3247, 1.72, 0.001, 0.008, 0.277 * toe)
    brush(release, 1674, 1.371, 0.006, 0.014, 0.149)
    // Compression and unrolling of a lugged rubber sole, one partial
    // width at a time. The smallest pieces of grit skate away.
    for (let i = 0; i < 6; i++) {
      const f = random()
      const at = 0.002 + slap*f*f
      const vol = (1-f*.522) * (.154 + .162*random())
      brush(at, 403 + 637*random(), 3.21, .0003, .006, vol * 1.53)
      brush(at, 1171 + 3197*random(), 2.88, .0004, .003, vol)
    }
    for (let i = 0; i < 23; i++) {
      const v = random() ** 1.77
      const at = slap + .003 + .121*v
      const f = 2187 + 5711*random()
      brush(at, f, 2.791, .00021, .0021, .248*(1.-.7*v)*random())
    }

    // Uneven little slip-stick impulses as the lugs cease sliding.
    // The cuff and fabric follow the motion of the leg a little later.
    const roll = 0.016 + 0.031 * random()
    const rustle = 0.7 + random() * 0.64
    for (let i = 0; i < 17; i++) {
      const t = random()
      brush(slap + t * roll, 855 + random() * 1926, 2.2, 0.0003, .0041,
        0.246 * (1.07 - t) * (1.7 - random()))
    }
    brush(release - 0.053, 1220, 0.803, 0.024, 0.026, 0.149 * rustle)
    brush(release, 2713, 1.02, 0.014, 0.018, 0.091 * rustle)
    brush(release - 0.037, 517, 1.092, 0.046, 0.043, 0.131 * rustle)
    // As weight passes over the toe there is a small pull across the
    // smooth floor, then a creak from the upper. This follows rather
    // than coincides with the initial compression.
    const at = release + .017*random()
    const tension = .036 + .132*random()
    brush(at, 459+167*random(), 3.86, .011, .013, .362*tension)
    brush(at+.022, 3190, 1.512, .012, .013, .413*tension)
    for(let i=0;i<8;i++){
      const t=i/7
      brush(at+t*t*.033, 2630-1710*t, 9.61, .00029, .00254,
            tension*(.74+.43*Math.sin(4*t))*(.12+random()))
    }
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
      const w = f < 300 ? .216 : .487
      knock(0.002, f, decay, gain * w, 1.0093)
      knock(slap + 0.007, f, 0.73 * decay, gain * w * 0.373, 1.0029)
      for(let n=0; n<5; n++) {
        const hz = f * (0.837 + 0.476*random())
        const at = 0.0003 + 0.019*random()
        knock(at,hz,decay*(.53+.59*random()),gain * .143, 1.017)
        brush(at,hz,8.1,.0005,decay*.469,gain*3.27)
      }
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
    const film = material === 'wet'
    brush(0.009, film ? 975 : 785, 0.59, 0.009, 0.047, (film ? .562 : 1.28) * depth)
    brush(slap, 2653, 0.88, 0.009, 0.033, 0.713 * depth)
    // Water driven out from under the tread breaks into tiny sheets.
    // Modulate each break separately, leaving the toe pick-up audible.
    if (film) for (let j=0; j<74; j++) {
      const u=random()**1.274, late=j%4===0
      const t=(late?release+.037:slap*.763)+.134*u
      const f=1944+4386*random()**1.54
      const a=(.29-.24*u)*(.2+.73*random())*(late?.818:1)
      knock(t,f,.002+.0037*random(),.37*a,.791)
      brush(t,f*1.32,1.974,.00023,.0034,a)
    }
    for (let i = 0; i < 30 * depth; i++) {
      const t = 0.026 + 0.219 * random() ** 1.5
      const f = 744 + random() * 3728
      knock(t, f, 0.003 + random() * 0.004, 0.142 * depth, 0.71)
      brush(t, f, 1.82, 0.001, 0.003, 0.396 * depth)
    }
    brush(release, 4179, 0.891, 0.003, 0.038, 0.463 * depth)
  }
  // The close cuff folds, catches and opens on the opposite leg.
  // Scuffed seams rub in clusters. A second, lighter fold follows.
  const cloth = (.63+.67*random()) * (hard ? 1 : .773)
  for (let i=0; i<2; i++) {
    const at = (i ? release+.063 : .027) + .027*random()
    const a = (i ? 1 : .697) * cloth
    brush(at, 406, .62, .044, .036, .162*a)
    brush(at+.014, 1553, .79, .033, .042, .076*a)
    brush(at+.047, 3530, .871, .043, .019, .042*a)
    for (let j=0;j<29;j++) {
      const u = random(), g = Math.sin(Math.PI*u)
      const t = at+u*.117
      brush(t, 531+2736*random(), 1.37, .002, .006, (.015+random()*.043)*a*g)
    }
  }
  if (hard) {
    // The body damps the exposed heel strike. Air above the toe
    // restores the higher frequencies during the release.
    let contact=0,short=0,tail=0
    for(let i=0;i<out.length;i++){
      const t=i/rate
      const mix=.31+.41*Math.min(1,Math.max(0,(t-slap)*23))
      const x=out[i]
      contact+=.26*(x-contact)
      short+=.546*(x-short)
      tail+=.063*(short-tail)
      const y=(.71*contact+.21*tail)*(1-mix)+mix*(short*.766+x*.234)
      const a=2.86*y
      out[i]=.287*(a/Math.sqrt(1+a*a))*(.847+.153*mix)
    }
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
  const level = Math.min(0.619 / peak, 0.051 / Math.sqrt(power / (rate * 0.42)))
  for (let i = 0; i < out.length; i++) out[i] *= level
  return out
}
// A stride consumes one of seven takes. Never play the same take on
// the next three contacts, even when the listener changes material.
// Advancing this private sequence cannot affect any game randomness.
export function shoeSequence() {
  const bag = [0, 1, 2, 3, 4, 5, 6]
  let seed = 110711529
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const i = 3 + (seed >>> 30)
    const k = bag[i]
    for (let j = i; j; --j) bag[j] = bag[j - 1]
    bag[0] = k
    return k
  }
}
export function shoeSound(ctx, destination) {
  const cache = new Map(), next = shoeSequence()
  let serial = 0
  function step(t, event, interior = false, catchFoot = false) {
    const material = (event.groundType === 'road' || event.groundType === 'tile') && event.wet > 0.12 ? 'wet' : event.groundType
    serial++
    const index = next()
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
    source.playbackRate.value = 0.861 + Math.min(8, event.speed) * 0.047 + 0.037 * Math.sin(serial * 17.21)
    if (event.landing) source.playbackRate.value *= catchFoot ? .817 : .939
    ear.pan.value = event.side * (interior ? 0.103 : 0.149) * (catchFoot ? -1 : 1)
    gain.gain.value = (interior ? 0.489 : .743) * (0.421 + event.impulse * 0.775) * (0.981 + 0.077 * Math.sin((serial * 41) % 197))
    // Open metal rings above and below the catwalk.
    if (material === 'steel') gain.gain.value *= 1.174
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
