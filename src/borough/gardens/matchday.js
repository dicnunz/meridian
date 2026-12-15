// On the common sound carries from both ends. The nearest post can
// be heard through the trees, a grass bounce dies out within metres.
export const pitchCalls = []
export function matchDay(ctx, out, noise, oscillator) {
  function drum(t, f, volume, time, bend = 0.751, shape = 'sine') {
    const { o, g } = oscillator(f, 0, shape, out)
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(bend * f, t + time * 0.68)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(volume, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.00001, t + time)
    o.stop(t + time + 0.013)
    o.onended = () => {
      o.disconnect()
      g.disconnect()
    }
  }
  function rustle(t, f, q, volume, tail, attack = 0.003) {
    const { n, b, g } = noise(f, q, 'bandpass', out)
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(f * 0.568, t + tail)
    g.gain.setValueAtTime(0.00001, t)
    g.gain.linearRampToValueAtTime(volume, t + attack)
    g.gain.exponentialRampToValueAtTime(0.00001, t + tail)
    n.stop(t + tail + 0.019)
    n.onended = () => {
      n.disconnect()
      b.disconnect()
      g.disconnect()
    }
  }
  function whistle(t, v) {
    for (let f of [2288, 3162]) {
      drum(t, f, 0.021 * v, 0.193, 1.059)
      drum(t + 0.022, f * 1.024, 0.013 * v, 0.248, 0.937)
    }
    rustle(t, 2728, 7.4, 0.173 * v, 0.363, 0.068)
  }
  function clap(t, v) {
    rustle(t, 1533, 0.89, 0.063 * v, 0.145, 0.008)
    rustle(t + 0.008, 2212, 1.92, 0.068 * v, 0.117)
  }
  return (queue, time) => {
    for (let { kind, strength: v } of queue) {
      if (v < 0.004) continue
      if (kind === 'kick') {
        drum(time, 162, 0.258 * v, 0.223, 0.433)
        drum(time, 264, 0.094 * v, 0.174, 0.548, 'triangle')
        rustle(time, 1134, 1.624, 0.223 * v, 0.148)
        rustle(time + 0.021, 3657, 1.389, 0.103 * v, 0.135)
      } else if (kind === 'ref') whistle(time, v * 0.682)
      else if (kind === 'end') {
        whistle(time, v)
        whistle(time + 0.259, v)
        whistle(time + 0.668, v)
      } else if (kind === 'save') {
        drum(time, 147, 0.165 * v, 0.22, 0.576)
        rustle(time, 1186, 1.3, 0.202 * v, 0.147)
        rustle(time + 0.032, 433, 0.621, 0.15 * v, 0.326)
      } else if (kind === 'post') {
        drum(time, 512, 0.087 * v, 0.47, 0.988)
        drum(time, 1408, 0.033 * v, 0.226, 1.009)
        drum(time, 2267, 0.022 * v, 0.127, 1.003)
        rustle(time, 922, 1.32, 0.176 * v, 0.073)
      } else if (kind === 'turf' || kind === 'stud') {
        drum(time, 124, 0.107 * v, 0.099, 0.589)
        rustle(time, 688, 1.43, 0.216 * v, 0.154)
        rustle(time + 0.018, 2098, 1.114, 0.096 * v, 0.173)
      } else if (kind === 'dive') {
        rustle(time, 642, 0.82, 0.089 * v, 0.504, 0.11)
        rustle(time + 0.597, 622, 0.892, 0.116 * v, 0.234, 0.05)
      } else if (kind === 'net') {
        rustle(time, 2369, 0.723, 0.13 * v, 0.371, 0.029)
        rustle(time + 0.143, 3177, 0.651, 0.057 * v, 0.463, 0.064)
      } else if (kind === 'score') {
        rustle(time + 0.19, 794, 1.234, 0.065 * v, 1.37, 0.314)
        for (let i = 0; i < 7; i++)
          clap(time + 0.189 + Math.random() * 0.134 + i * 0.097, v * (1 - i * 0.069))
      }
    }
    queue.length = 0
  }
}
