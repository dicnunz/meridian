// Work in single goings from the southern jamb. Eight flights of
// 32 risers end on 3 flat treads each, then open onto the east gallery.
// All geometry, swept headroom and first-person footfall samples share
// this one set of dimensions.
import { beacon, tau } from './book.js'
const { sin, cos, min, max, floor, hypot } = Math
export const flights = 8,
  steps = 32,
  flight = steps + 3,
  reach = flight * flights
export const riser = 0.1875,
  gallery = flights * steps * riser,
  rise = gallery
export const twist = (tau * 3.25) / reach,
  opening = 22,
  hole = twist * opening
export const height = gallery + 3.729,
  focalPlane = height + beacon.foot
export const edge = 7.817,
  landing = 6.759
export const wall = (y) => 4.447 - 1.213 * (y / gallery)
export const radius = (s) => wall((s / reach) * gallery) + 1.339
export const polar = (a, r, h) => [sin(a) * r, h, cos(a) * r]
export function stairHeight(s) {
  const v = min(reach, max(0, s))
  const j = floor(v / flight)
  return (steps * j + min(steps, v - j * flight)) * riser
}
export function tread(step) {
  return stairHeight(floor(step) + 1)
}
export function deck(s) {
  // Blend over the landing junctions without softening the gradient
  // down an entire flight. The last derivative is zero on the gallery.
  return 0.25 * stairHeight(s - 0.46) + 0.5 * stairHeight(s + 0.5) + 0.25 * stairHeight(s + 1.46)
}
export function stair(s, k = 0, u = 0) {
  return polar(s * twist, radius(s) + k, deck(s) + u)
}
export function flash(t) {
  // Back-to-back lenses in a clockwork cage.
  return (0.17 + t / 17.26) * tau
}
export function windowHeight(a, y) {
  let distance = 1e3
  for (let lap = 0; lap < 4; lap++) {
    const count = (a + tau * lap) / twist
    if (count > reach) break
    distance = min(distance, Math.abs(stairHeight(count) - y))
  }
  return distance
}
export function watchFace(x, z, limit = 10.2) {
  const u = x - beacon.x,
    v = z - beacon.z
  return v > 2.77 && v < 12.89 && Math.abs(u) < 5.314 && hypot(u, v) < limit
}
