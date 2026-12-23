// Six-cylinder auxiliary, 1.84 reduction, three-blade propeller.
// Clockwise rotation is positive below. A loaded screw accelerates
// through a slip regime before the water sees most of the blade pitch.
import { Chamber } from '../../motors/combustion.js'
const { cos, sin, max, min, abs, exp, sqrt, PI } = Math
const tau = 2 * PI
const clip = (v) => max(0, min(1, v))
export const marineID = 8
export const reduction = 1.84,
  pitch = 0.544
export function marineSensors(p, t) {
  const b = p?.boat
  if (!b)
    return {
      enabled: false,
      id: marineID,
      marine: true,
      speed: 0,
      rpm: 719,
      gas: 0,
      pan: 0,
      cut: 0,
      wash: 0,
      load: 0,
      idler: 0,
      thruster: 0,
      spray: 0,
    }
  const throttle = clip(abs(b.throttle || 0))
  const direction = b.throttle < 0 ? -1 : 1
  const s = abs(p.v || 0)
  const angle = (p.yaw || 0) - (p.heading || 0)
  const trim = clip(0.73 * abs(b.steer || 0) + 0.38 * abs(p.roll || 0) + 2.1 * abs(b.pitch || 0))
  const slip = 0.122 + 0.322 / (1 + (s / 6.21) ** 2) + 0.048 * trim
  const drive = (s * 60 * reduction) / (pitch * (1 - slip))
  const stall = 719 + 1871 * throttle
  const back = direction < 0
  const target = sqrt(stall * stall + drive * drive * (0.731 + 0.162 * throttle))
  const wake = clip((s - 0.66) / 21.64)
  const surge = trim * (0.72 * cos(t * 2.173) + 0.44 * sin(t * 6.283))
  const rated = target * (1 + 0.019 * surge) + 11 * sin(5.914 * t) + 7 * cos(9.173 * t)
  const ceiling = back ? 3193 : 6080
  // The last degrees of the governor close progressively so even an
  // unloaded engine responds to changes in trim near maximum revs.
  const rpm = max(693, rated < ceiling - 641 ? rated : ceiling - 641 * exp((ceiling - 641 - rated) / 641))
  const advance = clip((s * 60 * reduction) / pitch / max(693, rpm))
  const bubble = clip(throttle * (1 - advance) + 0.229 * trim * wake)
  return {
    id: marineID,
    enabled: true,
    marine: true,
    speed: s,
    rpm,
    gas: throttle * (0.781 + 0.203 * (1 - advance)),
    cut: 0,
    wash: wake,
    load: bubble,
    stern: back,
    view: !!b.view,
    pan: 0.69 * sin(angle),
    wipe: b.wiperLoad || 0,
    spray: b.spray || 0,
    thruster: b.thruster || 0,
    idler: clip(throttle * 2.83 + s * 0.712),
  }
}

// The exit is under water. A narrow resonance in the casing and a
// broader one in the transom are heard through the deck. Aerated
// water also carries a blade-passage pulse into the free surface.
export class Screw {
  constructor(sr) {
    this.sr = sr
    this.air = sqrt(sr / 48000)
    this.speed = 1 - exp(-1 / (sr * 0.086))
    this.drag = 1 - exp(-1 / (sr * 0.043))
    this.muffle = 1 - exp((-tau * 636) / sr)
    this.sprayL = new Chamber(sr, 721, 1.17)
    this.sprayR = new Chamber(sr, 1371, 0.873)
    this.airbox = new Chamber(sr, 351, 0.832)
    this.plate = new Chamber(sr, 98, 1.751)
    this.rack = this.mill = 0
    this.froth = 0
    this.blade = this.jet = this.pump = this.press = this.level = this.rpm = this.pan = 0
    this.filterL = this.filterR = this.wet = this.distant = 0
    this.seed = 726131
  }
  render(left, right, n, u, engineRPM) {
    let { blade, rpm, froth, jet, pump, seed, wet, press, pan, level, filterL, filterR, distant } = this
    const { sr, muffle, speed, drag, air } = this
    const motion = tau / (60 * sr * reduction)
    const handed = u.stern ? -1 : 1
    const target = engineRPM * handed * u.idler
    const impeller = (tau * 277) / sr
    const volume = u.enabled ? 1 : 0
    const chase = u.view ? 1 : 0
    const wipe = (u.wipe || 0) * volume
    let rack = this.rack,
      mill = this.mill
    for (let i = 0; i < n; i++) {
      level += (volume - level) * drag
      press += (u.load - press) * speed
      froth += (u.spray - froth) * drag
      wet += (u.wash - wet) * drag
      rpm += (target - rpm) * speed
      jet += (u.thruster - jet) * speed
      pump += impeller * (0.438 + 0.643 * abs(jet))
      if (pump > tau) pump -= tau
      pan += (u.pan - pan) * drag
      distant += (chase - distant) * drag
      blade += motion * rpm
      if (blade > tau) blade -= tau
      if (blade < 0) blade += tau
      const pass = sin(3 * blade + 0.034 * sin(blade))
      const force = 0.723 * wet + 0.667 * press
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      const a = seed * 4.656612873077393e-10 * air
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0
      const b = seed * 4.656612873077393e-10 * air
      const fizz = ((0.62 + 0.241 * pass) * (0.066 * press + 0.045 * wet) + 0.103 * froth) * level
      const sprayL = this.sprayL.emit(a),
        sprayR = this.sprayR.emit(b)
      const lateral =
        level * abs(jet) * (0.0093 * sin(pump + 0.144 * sin(2 * pump)) + 0.0247 * (sprayL + sprayR))
      const washL = (sprayL + 0.41 * sprayR) * fizz + lateral * (1 - 0.7 * jet)
      const washR = (sprayR - 0.31 * sprayL) * fizz + lateral * (1 + 0.7 * jet)
      const core = this.airbox.emit((a + b) * 0.614) * (0.69 * force + 0.53 * froth) * 0.072
      const housing = (this.plate.emit(pass) * 0.013 + 0.006 * pass) * force
      filterL += muffle * (left[i] - filterL)
      filterR += muffle * (right[i] - filterR)
      const space = 0.81 - distant * 0.143
      // Quiet commutator and the rubber edge as its speed rises.
      rack += (wipe - rack) * drag
      mill += (tau * (107 + 86 * rack)) / sr
      if (mill > tau) mill -= tau
      const bladeSound =
        rack *
        (1 - 0.72 * distant) *
        (0.00186 * sin(mill) + 0.00064 * sin(3 * mill) + 0.0136 * (sprayR + sprayL))
      const dry = (core + housing) * level + bladeSound
      left[i] = space * (1 - 0.51 * pan) * (0.873 * filterL + 0.127 * left[i] + dry) + washL
      right[i] = space * (1 + 0.51 * pan) * (0.873 * filterR + 0.127 * right[i] + dry) + washR
    }
    this.rack = rack
    this.mill = mill
    this.rpm = rpm
    this.blade = blade
    this.seed = seed
    this.wet = wet
    this.press = press
    this.level = level
    this.pan = pan
    this.filterL = filterL
    this.filterR = filterR
    this.distant = distant
    this.froth = froth
    this.jet = jet
    this.pump = pump
  }
}
