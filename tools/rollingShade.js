// Independently bend each test point into the two local camera frames.
// Reprojection from the new camera back into the stored shadow map must
// be stable across the map seam and a change of eye height.
import { Matrix3, Matrix4, Vector2, Vector3, Vector4 } from 'three'
import { R, C, wrap, rng } from '../src/land.js'
import { sunProjection } from '../src/sunCache.js'
import { mapping, extent, mapSize, borrowedFrame } from '../src/rollingShade.js'
import assert from 'node:assert/strict'

const borrowed = new Matrix4(),
  wideFrame = new Matrix3(),
  wideOffset = new Vector4(),
  snap = new Vector2()
let transfer = 0,
  wideTexel = 0,
  wideDepth = 0
const random = rng(312551)
const frame = new Matrix3(),
  offset = new Vector4()
const local = new Vector3(),
  current = new Vector3(),
  point = new Vector3()
const cast = new Vector3(),
  up = new Vector3(0, 1, 0),
  u = new Vector3(),
  v = new Vector3(),
  light = new Vector3()
const start = new Vector3(),
  p = new Vector3()
let count = 0,
  seams = 0,
  error = 0,
  depth = 0,
  at = 0
function bend(src, o, q) {
  const a = (src.x - o.x) / R
  return q.set((R - src.y) * Math.sin(a), R - o.y - (R - src.y) * Math.cos(a), src.z - o.z)
}
function lightSpace(q) {
  return cast.set(0.5 + q.dot(u) / extent, 0.5 + q.dot(v) / extent, 0.5 - q.dot(light) / 500)
}
for (let j = 0; j < 3864; j++) {
  const t = random() * 6.2831853
  light.set(Math.sin(t), Math.max(0.14, 0.76 * Math.cos(t)), -0.48).normalize()
  u.crossVectors(light, up).normalize()
  v.crossVectors(u, light)
  start.set(
    j % 3 === 0 ? C * (j % 2 ? 0.499999 : -0.499999) : C * (random() - 0.5),
    random() * 928,
    (random() - 0.5) * 99940,
  )
  for (let i = 0; i < 16; i++) {
    p.set(wrap(start.x + random() * 22 - 11), start.y + random() * 6 - 3, start.z + random() * 22 - 11)
    if (Math.abs(p.x - start.x) > C * 0.5) seams++
    const d = mapping(light, start, p, frame, offset)
    at = Math.max(at, Math.abs(d - bend(p, start, local).lengthSq()))
    snap.set(((i % 3) - 1) * 0.053, ((j % 9) - 4) * 0.0139)
    const d2 = sunProjection(start, light, snap, p, borrowed)
    borrowedFrame(borrowed, wideFrame, wideOffset)
    assert(Math.abs(d2 - d) < 1e-7)
    assert.equal(wideOffset.w, 2)
    const wide = wideFrame.elements.map(Math.fround)
    const f = frame.elements.map(Math.fround)
    for (let k = 0; k < 24; k++) {
      point.set(
        wrap(start.x + (random() - 0.5) * 111),
        start.y + (random() - 0.5) * 115,
        start.z + (random() - 0.5) * 119,
      )
      bend(point, start, local)
      lightSpace(local)
      bend(point, p, current)
      const { x, y, z } = current
      const a = (i) =>
        Math.fround(Math.fround(f[i] * x) + Math.fround(f[i + 3] * y) + Math.fround(f[i + 6] * z))
      const du = Math.fround(a(0) + Math.fround(offset.x)) - cast.x
      const dv = Math.fround(a(1) + Math.fround(offset.y)) - cast.y
      const dz = Math.fround(a(2) + Math.fround(offset.z)) - cast.z
      error = Math.max(error, mapSize * Math.hypot(du, dv))
      depth = Math.max(depth, Math.abs(dz) * 500)
      const b = (i) =>
        Math.fround(Math.fround(wide[i] * x) + Math.fround(wide[i + 3] * y) + Math.fround(wide[i + 6] * z))
      const sx = Math.fround(b(0) + Math.fround(wideOffset.x))
      const sy = Math.fround(b(1) + Math.fround(wideOffset.y))
      const sz = Math.fround(b(2) + Math.fround(wideOffset.z))
      const tx = 0.25 + 0.5 * (cast.x + snap.x / extent),
        ty = 0.25 + 0.5 * (cast.y + snap.y / extent)
      wideTexel = Math.max(wideTexel, 2 * mapSize * Math.hypot(sx - tx, sy - ty))
      wideDepth = Math.max(wideDepth, 500 * Math.abs(sz - cast.z))
      transfer++
      count++
    }
  }
}
console.log(JSON.stringify({ count, seams, texels: error, depthMetres: depth, offsetError: at }))
assert(error < 0.0005 && depth < 0.00012 && at < 0.000002 && seams > 2000)
console.log({ transfer, wideTexel, wideDepth })
assert(transfer === count && wideTexel < 0.0005 && wideDepth < 0.00012)
