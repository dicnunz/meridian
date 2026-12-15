import * as T from 'three'
import { poseJoint } from './hiking.js'
import { smooth, clamp } from './land.js'

// Elbow flex keeps the basket close. Roll the palm up under its base.
// The wrist and fingertips both follow the breathing and walking cycles.
const tip = new T.Vector3()
export function carry(m, p, t, order = p.errand) {
  const h = p.hiker
  const moving = smooth(0.04, 1.24, h.speed)
  const stride = Math.cos(h.gait * Math.PI * 2)
  const dip = 0.041 * stride * moving + 0.016 * Math.sin(t * 1.781)
  const lower = 0.47 * (1 - smooth(0.0, 0.642, t - order.start))
  const lift = 0.149 * Math.sin(Math.PI * clamp((t - order.time) / 0.652))
  const a = tip.set(0.191, 0.434, 0.006).applyMatrix4(m[0])
  poseJoint(m, 12, a.x, a.y, a.z, -0.453 + dip + 0.203 * lower, 0.116, 0.344)
  const b = tip.set(0, -0.303, 0).applyMatrix4(m[12])
  poseJoint(m, 13, b.x, b.y, b.z, -1.946 - 0.215 * lift + lower - dip, -0.23, 0.07)
  const c = tip.set(0, -0.259, 0).applyMatrix4(m[13])
  poseJoint(m, 14, c.x, c.y, c.z, -0.077, -1.733, Math.PI * 0.5)
  // The hand axis is -Y locally. After the wrist roll the fingers point
  // forward and a little in towards the chest.
  const center = tip.set(0.032, -0.069, 0).applyMatrix4(m[14])
  const heading = p.hiker.heading,
    co = Math.cos(heading),
    si = Math.sin(heading)
  return {
    x: p.x - co * center.x + si * center.z,
    y: p.y - 1.72 + center.y,
    z: p.z - si * center.x - co * center.z,
    angle: Math.PI - heading - 0.093 + 0.067 * stride * moving,
  }
}
export function packBasket(list, point, now, sink, lookup) {
  const { x, y, z, angle } = point
  const co = Math.cos(angle),
    si = Math.sin(angle)
  function item(key, u, h, v, a, s) {
    sink(key, x + u * co + v * si, y + h, z + v * co - u * si, angle + a, s)
  }
  item('basket', 0, 0, 0, 0, 1.078)
  for (const row of list) {
    if (!row.taken) continue
    const { model, pick } = row
    const size = lookup(model).dims
    const maxWidth = Math.max(size[0], size[2])
    const slide = 1 - smooth(0.059, 0.397, now - row.at)
    const fall = 0.123 * slide
    const width = model === 'lychee' ? 0.067 : 0.086
    const s = Math.min(width / maxWidth, 0.107 / size[1])
    const n = model === 'pitcher' || model === 'bag' ? 1 : model === 'periwinkle' ? 4 : 3
    const u = (pick - 1) * 0.109
    const a = pick * 1.624
    if (n === 1) {
      const r = model === 'pitcher' ? 1.118 : 0.218
      item(model, u, 0.02 + fall, 0.014, 1.45, r)
    } else if (n === 4) {
      for (let i = 0; i < 4; i++)
        item(
          model,
          u + 0.022 * Math.sin(i * 4.09),
          0.014 + fall,
          i * 0.05 - 0.081,
          0.4 + i * 1.116,
          0.979 + 0.063 * i,
        )
    } else {
      item(model, u, 0.019 + fall, -0.044, a, s)
      item(model, u, 0.019 + fall, 0.046, a + 1.22, s)
      item(model, u - 0.008, size[1] * s * 0.694 + 0.014 + fall, 0.008, a + 2.431, s * 1.032)
    }
  }
}
