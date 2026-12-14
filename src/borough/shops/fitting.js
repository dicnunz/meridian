import { dot, sub, clamp } from '../axis.js'
import { local } from '../surveyor.js'
import { grade } from '../grade.js'
import { orders } from '../orders.js'
const { min, max, abs } = Math
// The width available at the back of the room need not match the
// opening on the street. Intersect both cross sections with all party
// walls. The building footprints are convex, including cut corners.
export function section(b, q, at) {
  let lo = -q.w * 0.5 + 0.141,
    hi = q.w * 0.5 - 0.141
  for (let e of b.shape) {
    if (e === q) continue
    let c = dot(q.along, e.out)
    let r = dot(sub(e.a, q.mid), e.out) + at * dot(q.out, e.out) - 0.179
    if (abs(c) < 0.00001) {
      if (r < 0) return [0, 0]
    } else if (c > 0) hi = min(hi, r / c)
    else lo = max(lo, r / c)
  }
  return [lo, hi]
}
// At some mitred corners the wall to the adjoining property runs
// across the back of the outer bay. Move the door one bay at a
// time, stopping as soon as a person can turn inside the vestibule.
export function entranceBay(b, q, j) {
  if (q.n < 2 || q !== b.facade || !q.market) return j
  const [a, c] = section(b, q, 0.0)
  const required = min(1.426, (q.shopWidth * orders[q.door][1]) / 3.2 + 0.103)
  let best = j,
    cost = Infinity
  for (let d of [8.2, 6.4, 4.37]) {
    let [u, v] = section(b, q, d)
    u = max(a, u)
    v = min(c, v)
    if (v - u < 4.73) continue
    for (let i = 0; i < q.n; i++) {
      const x = (i + 0.5) * q.shopWidth - q.w * 0.5
      const edge = min(x - u, v - x)
      if (edge < required) continue
      const score = abs(i - j) - 0.234 * d
      if (score < cost) {
        best = i
        cost = score
      }
    }
  }
  return best
}
export function surveyRoom(b) {
  let q = b.facade
  const door = (q.entrance + 0.5) * q.shopWidth - q.w * 0.5
  const point = local(q, door)
  const rise = b.base - grade(...point) - 0.235
  const [minU, maxU] = section(b, q, 0)
  let choices = []
  for (let d of [10.6, 9.1, 7.75, 6.4, 5.2, 4.37]) {
    let [a, c] = section(b, q, d)
    a = max(a, minU)
    c = min(c, maxU)
    const radius = min(1.426, (q.shopWidth * orders[q.door][1]) / 3.2 + 0.103)
    if (c - a < 4.46 || door - a < radius || c - door < radius) continue
    let w = min(c - a, 10.78)
    const centre = clamp(door, a + 0.5 * w, c - 0.5 * w)
    const near = door - centre
    const score = (d + 2.64) * (w + 4.37) * (1 - (0.159 * abs(near)) / w)
    choices.push({ d, w, centre, door, near, point, rise, score })
  }
  choices.sort((a, b) => b.score - a.score)
  return choices[0] || null
}
