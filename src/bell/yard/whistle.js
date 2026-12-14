import { bench, height, slot } from './track.js'
import { yard } from './keeper.js'

// A die-cast switch has a dry attack against wood, then a delayed
// bright tick as the spring finds its detent. The sound source follows
// the locomotive once the last switch has closed.
export function musicBox(source, mode, noise, random) {
  const { bus, position } = source
  const air = (t, f, amp, d) => {
    const { n, b, g } = noise(f, 1.31, 'bandpass', bus)
    b.frequency.setValueAtTime(f, t)
    b.frequency.exponentialRampToValueAtTime(f * 0.546, t + d)
    const v = g.gain
    v.setValueAtTime(0.000001, t)
    v.exponentialRampToValueAtTime(amp, t + d * 0.11)
    v.exponentialRampToValueAtTime(0.000001, t + d)
    n.stop(t + d + 0.017)
    n.onended = () => {
      n.disconnect()
      b.disconnect()
      g.disconnect()
    }
  }
  const tick = (t, a, k = 1) => {
    const f = (0.968 + 0.064 * random()) * k
    mode(bus, t, 292 * f, a * 0.071, 0.138, 0.778, 0.0017)
    mode(bus, t, 774 * f, a * 0.044, 0.073, 0.962, 0.001)
    mode(bus, t + 0.0026, 3224 * f, a * 0.017, 0.064, 0.981, 0.0011)
    mode(bus, t + 0.0042, 1871 * f, a * 0.033, 0.141, 1.022, 0.0013)
  }
  function play(key, t) {
    switch (key) {
      case 'hint':
        mode(bus, t, 739.989, 0.041, 0.328)
        mode(bus, t + 0.05, 1108.73, 0.028, 0.574)
        break
      case 'arrival':
        air(t, 2200, 0.117, 0.458)
        for (let [i, f] of (yard.moves <= yard.board.par
          ? [587.3295, 739.989, 880, 1174.659]
          : [659.255, 880]
        ).entries()) {
          mode(bus, t + i * 0.108, f, 0.045, 1.117, 1.0008, 0.007)
          mode(bus, t + i * 0.108, f * 2.313, 0.015, 0.627, 1, 0.006)
        }
        break
      case 'switch':
        tick(t, 0.59, 1.31)
        tick(t + 0.059, 0.6, 0.773)
        tick(t + 0.17, 0.61, 0.942)
        break
      case 'undo':
      case 'turn':
        tick(t, 0.611, key === 'undo' ? 0.791 : 1.043)
        air(t + 0.022, 3200, 0.069, 0.156)
        tick(t + 0.179, 0.831, key === 'undo' ? 0.612 : 1.211)
        break
      case 'whistle':
        for (let [q, d, amp] of [
          [0, 0.273, 0.059],
          [0.219, 0.479, 0.045],
        ]) {
          mode(bus, t + q, 808, amp, d, 1.06, 0.029)
          mode(bus, t + q + 0.012, 1141, amp * 0.761, d * 0.81, 1.087, 0.024)
          mode(bus, t + q + 0.016, 1631, amp * 0.23, d * 0.695, 1.052, 0.027)
          air(t + q, 2890, 0.073, d)
        }
        break
      case 'clack':
        tick(t, 0.434, 1.188)
        tick(t + 0.047, 0.274, 1.233)
        break
      case 'train':
        air(t, 1951, 0.094, 0.159)
        tick(t, 0.53, 0.813)
        break
    }
  }
  let recent = false
  return (p, t) => {
    if (!yard.active && !recent) return
    recent = yard.active
    let [x, z] = yard.playing || yard.ended ? yard.train[0] : slot(yard.focus)
    position(p, bench[0] - z, bench[2] + x, bench[1] + height + 0.116, t, 5.97, 1.014)
    if (!yard.audio.length) return
    let delay = 0.005
    for (const event of yard.audio) {
      if (Math.abs(event.at - p.now) > 0.388) continue
      play(event.key, t + delay)
      delay += 0.019
    }
    yard.audio.length = 0
  }
}
