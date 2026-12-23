// The transient layer of the weather mix. The distant wash is separate.
// Each stream is a non-homogeneous Poisson process integrated in sample
// time. Altering the event rate preserves the fractional exposure to
// the next impact. No frame-rate dependent rolls or grain loops.
const { PI, sin, cos, exp, sqrt, abs, min, max, ceil, log, floor } = Math
const TAU = PI * 2
// pressure modes [Hz, decay in ms], noisy attack [band edges, duration],
// balance of modal : noise pressure, peak pressure and average arrivals.
// Rain on sheet metal is heard through an air gap and the headliner.
// The glass is much less lossy. Ponded water has an ascending bubble
// transient. Its pitch follows the radius of the collapsing air pocket.
const rush = [511, 7.8, 1536, 2.78, 432, 7691, 3.91, 0.449, 0.0441, 179]
const rainPipe = [743, 6.1, 1967, 2.26, 530, 6211, 2.92, 0.526, 0.0464, 81]
const materials = [
  // hard ground
  [1410, 1.16, 3811, 0.96, 1008, 9166, 1.693, 0.211, 0.0472, 188],
  // foliage
  [847, 2.96, 2041, 1.47, 751, 6181, 3.083, 0.328, 0.0481, 94],
  // car roof
  [282, 9.16, 693, 6.92, 218, 2317, 3.832, 0.864, 0.0366, 112],
  // windscreen
  [807, 4.942, 1836, 3.94, 391, 5114, 2.29, 0.671, 0.0413, 84],
  // gutter, puddle and leaf tips
  [1181, 5.16, 3083, 1.772, 756, 7339, 3.22, 0.576, 0.0331, 7.13],
  // pitched roof
  [179, 14.48, 431, 8.72, 98, 1893, 6.43, 0.671, 0.0218, 146],
  // window
  [649, 8.1, 1327, 6.2, 408, 4213, 3.13, 0.687, 0.0372, 56],
  // Five independent iron sumps. A change in flow at one drain
  // must not restart the others or move the source between pipes.
  rush, rush, rainPipe, rainPipe, rainPipe,
]
const N = materials.length
// Maintain one random stream per surface, independent of the acoustic
// detail, direction and number of other surfaces being rendered.
class Surface {
  constructor(i) {
    this.kind = i
    this.form = materials[i]
    this.key = ((i + 1) * 0x612c931) | 0
    this.rate = this.gain = this.pan = this.width = this.back = 0
    this.exposure = -log(this.random())
    this.count = 0
  }
  random() {
    let q = this.key
    q ^= q << 13
    q ^= q >>> 17
    q ^= q << 5
    this.key = q
    return ((q >>> 0) + 0.5) / 4294967296
  }
}
export class Patter {
  constructor(sr) {
    const len = 1 << ceil(Math.log2(sr * 0.241))
    this.l = new Float32Array(len)
    this.r = new Float32Array(len)
    this.mask = len - 1
    this.biasL = this.biasR = 0
    this.block = 1 - exp((-TAU * 28) / sr)
    this.sr = sr
    this.dt = TAU / sr
    this.stream = Array.from({ length: N }, (_, i) => new Surface(i))
    this.want = null
    this.running = false
    this.quiet = 0
    this.stamp = 0
    this.head = 0
    this.step = max(4, Math.round(sr / 570))
  }
  update(state) {
    this.want = state?.live ? state : null
    if (this.want) {
      this.running = true
      this.quiet = 0
    }
  }
  // Generate the whole short response at the point of impact into a
  // circular stereo accumulator. Two damped modes and the initial spray
  // share a strike. Their decay and band limits vary with droplet size.
  hit(s, at) {
    const sr = this.sr,
      dt = this.dt,
      m = s.form
    const plink = s.kind === 4 || s.kind >= 7
    const size = 0.718 + 0.547 * s.random()
    const pressure = s.random()
    const force = s.gain * m[8] * (0.464 + 1.061 * pressure ** 2.94) * size
    const pitch = (0.757 + 0.548 * s.random()) / size ** (plink ? 1.34 : 0.77)
    const q1 = min(0.811 * PI, dt * m[0] * pitch)
    const q2 = min(0.902 * PI, dt * m[2] * pitch * (0.83 + 0.365 * s.random()))
    const a = size * (0.781 + 0.373 * s.random()) * 0.001 * sr
    const b = exp(-1 / (m[1] * a)),
      d = exp(-1 / (m[3] * a))
    let j = 2 * b * cos(q1)
    const k = 2 * d * cos(q2)
    const c = -b * b,
      f = -d * d
    const pan = max(-0.973, min(0.973, s.pan + (s.random() * 2 - 1) * s.width))
    const lag = sr * 0.000611 * pan
    const iL = at + Math.round(max(0, lag)),
      iR = at + Math.round(max(0, -lag))
    const gl = sqrt(1 - pan) * force,
      gr = sqrt(1 + pan) * force
    let u = sin(q1) * m[7] * 0.713,
      v = 0,
      g = sin(q2) * m[7] * (0.234 + 0.513 * s.random()),
      h = 0
    const sharp = min(1.624, max(0.478, pitch)) * (1 - 0.376 * s.back)
    const hi = 1 - exp(-m[5] * dt * sharp),
      lo = 1 - exp(-m[4] * dt * sharp)
    let e = 2.86 - 0.919 * m[7],
      fast = 0,
      slow = 0
    const soften = exp(-1 / (m[6] * a))
    const n = ceil(max(m[1], m[6]) * 6.47 * a)
    const rise = plink ? (2 * b * (cos(q1 * 1.151) - cos(q1))) / n : 0
    const L = this.l,
      R = this.r,
      mask = this.mask
    let bits = s.key
    for (let t = 0; t < n; t++) {
      bits ^= bits << 13
      bits ^= bits >>> 17
      bits ^= bits << 5
      const noise = bits * 4.656612873077393e-10
      fast += hi * (noise - fast)
      slow += lo * (noise - slow)
      const x = u + g + (fast - slow) * e
      L[(iL + t) & mask] += x * gl
      R[(iR + t) & mask] += x * gr
      const t1 = j * u + c * v,
        t2 = k * g + f * h
      v = u
      u = t1
      h = g
      g = t2
      j += rise
      e *= soften
    }
    s.key = bits
    s.count++
  }
  emit() {
    const m = this.want
    // Smooth over the short interval between successive control messages,
    // independent of the host block size. Let previous strikes ring out.
    const duration = this.step / this.sr
    const up = 1 - exp(-duration * 10.471)
    let quiet = true
    for (let i = 0; i < N; i++) {
      const s = this.stream[i]
      const target = m ? m.sites[i * 4] : 0
      if (target === 0 && s.rate < 0.0002) continue
      quiet = false
      if (target > 0) {
        const jump = s.rate < 0.0002 ? 1 : up
        s.gain += jump * (m.sites[i * 4 + 1] - s.gain)
        s.pan += jump * (m.sites[i * 4 + 2] - s.pan)
        s.width += jump * (m.sites[i * 4 + 3] - s.width)
        s.back += jump * (m.closed - s.back)
      }
      s.rate += up * (target - s.rate)
      const amount = s.rate * s.form[9] * duration
      while (s.exposure < amount) {
        const onset = floor(this.step * (s.exposure / amount))
        this.hit(s, this.head + onset)
        s.exposure -= log(s.random())
      }
      s.exposure -= amount
    }
    this.quiet = quiet ? this.quiet + this.step : 0
    if (this.quiet > this.sr * 0.231 && !m) this.running = false
  }
  process(l, r) {
    if (!this.running) return
    const L = this.l,
      R = this.r,
      mask = this.mask
    let start = 0
    while (start < l.length) {
      if (!this.stamp) {
        this.emit()
        this.stamp = this.step
      }
      const stop = min(l.length, start + this.stamp)
      this.stamp -= stop - start
      for (let i = start; i < stop; i++) {
        const j = this.head
        const a = L[j] - this.biasL,
          b = R[j] - this.biasR
        this.biasL += a * this.block
        this.biasR += b * this.block
        l[i] = abs(a) < 1e-11 ? 0 : a
        r[i] = abs(b) < 1e-11 ? 0 : b
        L[j] = R[j] = 0
        this.head = (j + 1) & mask
      }
      start = stop
    }
  }
}
