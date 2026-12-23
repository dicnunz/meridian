// The offline audio context has no parked car and no animation clock.
// Drive the same bank of lock, hinge, upholstery and door sounds with
// the measured state of the aperture during the actual entrance.
import { stepSound } from '../../src/motors/latch.js'
export function panel(ctx, dest, bursts) {
  const oscillator = (frequency, volume, type, to) => {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.value = frequency
    g.gain.value = volume
    o.connect(g).connect(to)
    o.start()
    return { o, g }
  }
  let offset = 0
  function noise(frequency, resonance, type, to) {
    const n = ctx.createBufferSource(),
      b = ctx.createBiquadFilter(),
      g = ctx.createGain()
    n.buffer = bursts
    n.loop = true
    b.type = type
    b.frequency.value = frequency
    b.Q.value = resonance
    g.gain.value = 0
    n.connect(b).connect(g).connect(to)
    // Set independent starting phases on the same grain as play so
    // a second sound pass on a capture can be compared sample-for-sample.
    offset = (offset + 0.4913381) % Math.min(3, bursts.duration)
    n.start(0, offset)
    return { n, b, g }
  }
  const p = { carStep: { sound: 0 } }
  const events = []
  return {
    events,
    update(t, car) {
      if (!car?.carStep) return
      const d = p.carStep,
        previous = d.sound
      Object.assign(d, car.carStep)
      stepSound(p, t, ctx, dest, noise, oscillator)
      if (previous !== d.sound) events.push([d.sound, t, d.hand, d.u])
    },
  }
}
