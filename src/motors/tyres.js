// Each side has a separate set of resonances. A rolling tyre and
// one sliding over the ground deliver different signals to the shell.
import { Chamber } from './combustion.js'
const { min, sqrt, PI, sin, exp, abs } = Math
const tau = 2 * PI
const rate = (sec, sr) => 1 - exp(-1 / (sr * sec))

class ContactPatch {
  constructor(sr, side) {
    this.k = side
    this.phase = tau * (0.32 + 0.086 * side)
    this.scale = tau / sr
    this.seed = 0x691571bb + side * 211741330
    this.damp = rate(0.0043, sr)
    this.jitter = this.turn = this.fall = 0
    this.carcass = new Chamber(sr, 191 + 3.97 * side, 1.21)
    this.grooves = new Chamber(sr, 824 - 32 * side, 1.31)
    this.spray = new Chamber(sr, 2695 + 47 * side, 0.746)
    this.grit = new Chamber(sr, 483 + 19 * side, 1.46)
    this.chatter = new Chamber(sr, 1576 + 103 * side, 1.98)
    this.flutter = new Chamber(sr, 2710 - 119 * side, 3.2)
    this.protect = new Chamber(sr, 539 - 8 * side, 1.65)
    this.socket = new Chamber(sr, 89 + 4 * side, 1.34)
    this.area = sqrt(sr / 48000)
  }
  next() {
    let x = this.seed | 0
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    this.seed = x | 0
    return x * 4.656612873077393e-10
  }
  emit(w) {
    const rough = this.next()
    const rattleNoise = this.next()
    const air = rough * this.area
    const sign = this.k
    const stress = w.stress * (1 + w.pan * sign)
    // No oscillator at adhesion. During a skid, frequency wanders
    // with load and road chatter. Two different sections of rubber
    // take and release tension within each period.
    let burn = 0
    if (stress > 0.00001) {
      this.jitter += this.damp * (rough * 12 - this.jitter)
      const hz = 831 + 33 * sign + 104 * w.pan * sign + stress * 263 + this.jitter * 67 + w.rate * 56
      this.phase += this.scale * hz
      if (this.phase > tau) this.phase -= tau
      const wave = sin(this.phase) + 0.431 * sin(2 * this.phase + 0.598 * sign)
      const chatter = this.chatter.emit(air)
      const top = this.flutter.emit(air)
      const tone = wave * (0.156 + 0.041 * this.jitter + chatter * 0.18) * (0.31 + 0.69 * stress)
      burn = (chatter * 0.89 + top * 0.791 + tone) * stress * (0.255 - 0.083 * w.seat)
    }
    this.turn += w.rate * this.scale * 18.31
    if (this.turn >= tau) this.turn -= tau
    const steady = 1 + 0.049 * sin(this.turn) + 0.036 * sin(2 * this.turn + 0.472)
    const low = this.carcass.emit(air)
    const asphalt = steady * w.roll * (low * 0.165 + this.grooves.emit(air) * (0.119 - 0.063 * w.seat))
    const puddle = this.spray.emit(air) * (w.water * (0.113 - 0.03 * w.seat) + 0.017 * w.wipe)
    const loose = w.grain * (this.grit.emit(air) * 0.298 + 0.123 * low)
    this.fall += this.damp * (rattleNoise * 21 - this.fall)
    const coarse = loose * (0.841 + 0.52 * abs(this.fall))
    const sweep = this.protect.emit(air) * (0.059 * w.wipe + 0.064 * w.drag)
    const thrum = this.socket.emit(air) * (0.238 * w.roll + 0.367 * w.rattle)
    return asphalt + puddle + coarse + burn + sweep + thrum
  }
}

export class Tyres {
  constructor(sr) {
    this.left = new ContactPatch(sr, -1)
    this.right = new ContactPatch(sr, 1)
    this.k = rate(0.0265, sr)
    this.w = rate(0.013, sr)
    this.p = rate(0.067, sr)
    this.roll = this.stress = this.water = this.rattle = this.wipe = this.pan = 0
    this.drag = this.grain = this.seat = this.rate = 0
  }
  render(left, right, start, end, u) {
    const k = this.k,
      p = this.p
    const seat = u.cabin ? 1 : 0
    const on = u.enabled ? 1 : 0
    const rate = min(1.32, abs(u.speed) * 0.026) * on
    const roll = rate ** 0.806
    const pan = u.pan
    const drag = on * u.drag
    const grain = roll * u.grain
    const water = roll * u.wet
    const rattle = on * u.rattle
    const stress = on * u.stress
    const wipe = on * u.wipe
    for (let i = start; i < end; i++) {
      this.seat += p * (seat - this.seat)
      this.rate += p * (rate - this.rate)
      this.roll += p * (roll - this.roll)
      this.pan += p * (pan - this.pan)
      this.drag += k * (drag - this.drag)
      this.grain += k * (grain - this.grain)
      this.water += k * (water - this.water)
      this.rattle += this.w * (rattle - this.rattle)
      this.stress += k * (stress - this.stress)
      this.wipe += this.w * (wipe - this.wipe)
      const l = this.left.emit(this)
      const r = this.right.emit(this)
      left[i] += l * 0.824 + r * 0.301
      right[i] += r * 0.824 + l * 0.301
    }
  }
}
