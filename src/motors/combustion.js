// Real-time four-stroke exhaust, induction and driveline. Timing comes
// from the game transmission. Distances are metres along each runner.
// Collector lengths, pairs, reflection losses and resonance tune the
// sound of a car independently of gear or the camera position.
const { abs, min, max, sin, cos, exp, sqrt, round, PI } = Math
const tau = PI * 2
const designs = [
  // firing groups in crank order, individual primary lengths, exhaust
  // length, throat, size, unevenness, spool, intake note, flywheel inertia
  ['0101', [0.792, 0.972, 0.72, 0.89], 2.379, 0.29, 0.84, 0.048, 0.206, 433, 0.93],
  ['000111', [1.14, 1.237, 0.937, 1.22, 1.013, 1.05], 2.873, 0.189, 1.21, 0.096, 0.81, 298, 1.26],
  ['00101', [0.831, 0.697, 0.917, 0.769, 0.81], 2.479, 0.28, 0.91, 0.068, 0.562, 384, 0.97],
  ['001', [0.657, 0.793, 0.598], 1.936, 0.374, 0.762, 0.112, 0.651, 577, 0.75],
  ['010101', [0.91, 0.964, 0.847, 0.811, 0.822, 0.891], 2.544, 0.271, 0.96, 0.045, 0.194, 371, 1.13],
  [
    '01001101',
    [0.903, 0.844, 1.047, 0.932, 0.812, 0.972, 0.826, 0.758],
    2.241,
    0.64,
    1.17,
    0.092,
    0.033,
    419,
    0.802,
  ],
  [
    '010101010101',
    [0.896, 0.961, 0.911, 0.895, 0.914, 0.945, 0.934, 0.963, 0.938, 0.924, 0.887, 0.948],
    2.853,
    0.181,
    0.972,
    0.026,
    0.428,
    352,
    1.21,
  ],
  ['011001', [0.868, 0.627, 1.18, 0.61, 1.09, 0.743], 2.106, 0.542, 1.057, 0.089, 0.935, 568, 0.83],
  // The runabout has six short primaries and a water-jacketed elbow.
  ['010101', [0.373, 0.421, 0.419, 0.513, 0.391, 0.528], 1.341, 0.392, 0.931, 0.097, 0.063, 359, 1.37],
]
export const engineSizes = designs.map(([banks]) => banks.length)
const limit = (x) => x / (1 + abs(x))
const rate = (hz, sr) => 1 - exp((-hz * tau) / sr)
const approach = (sec, sr) => 1 - exp(-1 / (sr * sec))

