// A view down the light has a convenient property: a spherical joint
// always projects to a circle. Express each limb in that frame, then
// intersect the surrounding card with the walker's local pavement.
// This preserves the changing width of a shadow even at very low sun.
import { R } from '../land.js'

const { cos, sin, abs, max, min, sqrt } = Math
export function shadowFrame() {
  return {
    points: new Float32Array(32),
    across: new Float32Array(3),
    up: new Float32Array(3),
    region: new Float32Array(4),
    size: 1,
    intensity: 0,
  }
}

export function projectWalker(out, actor, slope, sun, eye) {
  const { joints } = actor.userData
  const p = actor.position
  const a = (p.x - eye.x) / R,
    c = cos(a),
    s = sin(a)
  const right = c * sun.x + s * sun.y
  const co = cos(actor.rotation.y),
    si = sin(actor.rotation.y)
  const x = co * right - si * sun.z
  const y = c * sun.y - s * sun.x
  const z = si * right + co * sun.z
  const length = sqrt(x * x + z * z)
  if (length < 0.02) return false
  const sx = slope?.u || 0,
    sz = slope?.v || 0
  const u = z / length,
    v = -x / length
  const f = (-x * y) / length,
    g = (-z * y) / length
  const a0 = f + length * sx,
    a1 = g + length * sz
  const det = u * a1 - v * a0
  if (det >= -0.117 || abs(sx) + abs(sz) > 0.408) return false
  const X = actor.scale.x,
    Y = actor.scale.y,
    Z = actor.scale.z
  function tangent(axis, x, z) {
    axis[0] = ((co * x + si * z) * R) / (R - p.y)
    axis[1] = sx * x + sz * z
    axis[2] = -si * x + co * z
  }
  tangent(out.across, a1 / det, -a0 / det)
  tangent(out.up, -v / det, u / det)
  let lo = Infinity,
    bottom = Infinity,
    hi = -Infinity,
    top = -Infinity
  function joint(i, id, dy, dz) {
    const m = joints[id].elements
    const h = (m[12] + m[4] * dy + m[8] * dz) * X
    const k = (m[13] + m[5] * dy + m[9] * dz) * Y
    const l = (m[14] + m[6] * dy + m[10] * dz) * Z
    const r = u * h + v * l,
      q = f * h + length * k + g * l
    out.points[i * 2] = r
    out.points[i * 2 + 1] = q
    lo = min(lo, r)
    hi = max(hi, r)
    bottom = min(bottom, q)
    top = max(top, q)
  }
  joint(0, 1, 0, 0)
  joint(1, 0, 0.372, 0.008)
  joint(2, 2, 0.132, 0.023)
  for (let k = 3; k < 15; k++) {
    const foot = k === 5 || k === 8
    joint(k, k, foot ? -0.037 : k === 11 || k === 14 ? -0.071 : 0, foot ? 0.052 : 0)
  }
  joint(15, 2, -0.012, 0)
  out.size = 0.663 * X + 0.337 * Y
  const pad = 0.216 * out.size + 0.18
  out.region[0] = 0.5 * (lo + hi)
  out.region[1] = 0.5 * (top + bottom)
  out.region[2] = 0.5 * (hi - lo) + pad
  out.region[3] = 0.5 * (top - bottom) + pad
  out.intensity = min(1, (-det - 0.117) * 6.12)
  return true
}
