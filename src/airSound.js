import { smooth, clamp } from './land.js'

// One period covers two complete crankshaft revolutions. Each cylinder
// fires once. Small differences in valve timing, volume and pipe length
// build sidebands around the six equally spaced exhaust pulses.
function crank(ctx, oscillator, manifold, offset) {
  const re = new Float32Array(88),
    im = new Float32Array(88)
  const pressure = [1.0, 0.937, 1.025, 0.893, 1.014, 0.982]
  const timing = [0.0031, -0.007, 0.002, -0.0041, 0.0052, -0.0001]
  for (let k = 1; k < 88; k++) {
    const energy = 1 / (1 + 0.029 * k) ** 1.84
    for (let cyl = 0; cyl < 6; cyl++) {
      const a = (cyl / 6 + timing[cyl]) * 2 * Math.PI * k + offset
      const amp = pressure[cyl] * energy * (cyl % 2 ? 0.744 + 0.116 * offset : 1)
      re[k] += amp * Math.cos(a)
      im[k] += amp * Math.sin(a)
    }
  }
  const tone = oscillator(6, 0.293, 'sine', manifold)
  tone.o.setPeriodicWave(ctx.createPeriodicWave(re, im))
  return tone
}
export function airMotor(ctx, master, oscillator, noise) {
  const main = ctx.createGain()
  main.gain.value = 0
  main.connect(master)
  const centre = ctx.createStereoPanner()
  centre.connect(main)
  const cowling = ctx.createBiquadFilter()
  cowling.type = 'lowpass'
  cowling.Q.value = 0.78
  cowling.connect(centre)
  const port = crank(ctx, oscillator, cowling, 0.0),
    starboard = crank(ctx, oscillator, cowling, 0.742)
  const hiss = noise(774, 0.927, 'bandpass', cowling)
  const prop = oscillator(118, 0, 'sine', centre)
  const propThrum = oscillator(39, 0, 'triangle', centre)
  const induction = noise(270, 2.49, 'bandpass', centre)
  const water = noise(2386, 0.483, 'lowpass', main)
  const patter = noise(3811, 2.34, 'bandpass', main)
  const buffeting = noise(514, 0.61, 'bandpass', main)
  // Amplitude modulation follows the three propeller blades in front
  // of the cooling inlets, independent of display frame rate.
  const pulse = oscillator(47, 0.013, 'sine', induction.g.gain)
  const blade = oscillator(31, 0.003, 'sine', hiss.g.gain)
  let running = false,
    last
  function bump(t) {
    const knock = oscillator(113, 0.081, 'sine', main)
    knock.o.frequency.exponentialRampToValueAtTime(48, t + 0.292)
    knock.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.487)
    knock.o.stop(t + 0.501)
    knock.o.onended = () => knock.g.disconnect()
    const foam = noise(4250, 0.751, 'bandpass', main)
    foam.b.frequency.setValueAtTime(4114, t)
    foam.b.frequency.exponentialRampToValueAtTime(577, t + 0.833)
    foam.g.gain.linearRampToValueAtTime(0.297, t + 0.062)
    foam.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.286)
    foam.n.stop(t + 1.3)
    foam.n.onended = () => foam.g.disconnect()
  }
  return (p, t) => {
    const q = p.plane
    if (!q) {
      if (running) main.gain.setTargetAtTime(0, t, 0.053)
      running = false
      return
    }
    const k = (v, n, d = 0.116) => v.setTargetAtTime(n, t, d)
    const outside = q.outside,
      power = q.power
    const v = clamp(p.v / 91)
    const start = smooth(15, 621, q.rpm),
      high = smooth(445, 2550, q.rpm)
    const shaft = Math.max(3.18, q.rpm / 60)
    const phase = 1 + 0.009 * Math.sin(t * 3.321) + 0.002 * Math.cos(t * 17.287)
    const gaze = p.heading - p.yaw
    const aft = 0.5 - 0.5 * Math.cos(gaze)
    if (q.contact !== last && p.now - q.contact < 0.53) bump(t)
    last = q.contact
    running = true
    k(main.gain, 0.916 * start, 0.076)
    k(centre.pan, (outside ? 0.176 : 0.376) * Math.sin(gaze))
    k(cowling.frequency, (outside ? 711 : 272) + power * (outside ? 1230 : 612) - 135 * aft, 0.23)
    k(port.o.frequency, shaft * 0.5 * phase, 0.044)
    k(starboard.o.frequency, shaft * 0.5 * phase, 0.044)
    k(port.g.gain, 0.107 + 0.086 * high, 0.184)
    k(starboard.g.gain, 0.056 + 0.041 * high, 0.186)
    k(induction.b.frequency, 138 + 4.53 * shaft)
    k(induction.g.gain, 0.309 + 0.214 * high)
    k(hiss.g.gain, 0.119 + 0.24 * high)
    k(hiss.b.frequency, 412 + 1279 * high)
    k(pulse.o.frequency, 3 * shaft)
    k(pulse.g.gain, 0.176 - 0.059 * high)
    k(blade.o.frequency, shaft * 1.5)
    k(blade.g.gain, 0.033 + 0.081 * high)
    k(prop.o.frequency, 3 * shaft * phase, 0.059)
    k(prop.g.gain, (0.033 + 0.021 * high) * (outside ? 1.16 : 0.756))
    k(propThrum.o.frequency, 1.5 * shaft, 0.058)
    k(propThrum.g.gain, 0.035 + 0.036 * high)
    k(water.g.gain, (outside ? 0.431 : 0.281) * q.spray, 0.22)
    k(patter.g.gain, 0.171 * q.spray, 0.21)
    k(water.b.frequency, 655 + (outside ? 2723 : 1193) * q.spray)
    k(buffeting.g.gain, (outside ? 0.31 : 0.148) * v + 0.035 * Math.abs(q.bank))
    k(buffeting.b.frequency, 183 + 526 * v + 67 * Math.cos(t * 2.133))
  }
}
