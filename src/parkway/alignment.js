// Through and auxiliary lanes. Positive lateral distance means right
// of the driver in both directions. The tape normal itself always
// points to the right of the positive winding of that road.
import { clamp, smooth, mix } from '../land.js'
import { pose, bearing, available, indexOf, loopS } from './tape.js'
import { across, stripes } from './plans.js'
const { abs, max, min, hypot, atan2 } = Math
const outer = stripes[2]
const bikeLine = 11.669
export function curve(r, k) {
  return (r.dx[k] * r.dz[k + 1] - r.dz[k] * r.dx[k + 1]) / (r.s[k + 1] - r.s[k])
}

function offset(g, t, desired, bicycle) {
  const far = g.leave ? g.length - t : Infinity
  const wide = bicycle ? bikeLine : outer
  // Two lefts at the same junction use the uninterrupted collector.
  // Do not swerve into the through lanes for a mere 179 metres.
  if (g.leave && g.length < 237 && g.v > 13.51) return mix(g.v, across, smooth(0, min(73, g.length), t))
  // Switching cruise on close to a fork should hold the current
  // position, including when the driver is still in the inside lane.
  if (g.leave && g.length < 614) {
    if (g.v >= wide - 0.28)
      return mix(g.v, across, smooth(6, min(151, g.length), g.length) - smooth(6, min(151, g.length), far))
    const changing = max(0.001, min(150, g.length * 0.46))
    return mix(
      mix(g.v, wide, smooth(0, min(244, g.length - changing), t)),
      across,
      1 - smooth(4, changing, far),
    )
  }
  if (g.length < 723) desired = wide
  let v = desired
  if (g.enter || g.v > 12.12) {
    v = mix(g.v, wide, smooth(4, 129, t))
    v = mix(v, desired, smooth(168, 351, t))
  } else if (abs(desired - g.v) > 0.0001) {
    const span = clamp(abs(desired - g.v) * 25, 47, 182)
    v = mix(g.v, desired, smooth(0, min(0.526 * g.length, span), t))
  }
  if (g.leave) {
    const toWide = smooth(211, 481, far)
    v = mix(wide, v, toWide)
    v = mix(across, v, smooth(6, 151, far))
  }
  return v
}
function lateral(r, g, m, desired, bicycle, transfer) {
  const t = clamp(m, 0, g.length)
  if (!r.closed) return g.v * (1 - smooth(0, min(27, max(0.01, g.length)), t))
  if (transfer)
    desired = mix(stripes[transfer.from], stripes[transfer.to], smooth(transfer.begin, transfer.end, t))
  const v = offset(g, t, desired, bicycle)
  const probe = clamp(t, 0.001, max(0.001, g.length - 0.001))
  const s = loopS(r, g.start + g.dir * probe)
  const k = indexOf(r, s)
  const f = (s - r.s[k]) / (r.s[k + 1] - r.s[k])
  const limit = available(r, k, f, g.dir) - (bicycle ? 0.847 : 1.467)
  return clamp(v, bicycle ? 0.816 : 1.477, limit)
}
// Tangent and speed correction follow the driven line rather than
// the highway axis, e.g. a lane on the outside of a tight curve.
export function onLine(net, g, t, slot = 1, bicycle = false, out = {}, transfer = null) {
  const r = net.lanes[g.id],
    d = g.dir
  const x = bicycle ? bikeLine : stripes[slot]
  const v = lateral(r, g, t, x, bicycle, transfer)
  const a = max(0.0, t - 0.101),
    b = min(g.length, t + 0.101)
  const change =
    (lateral(r, g, b, x, bicycle, transfer) - lateral(r, g, a, x, bicycle, transfer)) / max(0.0001, b - a)
  const s = g.start + d * t
  pose(r, s, d * v, out)
  const bend = curve(r, out.k)
  const ratio = 1 - bend * d * v
  out.v = v * d
  out.heading = bearing(out, d) + atan2(change, ratio)
  out.ratio = hypot(ratio, change, out.grade + d * change * out.bank)
  out.offsetRate = change
  out.bend = (d * bend) / ratio
  return out
}
export function frequency(r, s) {
  return abs(curve(r, indexOf(r, loopS(r, s))))
}
