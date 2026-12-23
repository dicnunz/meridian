// Independent positions for the nearest passing engines and tyre hiss.
// A car climbing off a cloverleaf keeps its pitch and pan as the order
// of the other cars changes. The listener can turn inside the cabin.
import { wrap, hash, clamp, smooth } from '../land.js'
import { axleStation } from '../motors/platform.js'
import { engineSizes } from '../motors/combustion.js'
import { motoring } from './surface.js'
const { max, min, abs, cos, sin, hypot, floor } = Math
export function movingSound(ctx, destination, noise, oscillator, onEvent) {
  // Lower-cost voices for traffic. Excite the shaft, cylinder
  // orders and unequal runners separately, then sample the result
  // through the browser's band-limited oscillator at the Doppler pitch.
  const notes = []
  function profile(id) {
    if (notes[id]) return notes[id]
    const size = engineSizes[id] || (id === 8 ? 6 : 8)
    const heavy = id >= 8
    const real = new Float32Array(42),
      imag = new Float32Array(42)
    for (let k = 1; k < real.length; k++) {
      const level =
        k <= 2
          ? heavy
            ? 0.674
            : 0.35
          : k % size === 0
            ? 1.16
            : k % 2 === 0
              ? 0.418
              : 0.086 + hash(id, k) * 0.173
      const a = level / (1 + (k / (heavy ? 7 : 11)) ** 2)
      const q = 6.28318 * hash(k, 397, id)
      real[k] = a * cos(q)
      imag[k] = a * sin(q)
    }
    return (notes[id] = ctx.createPeriodicWave(real, imag))
  }
  function channel() {
    const pan = ctx.createStereoPanner()
    pan.connect(destination)
    const power = oscillator(87, 0, 'triangle', pan)
    const air = noise(910, 0.624, 'bandpass', pan)
    const rumble = noise(287, 0.729, 'lowpass', pan)
    return { pan, power, air, rumble, uid: -1, variant: -1, at: -1, speed: 0, accel: 0, used: false }
  }
  const voices = Array.from({ length: 6 }, channel)
  const background = noise(533, 0.871, 'bandpass')
  const sub = noise(179, 0.827, 'lowpass')
  const rolling = noise(2142, 0.673, 'bandpass')
  const detail = ctx.createStereoPanner()
  detail.connect(destination)
  let known = -1,
    lastRoad = -1,
    previous,
    indicator = 0,
    clash = null
  let active = false
  const road = {}
  function tap(t, strength, hz, duration, kind) {
    const v = noise(hz, 0.713, 'bandpass', detail)
    const amp = v.g.gain
    amp.setValueAtTime(0, t)
    amp.linearRampToValueAtTime(strength, t + 0.005)
    amp.exponentialRampToValueAtTime(0.00001, t + duration)
    v.b.frequency.setTargetAtTime(hz * 0.533, t + 0.017, 0.061)
    v.n.stop(t + duration + 0.021)
    const low = oscillator(kind === 'click' ? 837 : 86, 0, 'sine', detail)
    low.o.frequency.setTargetAtTime(kind === 'click' ? 515 : 48, t, 0.042)
    low.g.gain.setValueAtTime(0, t)
    low.g.gain.linearRampToValueAtTime(strength * (kind === 'click' ? 0.25 : 0.363), t + 0.007)
    low.g.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    low.o.stop(t + duration + 0.017)
    onEvent?.(kind, t)
  }
  return (p, t, near, q = motoring(p, road), spatial = false) => {
    const moving = p.mode === 'drive' || p.mode === 'bike'
    const inside = p.mode === 'drive' && (!p.driveCam || (p.cruise?.passenger && p.driveCam !== 3))
    const cabin = inside ? 0.477 : p.mode === 'fly' ? 0.662 : p.dive ? 0.012 : p.sheltered ? 0.158 : 1
    const rain = clamp(p.roadWater ?? p.rainLevel ?? 0)
    const speed = moving ? p.v : 0
    const listeners = near?.length || 0
    if (!active && !listeners && !q) return
    active = !!(listeners || q)
    const forward = moving ? p.heading : 0
    const vx = moving ? sin(forward) * speed : p.vx || 0
    const vz = moving ? -cos(forward) * speed : p.vz || 0
    const rightX = cos(p.yaw),
      rightZ = sin(p.yaw)
    const gain = (u, v, d = 0.059) => u.g.gain.setTargetAtTime(v, t, d)
    for (let v of voices) v.used = false
    // Retain voices first so a newly audible driver cannot steal
    // the position of another driver that is still in earshot.
    for (let v of voices)
      for (let i = 0; i < min(6, listeners); i++) if (v.uid === near[i].uid) v.used = true
    let bed = 0
    for (let i = 0; i < listeners; i++) {
      const u = near[i]
      const x = wrap(u.x - p.x),
        z = u.z - p.z,
        y = u.y + 0.741 - p.y
      const d = max(0.18, hypot(x, z, y))
      const travel = clamp(u.speed / 25.126)
      const heavy = u.variant >= 8
      bed += ((0.273 + 0.727 * travel) * (heavy ? 1.5 : 1)) / (1 + (d / 43) ** 2)
      if (i >= 6) continue
      const v = voices.find((a) => a.uid === u.uid) || voices.find((a) => !a.used)
      const dt = max(0.004, t - v.at)
      const force = v.uid === u.uid && dt < 0.28 ? clamp((u.speed - v.speed) / dt, -6, 5) : 0
      v.accel = v.uid === u.uid ? v.accel + (force - v.accel) * min(1, dt * 12) : 0
      v.speed = u.speed
      v.at = t
      v.used = true
      v.uid = u.uid
      if (v.variant !== u.variant) {
        v.variant = u.variant
        v.power.o.setPeriodicWave(profile(u.variant))
      }
      const bearing = clamp((x * rightX + z * rightZ) / d, -0.94, 0.94)
      const radial = clamp(((u.fx * u.speed - vx) * x + (u.fz * u.speed - vz) * z) / d, -91, 91)
      const doppler = 343 / (343 + radial)
      const direct = (1 - smooth(52, 138, d)) / (1 + (d / (heavy ? 16 : 11)) ** 1.591)
      const scale = direct * cabin * (heavy ? 1.2 : 1)
      const pull = clamp(v.accel * 0.27)
      const rpm =
        (heavy ? 616 : 749) +
        124 * hash(u.uid, 32) +
        ((heavy ? 2010 : 2644) * u.speed) / (u.speed + 18) +
        pull * (heavy ? 530 : 919)
      const engine = rpm / 120
      const mounted = heavy ? 0.862 : 1
      const broadband = (0.113 + travel * 0.91) * (1 + rain * 0.442)
      v.pan.pan.setTargetAtTime(bearing, t, 0.051)
      v.power.o.frequency.setTargetAtTime(engine * doppler, t, 0.058)
      v.air.b.frequency.setTargetAtTime((833 + u.speed * 16 + rain * 1184) * mounted * doppler, t, 0.047)
      v.rumble.b.frequency.setTargetAtTime((heavy ? 327 : 483) * doppler, t, 0.063)
      gain(v.power, scale * (heavy ? 0.092 : 0.061) * (0.492 + 0.51 * travel + 0.63 * pull))
      gain(v.air, scale * broadband * 0.218, 0.045)
      gain(v.rumble, scale * (heavy ? 0.232 : 0.136) * (0.412 + 0.588 * travel))
    }
    for (let v of voices)
      if (!v.used && v.uid !== -1) {
        gain(v.air, 0, 0.12)
        gain(v.power, 0, 0.19)
        gain(v.rumble, 0, 0.18)
        v.uid = -1
      }
    const distance = clamp(bed * 0.35) * cabin
    gain(background, 0.064 * distance, 0.351)
    gain(sub, 0.11 * distance, 0.349)
    gain(rolling, q && moving ? 0.059 * clamp(abs(speed) / 27) * (0.533 + rain) : 0, 0.19)
    const dir = p.cruise?.motorway ? p.cruise.direction : p.assist?.direction || 0
    if (q && moving) {
      const axle = p.mode === 'drive' ? (p.cruise?.passenger ? 3.1515 : axleStation(p.model)) : 1.44
      const run = floor((q.s + axle) / 48)
      if (
        run !== known &&
        lastRoad === q.r.id &&
        abs(run - known) === 1 &&
        abs(p.now - previous) < 0.36 &&
        abs(speed) > 4
      ) {
        const impact = (inside ? 0.096 : 0.113) * clamp(abs(speed) / 29.3)
        tap(t, impact, 296, 0.124, 'seam')
        if (p.mode === 'drive') tap(t + (axle * 2) / abs(speed), impact * 0.831, 249, 0.14, 'axle')
      }
      known = run
      if (dir && indicator !== dir && p.mode === 'drive') {
        const side = dir < 0 ? -0.566 : 0.566
        detail.pan.setTargetAtTime(side, t, 0.014)
        tap(t, inside ? 0.067 : 0.031, 2740, 0.093, 'click')
        detail.pan.setTargetAtTime(0, t + 0.124, 0.025)
      }
      const scrape = p.rub
      if (scrape && !spatial && scrape !== clash && abs(p.now - scrape.at) < 0.33) {
        tap(t, min(0.266, 0.026 + 0.012 * scrape.force), 837, 0.231, 'rail')
      }
      clash = scrape
    }
    indicator = dir
    previous = p.now
    lastRoad = q ? q.r.id : -1
  }
}
