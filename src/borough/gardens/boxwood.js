// Stone pieces on felt. A short bright edge over a hollow knock and
// an octave of bronze bells from the two plaques in the square.
export function boxwood(ctx, out, noise, oscillator) {
  function key(t, hz, v, tail, bend = 1, attack = 0.0023) {
    const { o, g } = oscillator(hz, 0, 'sine', out)
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(hz * bend, t + 0.497 * tail)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(v, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, t + tail)
    o.stop(t + tail + 0.012)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  function knock(t, hz, v) {
    const { n, b, g } = noise(1264, 0.975, 'bandpass', out)
    b.frequency.setValueAtTime(1253, t)
    b.frequency.exponentialRampToValueAtTime(348, t + 0.048)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(0.148 * v, t + 0.0018)
    g.gain.exponentialRampToValueAtTime(0.00001, t + 0.176)
    n.stop(t + 0.191)
    n.onended = () => {
      n.disconnect()
      g.disconnect()
      b.disconnect()
    }
    key(t, hz, 0.123 * v, 0.188, 0.818)
    key(t + 0.004, hz * 2.426, 0.036 * v, 0.102, 0.953)
    key(t + 0.002, hz * 6.714, 0.023 * v, 0.073, 0.911)
    key(t + 0.033, hz * 1.61, 0.024 * v, 0.087, 0.928)
  }
  function signal(t, hz, v) {
    key(t, hz, 0.049 * v, 0.961, 1.001, 0.012)
    key(t + 0.002, hz * 2.034, 0.014 * v, 0.733, 1)
    key(t + 0.029, hz * 0.499, 0.025 * v, 1.288, 0.999, 0.041)
  }
  return (queue, time) => {
    for (let { kind, strength: v } of queue) {
      if (kind === 'place') knock(time, 199, v)
      else if (kind === 'capture') {
        knock(time, 226, v)
        knock(time + 0.072, 162, v * 0.817)
      } else if (kind === 'lift') knock(time, 278, 0.33 * v)
      else if (kind === 'piece') knock(time, 292, v)
      else if (kind === 'low') {
        key(time, 211, 0.061, 0.319, 0.67)
        key(time + 0.084, 177, 0.043, 0.254, 0.77)
      } else if (kind === 'chime') signal(time + 0.09, 880, v)
      else if (kind === 'mate')
        for (let [i, f] of [440, 659.25, 880, 1108.73].entries()) signal(time + 0.54 + i * 0.143, f, v)
    }
    queue.length = 0
  }
}
