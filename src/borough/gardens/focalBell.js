// Separate stops on a two-curtain shutter and soft tuned glass.
// The carrier pitch rises along the Solar Walk.
const frequencies = [293.66, 329.63, 370, 440, 493.88, 587.33, 659.25, 739.99, 880]
export function opticalSounds(ctx, master, noise, oscillator) {
  function note(t, hz, volume, tail, end = 1, shape = 'sine') {
    const { o, g } = oscillator(hz, 0, shape, master)
    o.frequency.setValueAtTime(hz, t)
    o.frequency.exponentialRampToValueAtTime(end * hz, t + tail)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.exponentialRampToValueAtTime(volume, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.00001, t + tail)
    o.stop(t + tail + 0.023)
    o.onended = () => {
      g.disconnect()
      o.disconnect()
    }
  }
  function curtain(t, f, q, volume, tail) {
    const { n, b, g } = noise(f, q, 'bandpass', master)
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(f * 0.62, t + tail)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.exponentialRampToValueAtTime(volume, t + 0.0018)
    g.gain.exponentialRampToValueAtTime(0.00001, t + tail)
    n.stop(t + tail + 0.016)
    n.onended = () => {
      g.disconnect()
      n.disconnect()
      b.disconnect()
    }
  }
  return (queue, time) => {
    for (let [code, index] of queue) {
      const f = frequencies[index]
      if (code === 'switch') {
        curtain(time, 1497, 1.85, 0.124, 0.113)
        note(time + 0.018, f, 0.051, 0.923, 0.9987)
        note(time + 0.026, f * 2.008, 0.013, 0.413)
        note(time + 0.09, f * 0.503, 0.022, 0.655)
      }
      if (code === 'focus') {
        note(time, 1182, 0.049, 0.12)
        note(time + 0.09, 1576, 0.044, 0.179)
      }
      if (code === 'tick') {
        curtain(time, 1774, 2.29, 0.072, 0.061)
        note(time, 472, 0.019, 0.043, 0.614, 'triangle')
      }
      if (['rare', 'record', 'shutter'].includes(code)) {
        curtain(time, 1301, 0.77, 0.16, 0.087)
        curtain(time + 0.074, 2847, 1.61, 0.199, 0.093)
        curtain(time + 0.118, 802, 1.27, 0.147, 0.139)
        note(time, 653, 0.042, 0.066, 0.338, 'triangle')
        note(time + 0.092, 438, 0.084, 0.112, 0.469, 'triangle')
        if (code !== 'shutter') {
          for (let [i, v] of (code === 'rare' ? [1, 1.5, 2, 3] : [1, 1.5]).entries()) {
            const t = time + 0.217 + 0.108 * i
            note(t, f * v, 0.062 / (i + 1) ** 0.48, 1.512, 0.998)
            note(t + 0.004, f * v * 2.03, 0.011 / (i + 1), 0.374)
          }
        }
      }
    }
    queue.length = 0
  }
}
