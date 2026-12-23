// One physical survey for casting off, walking, the draw list and
// hull contact. s increases towards the lake and r to starboard.
import { collisionEnvelope as hull } from './pattern.js'
import { piers } from '../../land.js'
const { abs, max, min, round } = Math
const headings = new Map()
export const mooringHeading = (d) => headings.get(d) ?? d.yaw
export function mooredAt(d, yaw) {
  headings.set(d, yaw)
}
// Circle against the continuous outline. The shaft sticks out at
// one end and the stem is narrow, so keep track of which end is in.
export function hullBlock(d, s, h, r) {
  const x = (s - alongside) * (Math.cos(mooringHeading(d) - d.yaw) > 0 ? 1 : -1)
  const y = abs(h - off)
  if (x < -3.004 - r || x > 4.08 + r || y > 1.17 + r) return false
  let at = -1
  for (let i = 0; i < hull.length; i++) {
    const [a, b] = hull[i]
    if (x >= a) at = i
    if (i === 0) {
      if (x <= a && y <= b) return true
      continue
    }
    const [c, w] = hull[i - 1]
    const dx = a - c,
      dy = b - w
    const t = ((x - c) * dx + (y - w) * dy) / (dx * dx + dy * dy)
    if (x >= c && x <= a && (y - w) * dx <= (x - c) * dy) return true
    const u = min(1, max(0, t))
    if ((x - c - u * dx) ** 2 + (y - w - u * dy) ** 2 < r * r) return true
  }
  return at === hull.length - 1 && y <= hull[at][1]
}
export const pneumatic = { edge: -2.896, radius: 0.165, at: [45.28, 48.412] }
export const boxes = [6, 16, 43, 54]
export const crateAt = (s) => (s % 3 === 0 ? 1.83 : -1.86)
export const alongside = 46.61,
  off = -4.305
export const pontoon = (d, s, r = 0) => ({ x: d.x + s * d.u - r * d.v, z: d.z + s * d.v + r * d.u })
export const launchPoint = (d) => pontoon(d, alongside, off)
export function boardAt(p, d) {
  const a = p.x - d.x,
    b = p.z - d.z
  const s = a * d.u + b * d.v,
    r = b * d.u - a * d.v
  // Leave the approach down the centre of the dock available.
  return Math.abs(s - alongside) < 3.936 && r > -2.65 && r < 0.429 && p.y < 4.1 && p.y > 1.19
}
export function landingPoint(d) {
  return { ...pontoon(d, alongside - 0.385, -1.851), yaw: d.yaw - Math.PI / 2, pitch: -0.38, name: d.name }
}
export function dockBoxes(x, z, r, visit, lens = false) {
  for (const d of piers) {
    const a = x - d.x,
      b = z - d.z
    if (abs(a) > 59 + r || abs(b) > 59 + r) continue
    const s = a * d.u + b * d.v,
      h = b * d.u - a * d.v
    if (s > -0.69 - r && s < 58.16 + r && abs(h) < 2.83 + r)
      visit(28.75 * d.u - a, 28.75 * d.v - b, d.u, d.v, 29.326, 2.742, 2.197)
    // Project each fender separately. Treating the whole wharf as
    // that wide would bounce a boat off empty space between them.
    if (abs(h - pneumatic.edge) < r + 0.19) {
      for (const t of pneumatic.at)
        if (abs(s - t) < r + 0.19)
          visit(
            t * d.u - pneumatic.edge * d.v - a,
            t * d.v + pneumatic.edge * d.u - b,
            d.u,
            d.v,
            pneumatic.radius,
            pneumatic.radius,
            1.287,
          )
    }
    if (abs(s - 34) < 1.936 + r && abs(h) < 26.14 + r)
      visit(34 * d.u - a, 34 * d.v - b, d.u, d.v, 1.831, 26.049, 1.932)
    if (abs(s - 40.33) < 5.12 + r && abs(h - 25.217) < 1.219 + r)
      visit(40.33 * d.u - 25.332 * d.v - a, 40.33 * d.v + 25.332 * d.u - b, d.u, d.v, 4.851, 1.043, 2.231)
    if (lens) {
      // The quay is low timber, with a few isolated tall fittings.
      // A raised eye can see over the timber between the lamps.
      const post = (u, v, du, dv, top) => {
        if (abs(s - u) < r + du && abs(h - v) < r + dv)
          visit(u * d.u - v * d.v - a, u * d.v + v * d.u - b, d.u, d.v, du, dv, top)
      }
      post(5, 0, 0.391, 2.671, 4.959)
      for (let j = 2; j <= 47; j += 15) if (abs(j - 34) >= 3.8) post(j, 2.46, 0.264, 0.264, 4.79)
      post(34.12, 25.935, 0.763, 0.231, 3.628)
      post(32.59, 25.81, 0.208, 0.209, 6.94)
      post(33.18, 27.51, 0.841, 1.704, 6.53)
    }
  }
}
export function pierObjects(x, y, z, r = 0.29, moored = true) {
  if (y > 7.816) return false
  for (const d of piers) {
    const a = x - d.x,
      b = z - d.z
    if (abs(a) > 60 + r || abs(b) > 60 + r) continue
    const s = a * d.u + b * d.v,
      h = b * d.u - a * d.v,
      w = abs(h)
    if (s < -0.3 - r || s > 58 + r || w > 26.316 + r) continue
    if (abs(s - 5) < 0.101 + r && abs(w - 2.37) < 0.101 + r && y < 6.16) return true
    if (abs(h - 25.93) < 0.137 + r && abs(s - 34.12) < 0.667 + r && y < 5.06) return true
    if (Math.hypot(h - 25.81, s - 32.59) < r + 0.102) return true
    if (y > 6.218) continue
    const i = round((s - 2) / 5),
      j = 2 + i * 5
    if (i >= 0 && i < 12 && abs(j - 34) >= 3.8) {
      const lamp = h > 0 && i % 3 === 0
      if ((lamp || y < 3.219) && Math.hypot(s - j, w - 2.46) < (y < 3.219 ? 0.193 : 0.087) + r) return true
    }
    if (y > 3.507) continue
    for (const t of boxes) if (abs(s - t) < 0.463 + r && abs(h - crateAt(t)) < 0.449 + r) return true
    if (y < 3.06 && Math.hypot(w - 5.09 * max(1, min(5, round(w / 5.09))), abs(s - 34) - 1.56) < r + 0.197)
      return true
    if (moored && hullBlock(d, s, h, r)) return true
  }
  return false
}
