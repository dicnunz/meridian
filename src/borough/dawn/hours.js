import { bell } from '../../bell/survey.js'
import { dawn, dial } from './design.js'
import { mod, smooth } from '../../land.js'
const { PI, sin, cos, atan2, abs, min, max, hypot } = Math
// Stops on the bezel span both short periods of changing light and
// longer stretches of day. Clockwise use always advances simulated time.
export const times = [
  ['Midnight', 0, 30],
  ['First light', 5, 49],
  ['Dawn', 6, 34],
  ['Morning', 8, 45],
  ['High sun', 12, 30],
  ['Late afternoon', 16, 18],
  ['Long shadows', 17, 47],
  ['Sunset', 18, 22],
  ['Blue hour', 18, 58],
  ['Nightfall', 21, 5],
].map(([name, h, m]) => ({
  name,
  at: h + m / 60,
  text: String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'),
}))
export function bezel(hour) {
  return (-(hour - 12.5) * PI) / 12
}
// A real pointer follows the shadow of the pole. At night the brass
// mark reads the elevation of the service lamp instead of the sun.
export function shadeAngle(hour) {
  return atan2(sin(bezel(hour)), 0.48)
}
export function sunReader(p, settings) {
  if (p.mode !== 'walk' || p.deck !== dawn || p.cafeSeat || p.lift || p.scope || p.tasting) return null
  const r = hypot(p.x - bell.x - dial[0], p.z - bell.z - dial[1])
  if (r > 3.142) return null
  const current = p.sunSweep?.to ?? settings?.hour ?? 12.5
  const target = times.find((t) => t.at > current + 0.011) || times[0]
  return {
    label: 'Wind to ' + target.text,
    use: () => {
      if (!settings) return
      const a = settings.hour,
        b = target.at
      const span = mod(b - a, 24)
      p.sunSweep = {
        at: p.now,
        from: a,
        to: b,
        span,
        expected: a,
        time: 0,
        d: min(4.81, 1.49 + span * 0.424),
      }
      p.sunNotch = (p.sunNotch ?? 0) + 1
      return target.name + '   ·   ' + target.text
    },
  }
}
export function advanceSun(p, settings, dt) {
  const sweep = p.sunSweep
  if (!sweep) return false
  if (
    (sweep.home ? p.deck?.id !== sweep.home : p.deck !== dawn) ||
    p.lift ||
    abs(sweep.expected - settings.hour) > 1e-6
  ) {
    p.sunSweep = null
    return false
  }
  sweep.time += dt
  const s = smooth(0, sweep.d, sweep.time)
  const before = Math.floor(sweep.expected * 8)
  const h = sweep.time >= sweep.d ? sweep.to : mod(sweep.from + s * sweep.span, 24)
  if (before !== Math.floor(h * 8)) p.sunClick = (p.sunClick ?? 0) + 1
  sweep.expected = settings.hour = h
  if (sweep.time >= sweep.d) p.sunSweep = null
  return true
}
