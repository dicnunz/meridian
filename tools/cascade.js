// Check the actual wide light coordinates for random points before and
// after small displacements of the view, including passage through the seam.
import assert from 'node:assert/strict'
import { Vector3, Vector2, Matrix4 } from 'three'
import { sunProjection } from '../src/sunCache.js'
import { C, L, R, wrap, rng } from '../src/land.js'
const random = rng(354387)
const origin = new Vector3(),
  sun = new Vector3(),
  snap = new Vector2(),
  right = new Vector3(),
  up = new Vector3(),
  shifted = new Vector3(),
  pos = new Vector3(),
  expected = new Vector3(),
  test = new Vector3(),
  m = new Matrix4()
function step() {
  return (random() - 0.5) * 10
}
function local(p, ref, out) {
  const t = (p.x - ref.x) / R,
    r = R - p.y
  return out.set(r * Math.sin(t), R - ref.y - r * Math.cos(t), p.z - ref.z)
}
let seams = 0,
  points = 0,
  maxDist = 0,
  maxShift = 0
for (let t = 0; t < 1700; t++) {
  origin.set(t % 3 === 1 ? C * 0.5 - 0.03 : (random() - 0.5) * C, random() * 725, (random() - 0.5) * L)
  shifted.copy(origin)
  shifted.x = wrap(origin.x + step())
  shifted.z += step()
  shifted.y += step()
  if (Math.abs(origin.x - shifted.x) > C * 0.5) seams++
  sun.set(random() * 2 - 1, random() * 0.8 + 0.135, -0.48).normalize()
  right.set(-sun.z, 0, sun.x).normalize()
  up.crossVectors(right, sun)
  const center = (r) => r - Math.round(r * 8) / 8
  snap.set(center(right.dot(origin)), center(up.dot(origin)))
  const d = sunProjection(origin, sun, snap, shifted, m)
  maxDist = Math.max(maxDist, Math.abs(d - local(shifted, origin, test).lengthSq()))
  for (let k = 0; k < 38; k++) {
    pos.set(wrap(origin.x + step() * 42), origin.y + step() * 40, origin.z + step() * 42)
    local(pos, origin, test)
    expected.set((test.dot(right) + snap.x) / 96, (test.dot(up) + snap.y) / 96, -test.dot(sun) / 250)
    local(pos, shifted, test).applyMatrix4(m)
    maxShift = Math.max(maxShift, test.distanceTo(expected))
    points++
  }
}
assert(seams > 150)
assert(maxDist < 1e-8 && maxShift < 1e-8)
console.log({ seams, points, maxDist, maxShift })
