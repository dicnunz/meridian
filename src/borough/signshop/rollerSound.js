// Brush fibre, the clutch on the lift, and the bell on the proof press.
// Every source releases itself, including on a quick return to the street.
export function rollerSounds(ctx, noise, tone, actions) {
  function bristles(hz, q, gain, dt, slide) {
    const { n, b, g } = noise(hz, q, 'bandpass'),
      t = ctx.currentTime
    b.frequency.setValueAtTime(hz, t)
    b.frequency.exponentialRampToValueAtTime(hz * slide, t + dt)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + dt * 0.29)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dt)
    n.stop(t + dt + 0.012)
  }
  function ring(hz, level, length, delay = 0, slide = 1) {
    const { o, g } = tone(hz, 0),
      t = ctx.currentTime + delay
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * slide, t + length)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(level, t + 0.007)
    g.gain.exponentialRampToValueAtTime(0.0001, t + length)
    o.stop(t + length + 0.022)
  }
  let strength = 0
  for (const [kind, s] of actions) {
    if (kind === 'roll') strength = Math.max(s, strength)
    else if (kind === 'lift') {
      bristles(347, 1.1, 0.25, 1.31, 1.85)
      ring(123, 0.048, 1.321, 0, 1.3)
      ring(368, 0.011, 1.233, 0, 1.22)
    } else if (kind === 'lower') {
      ring(248, 0.081, 0.19)
      ring(468, 0.047, 0.19, 0.042, 0.94)
      bristles(540, 1.3, 0.16, 0.27, 0.61)
    } else if (kind === 'gold') {
      for (const [j, f] of [493.883, 622.254, 739.989, 987.766].entries()) {
        ring(f, 0.051, 0.882, j * 0.124)
        ring(f * 2.007, 0.011, 0.472, j * 0.124)
      }
    }
  }
  if (strength) {
    bristles(514 + strength * 211, 1.044, 0.094 + 0.17 * strength, 0.135, 1.61)
    bristles(2870 + strength * 761, 0.847, 0.023 + 0.038 * strength, 0.173, 0.59)
  }
  actions.length = 0
}
