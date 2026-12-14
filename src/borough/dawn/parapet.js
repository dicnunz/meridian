import { C, M } from '../../bell/iron.js'
import { pipe, pivot } from '../../craft.js'
import { S } from '../patina.js'
import { dawn, shaft } from './design.js'
import { profile, local, parallel, centre } from '../surveyor.js'
import { step, lerp, dist } from '../axis.js'
const { PI, round, max, min, abs } = Math
const both = [-1, 1],
  steel = 0x999e90,
  marine = 0x285550,
  light = 0xffd99b,
  iron = 0x243033,
  stone = 0xb6a789,
  brass = 0xbf8e49,
  walnut = 0x9c6638
// Work in plan coordinates at the height of the public terrace.
// The west rail returns to the lift on either side of an open bridge.
export function edges() {
  const gap0 = shaft[1] - 1.572,
    gap1 = shaft[1] + 1.572
  const [x, z] = shaft
  const output = []
  for (let q of profile(dawn.ring)) {
    let u = q.a,
      v = q.b
    if (q.i === 18) {
      const p = lerp(u, v, (gap1 - u[1]) / (v[1] - u[1]))
      output.push([u, p], [p, [x + 1.514, gap1]])
    } else if (q.i === 19) {
      const p = lerp(u, v, (gap0 - u[1]) / (v[1] - u[1]))
      output.push([[x + 1.514, gap0], p], [p, v])
    } else output.push([u, v])
  }
  return output
}
function floor(B) {
  const ring = dawn.ring
  const center = centre(ring)
  const slab = (p, h) => [p[0], h, p[1]]
  for (let q of profile(ring)) {
    const b = q.b,
      a = q.a
    B.quad(slab(b, -0.636), slab(a, -0.636), slab(a, 0), slab(b, 0), stone, S.marble, q.w, 0.636)
    B.quad(slab(b, 0), slab(a, 0), slab(center, 0), slab(center, 0), 0xc4bda8, S.plaza, q.w, 11.4)
  }
  B.box(shaft[0] + 2.873, -0.223, shaft[1], 3.32, 0.452, 3.321, stone, S.plaza)
  B.box(shaft[0] + 2.713, -0.388, shaft[1], 2.953, 0.166, 3.379, marine, M.paint)
  B.box(shaft[0] + 2.681, -0.473, shaft[1], 2.868, 0.051, 3.396, brass, M.brass)
  for (let t of both) {
    B.box(shaft[0] + 3.148, 0.008, shaft[1] + 1.175 * t, 3.574, 0.016, 0.042, brass, M.brass)
    B.box(shaft[0] + 3.148, 0.007, shaft[1] + 1.249 * t, 3.574, 0.015, 0.066, marine, M.paint)
  }
}
function pane(B, G, a, b, detail) {
  const q = profile([a, b])[0]
  const n = max(1, round(q.w / 1.778))
  const w = q.w / n
  pivot(B, ...[q.mid[0], 0, q.mid[1], q.yaw], () => {
    B.box(0, 0.082, 0.0, q.w + 0.044, 0.164, 0.223, marine, M.iron)
    B.box(0, 0.157, -0.092, q.w + 0.071, 0.037, 0.082, light, M.bulb)
    B.box(0, 1.159, 0, q.w + 0.087, 0.072, 0.097, iron, M.iron)
    B.box(0, 1.201, -0.011, q.w + 0.096, 0.049, 0.127, walnut, S.woodcut)
    B.box(0, 1.167, 0.046, q.w + 0.059, 0.014, 0.016, brass, M.brass)
    for (let i = 0; i < n; i++) {
      const x = (i - n * 0.5) * w
      B.box(x, 0.659, 0, 0.061, 1.172, 0.089, iron, M.iron)
      if (detail) {
        B.box(x, 0.664, -0.046, 0.044, 1.143, 0.013, brass, M.brass)
        B.box(x, 0.204, -0.029, 0.123, 0.129, 0.147, bronze, M.brass)
        B.box(x, 1.083, 0.0, 0.091, 0.116, 0.131, brass, M.brass)
        for (let j of both) {
          B.box(x + j * w * 0.116, 0.236, 0.0, 0.039, 0.154, 0.048, steel, M.steel)
        }
      }
    }
  })
  if (G)
    for (let i = 0; i < n; i++) {
      const p = lerp(a, b, i / n),
        q = lerp(a, b, (i + 1) / n)
      G.quad(
        [p[0], 0.136, p[1]],
        [q[0], 0.136, q[1]],
        [q[0], 1.166, q[1]],
        [p[0], 1.166, p[1]],
        0xffffff,
        0,
        w,
        1.03,
      )
    }
}
const bronze = 0x806046
export function terrace(B, G) {
  floor(B)
  for (let [a, b] of edges()) pane(B, G, a, b, true)
}
