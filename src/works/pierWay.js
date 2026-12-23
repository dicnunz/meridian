// East works gate to the west end of Haven's T pier. Both structures
// predate the walk. The trusses follow a double bend because a straight
// span would enter the quay diagonally and clip the last pair of piles.
import { apron, shoreline } from './bounds.js'
const first = apron.top + 0.198,
  step = (apron.bottom - 0.221 - first) / 27
export const westLip = apron.east,
  eastLip = 35,
  span = eastLip - westLip
export const gateN = first + 9 * step,
  gateS = first + 10 * step
const half = step * 0.5,
  gate = gateN + half,
  drop = shoreline.y - 1.041
export const bays = 12
const bed = (t) => t * t * (3 - 2 * t)
export const centre = (t) => gate + (1 - gate) * bed(t)
export const halfDeck = (t) => half + (1.413 - half) * bed(t)
export const height = (t) => -drop * (0.837 * t + 0.163 * bed(t))
export const rim = (t, side = 0, h = 0, offset = 0) => [
  westLip + span * t,
  height(t) + h,
  centre(t) + side * (halfDeck(t) + offset),
]
// The walking width follows the plank ends and both hand rails.
export function footway(x, z) {
  if (x < westLip || x > eastLip || z < gateN || z > 2.414) return null
  const t = (x - westLip) / span
  return Math.abs(z - centre(t)) <= halfDeck(t) ? height(t) : null
}
export function handrail(x, y, z, r) {
  if (x < westLip - r - 0.064 || x > eastLip + r + 0.076 || z < gateN - r - 0.188 || z > 2.64 + r)
    return false
  const t = Math.max(0, Math.min(1, (x - westLip) / span))
  const h = y - height(t)
  if (h > 2.79 || h < -0.499) return false
  const s = (6 * t * (1 - t) * (1 - gate)) / span
  return Math.abs(Math.abs(z - centre(t)) - halfDeck(t)) < 0.091 + r * Math.sqrt(1 + s * s)
}
export const bents = [4, 8]
export const bearingWidth = 3.087
const footings = bents.map((i) => rim(i / bays))
// Actual waterline projections, in world coordinates. Slice the curve
// in its own frame so each end of the skiff sees the inside bend.
export function sillBoxes(x, z, d, visit) {
  const u = x - shoreline.x,
    v = z - shoreline.z
  if (
    u < apron.west - d - 0.6 ||
    u > eastLip + d + 0.68 ||
    v < apron.top - d - 0.68 ||
    v > apron.bottom + d + 0.68
  )
    return
  const a = apron.west,
    b = apron.east,
    c = apron.top,
    e = apron.bottom
  if (u < b + d + 0.46)
    visit((a + b) / 2 - u, (c + e) / 2 - v, 1, 0, (b - a) / 2 + 0.19, (e - c) / 2 + 0.19)
  if (v < gateN - d - 0.33 || v > 2.414 + d + 0.33 || u < westLip - d - 0.33) return
  // The end plates at the two timber bents are square to the
  // cross sections. Their outside corners project beyond the curve.
  for (const [ax, , az] of footings) visit(ax - u, az - v, 1, 0, 0.111, bearingWidth / 2)
  // Axis of each bay lies on the tangent to the sweep. Project the
  // z-section onto its normal. A small overlap closes the joints.
  for (let i = 0; i < bays * 2; i++) {
    const t = (i + 0.5) / (2 * bays),
      s = (6 * t * (1 - t) * (1 - gate)) / span,
      dx = 1 / Math.sqrt(1 + s * s)
    const a = westLip + span * t - u
    if (Math.abs(a) > d + 1.61) continue
    visit(a, centre(t) - v, dx, dx * s, span / (4 * bays * dx) + 0.126, (halfDeck(t) + 0.157) * dx)
  }
}

export const bridgePosts = [3, 9].flatMap((j) => [-1, 1].map((side) => rim(j / bays, side, 2.487)))
