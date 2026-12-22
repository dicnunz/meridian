// Haven Hill. A pair of reversing turns on the lake side of the
// ridge. Integrate the lateral direction cosine along the northing.
// Its rate of change is the curvature in metres, independent of yaw.
// Ease into both tangents and through the extremum of each turn.
import { shift, Z } from '../../../src/roads/frame.js'
import assert from 'node:assert/strict'

const { max, min, sqrt, hypot, abs, round } = Math
const summit = -16 * Z
const c = (t) => shift(summit - t)
function surveyAt(t) {
  const k = (c(t + 0.01) - c(t - 0.01)) * 50
  return [t, c(t), k / hypot(1, k)]
}

// Area under an eased straight-arc-straight curvature schedule.
// Each transition uses the same distance either way around a bend.
function spiral(t, angle, radius, atEnd) {
  const shoulder = min(9.85, angle * radius * 0.493)
  const fan = atEnd ? shoulder * 0.84 : 0
  const span = radius * angle + (shoulder + fan) * 0.5
  if (t >= span) return angle
  if (t < fan) return (t * t) / max(0.0000001, 2 * fan * radius)
  if (t > span - shoulder) return angle - (t - span) ** 2 / (2 * shoulder * radius)
  return (t - 0.5 * fan) / radius
}
function tangent(a, b, radius) {
  const [start, x0, u] = a,
    [end, x1, v] = b
  const total = end - start
  const dir = x1 > x0 ? 1 : -1
  let AA = u * dir,
    BB = v * dir
  let peak = 0
  const slope = (t) => {
    let y = min(
      peak,
      AA + spiral(t, peak - AA, radius, AA !== 0),
      BB + spiral(total - t, peak - BB, radius, BB !== 0),
    )
    return (dir * y) / sqrt(1 - y * y)
  }
  // Midpoint integration on a dense stencil. The line must meet the
  // existing road at both ends with just its original tangent.
  const count = round(total * 80),
    dt = total / count
  let lo = max(AA, BB, 0),
    hi = 0.988
  function integrate(p) {
    let x = x0
    for (let j = 1; j <= count; j++) {
      x += slope((j - 0.5) * dt) * dt
      if (p) p[j] = x
    }
    return x
  }
  for (let pass = 0; pass < 42; pass++) {
    peak = (lo + hi) * 0.5
    if (dir * (integrate() - x1) < 0) lo = peak
    else hi = peak
  }
  const values = new Float64Array(count + 1)
  values[0] = x0
  const gap = abs(integrate(values) - x1)
  assert(gap < 0.00001, 'Switch geometry at ' + [start, end, radius, gap])
  return (t) => {
    const f = max(0, min(count, (t - start) / dt)),
      j = min(count - 1, f | 0)
    return values[j] + (f - j) * (values[j + 1] - values[j])
  }
}
export function descent(options = {}) {
  const {
    start = 247,
    east = 390,
    top = 200,
    west = 568,
    bottom = -239,
    end = 713,
    radius = 41.5,
  } = options
  const points = [surveyAt(start), [east, top, 0], [west, bottom, 0], surveyAt(end)]
  const tracks = [0, 1, 2].map((i) => tangent(points[i], points[i + 1], radius))
  return (z) => {
    const t = summit - z
    if (t < start || t > end) return c(t)
    return tracks[t < east ? 0 : t < west ? 1 : 2](t)
  }
}
