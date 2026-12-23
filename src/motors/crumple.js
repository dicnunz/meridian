// A bank of finite, damped modes. An impact excites metal, glass and
// the frame on a single clock. New strikes can overlap the old tails.
// Each mode is a homogeneous second order recursion seeded with a
// velocity, so even the small transients start at zero displacement.
const { abs, sin, cos, sqrt, PI, exp, round, min, max } = Math
const tau = 2 * PI
const clamp = (x) => min(1, max(0, x))
const capacity = 142
class Mode {
  constructor() {
    this.density = 1
    this.start = this.end = this.L = this.R = this.b = this.c = this.u = this.v = this.burst = this.bite = 0
  }
}
export class Metal {
  constructor(sr) {
    this.sr = sr
    this.modes = Array.from({ length: capacity }, () => new Mode())
    this.t = 0
    this.len = 0
    this.count = 0
    this.seed = 0x4c811301
    this.size = 1
    this.strikes = 0
  }
  rand() {
    let x = this.seed | 0
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    this.seed = x | 0
    return (x >>> 0) * 2.3283064365386963e-10
  }
  // Time constant, amplitude, fractional noise support and pan are
  // independent, allowing the impact to turn into a broad friction band.
  add(delay, hz, life, a, pan = 0, noise = 0) {
    if (!a || life < 0.0004) return
    let node
    if (this.len >= capacity) {
      let k = 0
      for (let j = 1; j < capacity; j++) if (this.modes[j].end < this.modes[k].end) k = j
      node = this.modes[k]
    } else node = this.modes[this.len++]
    this.last = node
    node.density = 1
    const rate = this.sr
    const q = exp(-1 / (life * rate))
    const phase = (tau * min(hz, rate * 0.448)) / rate
    node.start = this.t + round(delay * rate)
    node.end = node.start + round(7.9 * life * rate)
    node.L = a * sqrt(1 - pan)
    node.R = a * sqrt(1 + pan)
    node.u = 0
    node.v = -sin(phase) / q
    node.b = 2 * q * cos(phase)
    node.c = -q * q
    node.burst = noise ? noise * sin(phase) * sqrt(2 / (rate * life)) : 0
    node.bite = exp(-1.95 / (life * rate))
    this.count++
  }
  // Broadband excitation. Damping determines the width of each
  // formant separately from the lifetime of a fragment or fold.
  band(delay, hz, q, life, gain, pan, density = 1) {
    if (!gain) return
    const sr = this.sr
    this.add(delay, hz, life, gain, pan)
    const mode = this.last
    const freq = (tau * min(hz, sr * 0.434)) / sr
    const loss = exp(-freq / (2 * q))
    const f = loss * loss
    mode.b = 2 * loss * cos(freq)
    mode.c = -f
    mode.v = 0
    const scale = ((1 - f) * ((1 + f) ** 2 - mode.b * mode.b)) / (1 + f)
    mode.burst = sqrt(3 * scale)
    mode.bite = exp(-1 / (sr * life))
    mode.density = min(1, (density * 48000) / sr)
    if (density < 1) mode.burst /= sqrt(mode.density)
    else mode.density = 1
  }
  // The latch double-catches before the pressure rebound and the last
  // shiver of the window. The cabin changes the balance of these events.
  door(cabin) {
    const side = cabin ? -0.42 : -0.78
    const g = (0.897 + this.rand() * 0.174) * (cabin ? 0.72 : 1)
    const h = (0.918 + this.rand() * 0.094) / this.size
    this.band(0.009, 3416, 0.846, 0.009, 0.034 * g, side)
    this.band(0.015, 531, 1.48, 0.016, 0.037 * g, side)
    this.band(0.029, 129, 1.28, 0.045, 0.054 * g, side * 0.72)
    this.band(0.033, 377, 0.716, 0.022, 0.067 * g, side)
    this.band(0.043, 1024, 1.368, 0.019, 0.036 * g, side)
    this.band(0.047, 3940, 0.76, 0.007, 0.026 * g, side, 0.083)
    this.band(0.071, 182, 0.911, 0.057, 0.019 * g, side)
    this.band(0.089, 1561, 1.72, 0.017, 0.01 * g, side, 0.018)
    this.add(0.012, 2488 * h, 0.004, 0.043 * g, side, 2.3)
    this.add(0.021, 1049 * h, 0.006, 0.034 * g, side, 1.9)
    this.add(0.035, 122 * h, 0.027, 0.088 * g, side, 1.14)
    this.add(0.038, 194 * h, 0.019, -0.067 * g, side, 2)
    this.add(0.041, 59 * h, 0.048, 0.083 * g, -0.157, 0.55)
    this.add(0.043, 307 * h, 0.017, 0.047 * g, side, 2.21)
    this.add(0.048, 3179 * h, 0.006, 0.032 * g, side, 3.36)
    this.add(0.063, 1564 * h, 0.008, -0.023 * g, side, 2)
    this.add(0.072, 718 * h, 0.012, -0.015 * g, side, 1.52)
    this.add(0.108, 141 * h, 0.028, 0.013 * g, side, 1.7)
  }
  gear(load) {
    const g = 0.014 + 0.024 * clamp(load)
    const h = (0.89 + this.rand() * 0.21) / this.size
    this.add(0, 281 * h, 0.015, g * 0.57, 0.19, 1.832)
    this.add(0.013, 88 * h, 0.028, g, 0.06, 0.764)
    this.add(0.017, 1057 * h, 0.009, g * 0.32, 0.13, 3.173)
    this.add(0.067, 165 * h, 0.013, -g * 0.61, 0.14, 1.392)
  }
  flip(going) {
    const pan = going ? -0.451 : 0.451
    this.add(0, going ? 192 : 147, 0.018, 0.011, pan, 1.26)
    this.add(0.003, 553, 0.006, 0.006, pan, 2.13)
  }
  shock(energy, side) {
    const g = clamp(energy)
    this.add(0.001, 78 / this.size, 0.032, 0.092 * g, side, 1.13)
    this.add(0.003, 247 / this.size, 0.018, 0.063 * g, side, 2.38)
    this.add(0.019, 1578 / this.size, 0.005, 0.026 * g, side, 2.81)
  }
  // A thin polymer blade on a spring foot. The click from the lens
  // precedes the lower slap of the shaft against the valance. The time
  // between them follows the distance the bumper has to travel.
  reflector({ speed, pan }, cabin) {
    const u = clamp((speed - 0.72) / 22)
    const g = (0.219 + 0.781 * Math.sqrt(u)) * (0.907 + this.rand() * 0.182)
    const sharp = g * (cabin ? 0.34 : 1)
    const h = 0.908 + this.rand() * 0.173
    const dt = min(0.126, 0.371 / max(1, speed))
    this.band(0.0004, 3277 * h, 1.74, 0.0042, 0.028 * sharp, pan)
    this.add(0.0009, 795 * h, 0.009, 0.032 * sharp, pan, 1.44)
    this.add(0.0022, 407 * h, 0.016, 0.036 * g, pan, 1.71)
    this.band(dt, 586 * h, 1.1, 0.021, 0.022 * g, pan)
    this.add(dt + 0.0007, 149 / this.size, 0.022, 0.051 * g, pan * 0.752, 1.29)
    this.band(dt + 0.008, 2171 * h, 0.629, 0.021, 0.011 * sharp, pan, 0.4)
  }
  impact(contact, cabin) {
    this.strikes++
    const speed = abs(contact.energy)
    const change = clamp((speed - 0.67) / 18)
    const glance = clamp(abs(contact.slide) / 16)
    const tear = clamp((speed - 3.1) / 11.45)
    const pan = contact.pan
    const heavy = clamp((speed - 8.4) / 16)
    const size = this.size
    const g = (0.072 + 0.879 * sqrt(change)) * (cabin ? 0.934 : 1)
    // Large sections deform first. The dash and surrounding sheet metal
    // lag the primary shove by a few to several tens of milliseconds.
    this.add(0, 68 / size, 0.067, 0.163 * g, pan * 0.466, 1.348)
    this.add(0.002, 116 / size, 0.033, -0.152 * g, pan * 0.698, 1.883)
    this.add(0.004, 189 / size, 0.026, 0.093 * g, pan, 1.513)
    this.add(0.036, 338 / size, 0.025, 0.063 * g, pan, 1.571)
    this.add(0.051, 145 / size, 0.031, 0.094 * g, pan * 0.554, 1.826)
    this.add(0.104, 83 / size, 0.056, 0.107 * g * tear, pan * 0.26, 1.55)
    const second = 0.047 + 0.036 * this.rand() + tear * 0.061
    const spring = 0.114 + 0.044 * this.rand() + glance * 0.117
    this.band(second, 692, 1.97, 0.021, 0.075 * g, pan, 0.085)
    this.band(second + 0.014, 158, 2.074, 0.037, 0.078 * g, pan * 0.79)
    this.band(second + 0.024, 3051, 1.961, 0.016, 0.083 * g, pan, 0.073)
    this.band(spring, 287, 2.14, 0.036, 0.062 * g * tear, pan, 0.034)
    this.band(spring + 0.014, 1649, 3.248, 0.019, 0.075 * g * tear, pan, 0.048)
    this.band(spring + 0.032, 119, 1.136, 0.048, 0.056 * g * tear, pan * 0.681)
    // Noise from successive folds, each shorter and sharper than
    // the previous one. A raking blow has a longer, rougher tail.
    const grit = g * (0.128 + 0.872 * glance)
    this.band(0.0003, 133 / size, 1.21, 0.054, 0.123 * g, pan * 0.45)
    this.band(0.0007, 331, 1.26, 0.034, 0.113 * g, pan)
    this.band(0.002, 2357, 1.32, 0.017, 0.073 * g, pan)
    this.band(0.003, 4374, 0.57, 0.011, 0.073 * g, pan, 0.251)
    this.band(0.004, 917, 0.97, 0.035, 0.09 * g, pan)
    this.band(0.019, 213, 0.74, 0.113, 0.089 * g, pan * 0.413)
    this.band(0.024, 1083, 1.94, 0.083, 0.077 * g, pan, 0.047)
    this.band(0.039, 3409, 0.81, 0.052, 0.043 * g, pan, 0.126)
    this.band(0.027, 282, 1.5, 0.177, 0.053 * grit, pan, 0.018)
    this.band(0.033, 1771, 0.95, 0.158, 0.043 * grit, pan, 0.053)
    this.band(0.052, 742, 1.48, 0.194, 0.028 * grit, pan, 0.013)
    this.band(0.043, 131, 1.18, 0.164, 0.031 * g * tear, pan * 0.413)
    const folds = round(4 + 14 * tear + glance * 11)
    for (let j = 0; j < folds; j++) {
      const t = this.rand()
      const d = 0.004 + (0.116 + tear * 0.153 + glance * 0.219) * t * t
      const h = 411 + this.rand() ** 2 * 3691
      const amp = (g * (0.47 + 0.53 * this.rand()) * 0.084) / (0.92 + 4 * d)
      this.band(
        d,
        h,
        0.79 + this.rand() * 1.91,
        0.003 + 0.01 * this.rand(),
        amp,
        pan,
        0.048 + this.rand() * 0.31,
      )
      this.band(d + 0.002, h * 0.494, 1.71, 0.011 + this.rand() * 0.019, amp * 0.594, pan, 0.167)
      this.add(d + 0.001, h, 0.001 + 0.003 * this.rand(), amp * 0.183, pan, 1.53)
    }
    if (heavy) {
      this.band(0.026, 4424, 0.739, 0.132, 0.047 * g * heavy, pan, 0.118)
      this.band(0.039, 2324, 1.691, 0.257, 0.032 * g * heavy, pan, 0.024)
      this.band(0.103, 6917, 1.462, 0.218, 0.026 * g * heavy, pan * 0.823, 0.0174)
      this.band(0.14, 3671, 1.872, 0.227, 0.024 * g * heavy, -pan * 0.51, 0.0076)
      this.band(0.22, 2571, 2.41, 0.25, 0.017 * g * heavy, pan * 0.54, 0.0043)
      for (let j = 0; j < round(24 * heavy); j++) {
        const t = this.rand()
        const side = pan * (1 - 0.73 * t) + (0.5 - this.rand()) * 0.34
        const d = 0.043 + 0.683 * t * t
        const a = 0.029 * sqrt(heavy) * (0.43 + this.rand() * 0.57) * (1 - 0.71 * t)
        this.band(
          d,
          2371 + this.rand() * 5217,
          11 + this.rand() * 29,
          0.004 + 0.017 * this.rand(),
          a,
          side,
          0.027,
        )
      }
    }
  }
  // Each node is integrated for its live sample range only.
  render(left, right, start, end) {
    const now = this.t
    const then = now + end - start
    for (let n = 0; n < this.len; n++) {
      const v = this.modes[n]
      const stop = min(end, v.end - now + start)
      const from = max(start, v.start - now + start)
      let p = v.u,
        r = v.v
      let noise = v.burst
      for (let j = from; j < stop; j++) {
        const w =
          p * v.b +
          r * v.c +
          (v.density === 1 || this.rand() < v.density ? (this.rand() * 2 - 1) * noise : 0)
        noise *= v.bite
        left[j] += v.L * w
        right[j] += v.R * w
        r = p
        p = w
      }
      v.u = p
      v.v = r
      v.burst = noise
      if (v.end <= then) {
        this.modes[n] = this.modes[--this.len]
        this.modes[this.len] = v
        n--
      }
    }
    this.t = then
  }
}