// Band-limited cavity response to a pressure differential. Equal peak
// gain across sample rates and no trigonometry per sample.
export class Chamber {
  constructor(sr, hz, q) {
    const a = (tau * hz) / sr,
      s = sin(a) / (2 * q)
    this.a = s / (1 + s)
    this.b = (2 * cos(a)) / (1 + s)
    this.c = (s - 1) / (1 + s)
    this.m = this.n = this.x = this.y = 0
  }
  emit(v) {
    const out = this.a * (v - this.y) + this.b * this.m + this.c * this.n
    this.y = this.x
    this.x = v
    this.n = this.m
    this.m = out
    return out
  }
}
class Collector {
  constructor(sr, length, size, voice) {
    // Round trip at hot-gas propagation speed. The shorter resonator
    // sees another expansion before the tail pipe releases the wave.
    const trip = round((2 * length * sr) / 456)
    this.pipe = new Float32Array(trip)
    this.branch = round(trip * 0.328)
    this.i = 0
    this.low = this.last = this.rise = this.fall = 0
    this.attack = rate(2431 / size, sr)
    this.release = rate(214 / size, sr)
    this.shade = rate(1243 + 1671 * voice, sr)
    this.smooth = rate(1414, sr)
    this.returnLoss = 0.317 + 0.421 * voice
    this.first = new Chamber(sr, 119 / size, 1.739)
    this.second = new Chamber(sr, 302 / size, 2.4)
    this.tip = new Chamber(sr, 716 / size, 2.784)
  }
  emit(impulse, air, turbulence) {
    const pipe = this.pipe
    const pos = this.i
    const exit = pipe[pos]
    const i = pos + this.branch
    const split = pipe[i < pipe.length ? i : i - pipe.length]
    this.rise += (impulse - this.rise) * this.attack
    this.fall += (impulse - this.fall) * this.release
    const edge = this.rise - this.fall
    this.low += this.shade * (exit - this.low)
    // A reflection from the open end inverts. A small cross-over
    // contribution gives the metal box behind it a second colour.
    const gas = 2.07 * edge + this.fall * 2.616
    pipe[pos] = gas * (1 + air * turbulence) + 0.157 * split - this.low * this.returnLoss
    this.i = pos + 1 === pipe.length ? 0 : pos + 1
    const voice = gas + split * 0.372 + exit * 0.727
    this.last += this.smooth * (voice - this.last)
    return (
      0.417 * voice +
      0.82 * this.last +
      this.first.emit(voice) * 1.961 +
      this.second.emit(voice) * 0.838 +
      this.tip.emit(voice) * 0.375
    )
  }
}
class OnePole {
  constructor() {
    this.x = 0
  }
  emit(v, r) {
    this.x += r * (v - this.x)
    return this.x
  }
}
function smoothers(sr) {
  return {
    motion: approach(0.085, sr),
    pedal: approach(0.022, sr),
    rpm: approach(0.0167, sr),
    volume: approach(0.031, sr),
    turbo: approach(0.293, sr),
    clutch: approach(0.013, sr),
    wow: approach(0.073, sr),
    valve: approach(0.00023, sr),
    damping: rate(34, sr),
    open: rate(3318, sr),
    cabin: rate(1064, sr),
    dc: rate(14, sr),
    shed: approach(0.163, sr),
    blow: approach(0.047, sr),
  }
}
export class PowerUnit {
  constructor(sr, id) {
    this.sampleRate = sr
    this.area = sr / 48000
    this.air = sqrt(sr / 48000)
    const [order, tube, len, voice, size, movement, boost, inlet, mass] = designs[id]
    this.id = id
    this.order = Uint8Array.from(order, (c) => +c)
    this.paths = tube.map((x) => max(1, round((sr * x) / 506)))
    this.pipeA = new Collector(sr, len, size, voice)
    this.pipeB = new Collector(sr, len * (1 + movement * 0.92), size * 0.987, voice)
    this.voice = voice
    this.pulses = [new Float32Array(2048), new Float32Array(2048)]
    this.mask = 2047
    this.mass = mass
    this.size = size
    this.movement = movement
    this.boost = boost
    this.seed = 73534901 + Math.imul(id, 0x3acc33)
    this.tick = 0
    this.fire = 0
    this.count = 0
    this.phase = 0
    this.turbine = this.airflow = this.swing = this.shed = this.gear = 0
    this.gas = this.cut = this.speed = this.reverse = this.cabin = this.level = 0
    this.rpm = 0
    this.drift = this.flutter = 0
    this.inlet = new Chamber(sr, inlet, 2.52)
    this.suction = new Chamber(sr, 1565 / size, 1.65)
    this.piston = new Chamber(sr, 1091 / size, 2.185)
    this.backbox = new Chamber(sr, 71.3 / size, 2.135)
    this.cowl = new Chamber(sr, 173 / size, 1.81)
    this.vent = new Chamber(sr, 1950, 1.142)
    this.a = new OnePole()
    this.b = new OnePole()
    this.dcA = new OnePole()
    this.dcB = new OnePole()
    this.filterA = new OnePole()
    this.filterB = new OnePole()
    this.mount = new Chamber(sr, 95 / size, 1.57)
    this.snarl = new Chamber(sr, 572 / size, 1.094)
    this.box = new Chamber(sr, 186 / size, 1.47)
    this.feed = new Chamber(sr, 91 / size, 1.362)
    this.regulation = new OnePole()
    this.firewall = new Chamber(sr, 287 * size, 0.69)
    this.tune = smoothers(sr)
  }
  noise() {
    let x = this.seed | 0
    x ^= x << 13
    x ^= x >>> 17
    x ^= x << 5
    this.seed = x | 0
    return x * 4.656612873077393e-10
  }
  // The same method runs in the audio worklet and the offline analyser.
  // Inputs are held per render quantum and interpolated sample by sample.
  render(left, right, start, end, u) {
    const sr = this.sampleRate,
      k = this.tune
    const steps = this.order.length
    const pressure = this.pulses
    const rpmTarget = max(321, u.rpm)
    if (!this.rpm) this.rpm = rpmTarget
    const incoming = u.gas
    const cut = u.cut
    const targetLevel = u.enabled ? 1 : 0
    const reverse = u.reverse ? 1 : 0
    const cabin = u.cabin ? 1 : 0
    const speed = abs(u.speed)
    const size = this.size
    const voice = this.voice
    const rotation = (2 * tau) / steps
    const integratedRPM = steps / (sr * 120)
    const xfade = k.motion
    const loss = 0.181 + 0.292 * voice
    for (let i = start; i < end; i++) {
      const rough = this.noise()
      const white = rough * this.air
      this.gas += k.pedal * (incoming - this.gas)
      this.speed += xfade * (speed - this.speed)
      this.cabin += xfade * (cabin - this.cabin)
      this.reverse += xfade * (reverse - this.reverse)
      this.cut += k.clutch * (cut - this.cut)
      this.level += k.volume * (targetLevel - this.level)
      this.rpm += (k.rpm * (rpmTarget - this.rpm)) / this.mass
      const tps = this.gas * (1 - 0.824 * this.cut)
      const open = this.rpm / 7190
      const targetBoost = tps * (0.18 + 0.87 * open)
      const leak = max(0, this.airflow - targetBoost)
      this.airflow += (targetBoost > this.airflow ? k.turbo : k.shed) * (targetBoost - this.airflow)
      this.shed += k.blow * (leak - this.shed)
      this.drift += k.wow * (this.flutter - this.drift)
      // Torsional variation is strongest with no throttle near idle.
      // Low gas speed and an uneven firing order matter there most.
      const unstable = this.movement * (0.213 + 0.938 / (1 + 0.000003 * (this.rpm - 837) ** 2))
      this.phase += this.rpm * integratedRPM * (1 + unstable * (this.drift + 0.076 * this.swing))
      const idx = this.tick & this.mask
      let spark = 0
      if (this.phase >= 1) {
        this.phase -= 1
        const pos = this.fire
        const next = pos + 1
        this.fire = next === steps ? 0 : next
        this.count += 1
        this.flutter = rough
        const lane = this.order[pos]
        const press = (1 + 0.19 * (lane * 2 - 1)) * (1 + this.movement * 0.53 * ((pos % 3) - 1))
        const at = (idx + this.paths[pos] + round(rough * this.movement * 20 * this.area)) & this.mask
        const power =
          this.area * press * (0.79 + 0.69 * tps + 0.165 * open) * (1 + rough * (0.17 + unstable))
        // Delay the pressure wave to its collector. Three samples of
        // excitation avoid a hard, synthetic click at high pitch.
        pressure[lane][at] += power
        pressure[lane][(at + 1) & this.mask] += 0.71 * power
        pressure[lane][(at + 2) & this.mask] += 0.34 * power
        this.swing = 1.31
        spark = power
      }
      this.swing += k.valve * (-0.7 - this.swing)
      const grain = rough * loss
      const a = this.pipeA.emit(pressure[0][idx], grain, 0.416 + tps)
      const b = this.pipeB.emit(pressure[1][idx], -grain, 0.489 + tps)
      pressure[0][idx] = pressure[1][idx] = 0
      this.tick++
      const surge = this.regulation.emit(this.flutter, k.pedal)
      const mixed = (a + b) * (1 + surge * 0.281)
      const load = 0.31 + 0.638 * tps + 0.301 * open
      const body = this.backbox.emit(mixed) * (1.007 + 1.016 * this.cabin)
      const bite = this.inlet.emit(mixed) * (0.716 + 0.518 * tps)
      const idle = this.cowl.emit(mixed) * (0.435 + 0.951 * this.cabin)
      const rattle = this.piston.emit(spark) * (0.704 + 0.59 * open)
      const wind = this.suction.emit(white) * (0.054 + 0.426 * tps * open + 0.074 * open)
      const hiss = this.vent.emit(white) * this.shed * this.boost * 0.603
      this.turbine += (tau * (511 + 3229 * this.airflow)) / sr
      if (this.turbine >= tau) this.turbine -= tau
      const whistle = sin(this.turbine) * (0.066 + 0.016 * rough) * this.airflow * this.boost
      this.gear += (tau * (82 + this.speed * 34.31)) / sr
      if (this.gear >= tau) this.gear -= tau
      const whine = sin(this.gear) * min(1, this.speed * 0.38) * this.reverse * 0.152
      const intake = (bite + wind + hiss + whistle) * (0.527 + 0.868 * voice + 0.294 * tps)
      const shock = (0.019 + 0.088 * max(0, this.swing)) * white
      // First and second crank orders coupled through compliant engine
      // mounts. An offset bank also carries a strong half-order at load.
      const angle = rotation * (this.fire + this.phase)
      const primary = sin(angle) + sin(2 * angle + 0.737) * (0.38 + 0.28 * this.mass)
      const crank = primary + 0.404 * sin(0.5 * angle) + 0.237 * sin(3 * angle + 1.26)
      const mount = this.mount.emit(crank)
      const strain = (0.038 + 0.235 * open) * (0.37 + 0.681 * tps) * (0.796 + 0.4 * voice)
      const frame = (crank * 0.514 + mount * 0.857) * strain
      const intakeRush = this.firewall.emit(white) * (0.092 + 0.437 * open * tps)
      // Irregular induction and the lower frequency pressure field at
      // the airbox are coupled back to the shaft, particularly on load.
      const turbulence = (0.28 + 0.72 * tps) * (0.32 + 0.48 * open + 0.31 * voice)
      const bark = this.snarl.emit(white) * (0.619 + 0.543 * this.flutter)
      const grainField = this.box.emit(white) * (0.913 + 0.394 * primary) + this.feed.emit(white) * 1.793
      const rumble = (bark + grainField) * turbulence
      const common = body + idle + intake + rattle + whine + shock + frame + intakeRush + rumble
      // Left/right pressure waves pass through a shared underfloor
      // cavity, then into either the cabin or the exterior follow view.
      const width = 0.321 - 0.192 * this.cabin
      const tone = k.open + (k.cabin - k.open) * this.cabin
      const rich = tone * (0.547 + 0.307 * tps + 0.24 * open)
      const dry = (0.66 + voice * 0.493) * (1 - 0.177 * this.cabin)
      const amplitude =
        ((0.37 + 0.31 * size) * load * (0.25 + 1 / sqrt(1 + this.rpm / 1230))) /
        (this.order.length * 0.045 + 0.758)
      const sum = mixed * dry + common
      const wide = (a - b) * width
      const L = this.filterA.emit(sum + wide, rich)
      const R = this.filterB.emit(sum - wide, rich)
      const scale = amplitude * (1.279 + 2.86 / (1 + (this.rpm / 1780) ** 2))
      const leftOut = limit((L - this.dcA.emit(L, k.damping)) * scale)
      const rightOut = limit((R - this.dcB.emit(R, k.damping)) * scale)
      left[i] = (leftOut - this.a.emit(leftOut, k.dc)) * 0.337 * this.level
      right[i] = (rightOut - this.b.emit(rightOut, k.dc)) * 0.337 * this.level
    }
  }
}
