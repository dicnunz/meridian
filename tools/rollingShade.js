// Independently bend each test point into the two local camera frames.
// Reprojection from the new camera back into the stored shadow map must
// be stable across the map seam and a change of eye height.
import { Matrix3, Vector3, Vector4 } from 'three'
import { R, C, wrap, rng } from '../src/land.js'
import { mapping, extent, mapSize } from '../src/rollingShade.js'
import assert from 'node:assert/strict'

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
      count++
    }
  }
}
console.log(JSON.stringify({ count, seams, texels: error, depthMetres: depth, offsetError: at }))
assert(error < 0.0005 && depth < 0.00012 && at < 0.000002 && seams > 2000)
