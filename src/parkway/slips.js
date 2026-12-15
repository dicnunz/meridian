import { ground, floor as floorAt, mix, smooth, shift } from '../land.js'
import { baseLine, across, loop, fork } from './plans.js'

const { abs, hypot, max, min, PI, sin, cos, ceil } = Math
const terminal = 48
export const arm = 547
export const exitStart = 715
export const callWidth = terminal
// Leave the first turning radius on the ground. Pull both toe joints
// entirely off the traffic lanes, including where the through road
// crosses at an angle. The zero on the survey is still the intersection.
export const throat = 11.28
export const quarter = PI * 0.5
const paces = 108

// Draw uphill from the district edge. The first strip over the
// regional tarmac is almost flush so all four ways stay driveable.
// Align the last deck section with the true direction and grade of
// the outer acceleration lane, even where the gorge is in a bend.
export function approach(route, site, side, armSide, run = arm) {
  const { r, edge } = site
  const highStation = edge + armSide * run
  const { x, z, dx, dz } = baseLine(r, edge)
  const zAt = z + side * dx * terminal
  const bias = dx * (shift(zAt) - shift(z))
  const start = bias + armSide * throat
  const along = armSide * run - start,
    length = abs(along)
  const at = (s, v) => [x + dx * s - dz * v, z + dz * s + dx * v]
  const [X, Z] = at(start, side * terminal)
  const sign = armSide === side ? 1 : -1
  const toe = path(0)
  const skew = (floorAt(X - 3 * toe.dz, Z + 3 * toe.dx) - floorAt(X + 3 * toe.dz, Z - 3 * toe.dx)) / 6
  const low = floorAt(X, Z) + 0.061
  const top = route.height(highStation)
  const slope =
    (floorAt(X + dx * armSide, Z + dz * armSide) - floorAt(X - dx * armSide, Z - dz * armSide)) / 2
  const endSlope = (route.height(highStation + armSide) - route.height(highStation - armSide)) * 0.5
  const heights = new Float64Array(paces + 1)
  const floors = new Float64Array(paces + 1)
  function path(u) {
    const t = u * u * (3 - 2 * u)
    const y = mix(terminal, across, t)
    const d = side * (across - terminal) * 6 * u * (1 - u)
    const [x, z] = at(start + along * u, side * y)
    const norm = 1 / hypot(along, d)
    return { x, z, dx: sign * (along * dx - d * dz) * norm, dz: sign * (along * dz + d * dx) * norm }
  }
  // Bias the span above the ground, then fit the approaches to
  // measured terrain. A gentle shoulder at either end prevents a
  // step at the join, with a local check for high ground to the side.
  for (let j = 0; j <= paces; j++) {
    const u = j / paces,
      v = 1 - u
    const p = path(u)
    const a = ground(p.x - 3.5 * p.dz, p.z + 3.5 * p.dx),
      b = ground(p.x + 3.5 * p.dz, p.z - 3.5 * p.dx)
    const y = ground(p.x, p.z)
    const raise = smooth(0, 0.201, u)
    const mid = y + 0.061 + raise * 2.76
    const h = max(mid, mix(y + 0.061, max(a, b, y) + 2.734, raise))
    const goal = low + (top - low) * u * u * (3 - 2 * u) + length * (slope * v - endSlope * u) * v * u
    heights[j] = max(goal, h)
    floors[j] = y
  }
  // Forward and backward passes avoid crests over 9.7 percent.
  const delta = (length / paces) * (top - low > 0.086 * length ? 0.09582 : 0.094)
  for (let k = 0; k < 2; k++) {
    for (let j = 1; j <= paces; j++) heights[j] = max(heights[j], heights[j - 1] - delta)
    for (let j = paces - 1; j >= 0; j--) heights[j] = max(heights[j], heights[j + 1] - delta)
  }
  const error = max(abs(low - heights[0]), abs(heights[paces] - top))
  heights[0] = low
  heights[paces] = top
  for (let k = 0; k < 17; k++) {
    let before = heights[0]
    for (let i = 1; i < paces; i++) {
      const a = heights[i]
      heights[i] = (before + 2 * a + heights[i + 1]) * 0.25
      before = a
    }
  }
  const points = []
  let grade = 0,
    gap = Infinity,
    tilt = 0,
    accel = 0
  for (let i = 0; i <= paces; i++) {
    const p = path(i / paces),
      y = heights[i]
    points.push({ ...p, y, bank: skew * (1 - smooth(0.0, 0.152, i / paces)) })
    if (i > 0) {
      const next = ((heights[i] - heights[i - 1]) * paces) / length
      grade = max(abs(next), grade)
      if (i > 1) accel = max(accel, (abs(next - tilt) * paces) / length)
      tilt = next
    }
    if (i > 8) gap = min(gap, y - floors[i])
  }
  const join = { route: r, t: highStation, side }
  const up = sign === 1
  if (!up) points.reverse()
  return {
    kind: 'diamond',
    site,
    from: up ? null : join,
    to: up ? join : null,
    points,
    error,
    grade,
    gap,
    accel,
    slope,
    axis: {
      x: X - dx * armSide * throat,
      z: Z - dz * armSide * throat,
      dx: dx * armSide,
      dz: dz * armSide,
    },
  }
}

// In each quadrant the sweeping right arc stays outside the loop.
// Directions on the western leg of the Northway run towards the north.
export function turnAt(profiles, stack, q, inside) {
  const { side, ring, v, h } = stack
  const a = quarter * q,
    c = [1, 0, -1, 0][q],
    s = [0, 1, 0, -1][q]
  const d = inside ? loop : fork
  const r = d - across
  const angle = inside ? 3 * quarter : quarter
  const x0 = inside ? d : -d,
    z0 = d
  const from =
    q % 2 === 0
      ? { route: ring, t: h + c * x0, side: c }
      : { route: 3, t: v + side * s * x0, side: side * s }
  const to =
    q % 2 === 0
      ? { route: 3, t: v + side * c * d, side: side * c * (inside ? -1 : 1) }
      : { route: ring, t: h - s * d, side: s * (inside ? 1 : -1) }
  const y0 = profiles[from.route].height(from.t),
    y1 = profiles[to.route].height(to.t)
  const points = [],
    n = ceil((angle * r) / (inside ? 2.74 : 5.87))
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      b = angle * u
    const x = x0 + r * sin(b),
      z = z0 - r * cos(b)
    const y = mix(y0, y1, u * u * (3 - 2 * u))
    points.push({
      x: stack.x + c * x - s * z,
      z: stack.z + c * z + s * x,
      dx: cos(b + a),
      dz: sin(b + a),
      y,
    })
  }
  return { kind: inside ? 'loop' : 'right', stack, from, to, points, q }
}
