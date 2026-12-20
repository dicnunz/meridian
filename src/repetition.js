import { Box3 } from 'three'
import { R } from './land.js'

// A small table of world-aligned half-extents for repeated architectural
// assemblies. Evaluate only its centre on the cylinder, with conservative
// bounds on both first and second derivatives at the lateral edges.
export function pattern(g, anchor, pad = 0.089) {
  const bounds = new Box3().setFromBufferAttribute(g.attributes.position)
  const p = g.attributes.fit,
    boxes = new Float64Array(6 * p.count)
  const x = 0.5 * (bounds.max.x + bounds.min.x),
    y = 0.5 * (bounds.max.y + bounds.min.y),
    z = 0.5 * (bounds.max.z + bounds.min.z)
  const w = 0.5 * (bounds.max.x - bounds.min.x),
    h = 0.5 * (bounds.max.y - bounds.min.y),
    d = 0.5 * (bounds.max.z - bounds.min.z)
  for (let i = 0, j = 0; i < p.count; i++) {
    const c = Math.cos(p.getW(i)),
      s = Math.sin(p.getW(i))
    boxes[j++] = anchor.x + p.getX(i) + x * c + z * s
    boxes[j++] = anchor.y + p.getY(i) + y
    boxes[j++] = anchor.z + p.getZ(i) + z * c - x * s
    boxes[j++] = Math.abs(w * c) + Math.abs(d * s) + pad
    boxes[j++] = h + pad
    boxes[j++] = Math.abs(d * c) + Math.abs(w * s) + pad
  }
  return boxes
}
export function visibleRepeat(planes, eye, b, i, max = Infinity, streets = null) {
  let k = 6 * i
  const x = b[k] - eye.x,
    y = b[k + 1] - eye.y,
    z = b[k + 2] - eye.z,
    w = b[k + 3],
    h = b[k + 4],
    d = b[k + 5]
  if (max < Infinity) {
    const u = Math.max(0, Math.abs(x) - w),
      v = Math.max(0, Math.abs(y) - h),
      t = Math.max(0, Math.abs(z) - d)
    if (u * u + v * v + t * t > max * max) return false
  }
  const r = R - b[k + 1],
    a = x / R,
    c = Math.cos(a),
    s = Math.sin(a)
  const px = r * s,
    py = R - eye.y - r * c
  const slope = ((r + h) * w) / R,
    crown = (0.51 * slope * w) / R
  const dx = Math.abs(s) * h + Math.abs(c) * slope + crown
  const dy = Math.abs(c) * h + Math.abs(s) * slope + crown
  for (let p of planes.planes) {
    const n = p.normal
    const dist = px * n.x + py * n.y + z * n.z + p.constant
    if (dist + dx * Math.abs(n.x) + dy * Math.abs(n.y) + d * Math.abs(n.z) < 0) return false
  }
  return !streets?.hidden(px, py, z, dx + 0.12, dy + 0.12, d + 0.12)
}
