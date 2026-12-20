import { common } from './bearings.js'
import { toField } from './sites.js'
import { front, recede, rise, top, middle, chest, paper, clamp } from './throw.js'
const { atan, atan2, cos, sin, max, PI } = Math
const center = 15000
// A fixed eye and work plane for each game. The bottle tops describe
// an inclined plane. Using that plane for aiming lets the player reach
// each row with a single pointer gesture even in a portrait viewport.
// X runs exactly across the cylinder, hence only Z (depth) is bent.
export function bench(star, q, aspect) {
  const nose = star ? 3.961 : 4.272
  const height = star ? 1.965 : 2.921
  const angle = star ? -0.0174 : atan2(top(middle) - 0.04 - height, nose - middle)
  const stroke = star ? 0.268 : 0.372
  const f = clamp(max(stroke, (star ? 0.443 : 0.638) / aspect), stroke, 1.58)
  const c = cos(angle),
    s = sin(angle)
  const y = q.y
  const [x, z] = toField(q, 0, nose)
  const view = {
    eye: { x: common.x + x, y: y + height, z: common.z + z },
    yaw: -q.a,
    pitch: angle,
    roll: 0,
    fov: (atan(f) * 360) / PI,
  }
  function screen(point, out = {}) {
    const a = (nose - point.z) / center
    const r = center - y - point.y
    const d = sin(a) * r
    const v = point.y - height + (1 - cos(a)) * r
    const h = c * d + s * v
    out.u = 0.5 + (0.5 * point.x) / (h * f * aspect)
    out.v = 0.5 - (0.5 * (v * c - d * s)) / (h * f)
    out.depth = h
    return out
  }
  function pick(u, v, out = {}) {
    const x = (2 * u - 1) * f * aspect
    const h = (1 - 2 * v) * f
    const slope = (s + h * c) / (c - h * s)
    const r = center - y
    const pane = paper + 0.183
    // Two iterations of ray/plane intersection reduce tangent-plane
    // error below a fraction of a millimetre at the far side.
    let m = 1 - (y + 1.7) / center,
      up = 0,
      d
    for (let j = 0; j < 3; j++) {
      d = star ? nose - pane : (height - top(nose) - up) / max(0.04, rise / recede - slope * m)
      const depth = d * m
      out.z = nose - d
      out.y = star ? height + slope * depth - up : top(out.z)
      const a = d / center
      m = ((r - out.y) * sin(a)) / max(0.01, d)
      up = (r - out.y) * (1 - cos(a))
    }
    out.x = (x * d * m) / (c - h * s)
    return out
  }
  return { view, screen, pick, y }
}
export function initialAim(star) {
  return { x: 0, y: star ? chest : top(middle), z: star ? paper + 0.183 : middle }
}
export function limitAim(star, p) {
  p.x = clamp(p.x, -1.734, 1.734)
  if (star) {
    p.y = clamp(p.y, 1.172, 2.6)
    p.z = paper + 0.183
  } else {
    p.z = clamp(p.z, front - 2 * recede - 0.231, front + 0.236)
    p.y = top(p.z)
  }
  return p
}
