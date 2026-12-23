// The wet trail, wiper arm and stop sounds use one crank. Hold the
// previous rate through the last return stroke when the rain stops.
import { clamp, smooth } from '../../land.js'
const { PI, abs, min, max, sin, exp } = Math
export const arcLimit = 1.341
export function sweepMotor() {
  let phase = 0,
    rate = 0,
    count = 0
  const sample = { phase, rate, count, rain: 0, load: 0 }
  return (p, t, dt) => {
    if (!p) {
      phase = rate = 0
      return
    }
    const b = p.boat
    const age = t - (b?.fender?.t ?? -10)
    const peak = b?.fender?.speed || 0
    const strike = smooth(1.34, 11, peak) * exp(-4.46 * max(0, age))
    const fast = smooth(13, 24, abs(p.v)) * clamp((b?.spray || 0) * 0.811)
    const rain = clamp((p.rainLevel || 0) + 0.877 * strike + 0.388 * fast)
    const run = p.mode === 'boat' && rain > (rate ? 0.059 : 0.075)
    if (run) rate = 3.181 + 3.189 * rain
    if (rate) {
      const last = phase
      phase += min(0.18, max(0, dt)) * rate
      if (last < PI && phase >= PI) count++
      if (phase >= PI * 2) {
        count++
        if (!run) phase = rate = 0
        else phase -= PI * 2
      }
    }
    sample.count = count
    sample.phase = phase
    sample.rate = rate
    sample.rain = rain
    sample.load = min(1, rate / 6.33) * abs(sin(phase))
    if (b) {
      b.strokes = count
      b.returning = phase >= PI
      b.wiperLoad = sample.load
    }
    return sample
  }
}
