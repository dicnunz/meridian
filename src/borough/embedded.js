import { bell } from '../bell/survey.js'
import { circuit, platforms, atRail, lakeside, railRise } from './line.js'
import { grade } from './grade.js'
import { clamp, step } from './axis.js'
import { Slip } from './slips.js'
const { max, min, abs, ceil } = Math
// Wheels sit on the crown of a flush girder rail. The same convention
// continues through the garden's mosaic paving and both station gates.
export const railDatum = ([x, z]) => grade(x, z) + railRise(z, x)
export const crown = (p) => railDatum(p) + 0.032
export const boardLevel = (p) => railDatum(p) + 0.229
export const slots = [
  -16.39, -13.761, -12.69, -10.2, -8.281, -6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3, 8.281, 10.2, 12.69, 13.761,
  16.39,
]
export const doorGap = 1.508
export const islandBack = 4.073
export function railDeck(surface) {
  const trim = new Slip(32300),
    base = new Slip(12400)
  const points = []
  for (let e of lakeside.arcs) {
    const first = max(68, e.start),
      last = min(circuit - 68, e.end)
    let n = ceil((last - first) / (e.r === 31 ? 1.27 : e.r ? 1.91 : 2.311))
    if (n < 1) continue
    for (let i = 0; i < n; i++) points.push(first + (i * (last - first)) / n)
  }
  points.push(circuit - 68)
  let road,
    hot = [],
    joint
  for (let s of points) {
    const { p, v } = atRail(s)
    const at = (d) => step(p, v, 0, d)
    // A street in a draped corner can be slightly higher than the
    // design grade at an intermediate point on the relief map.
    function height(d) {
      const q = at(d)
      return max(railDatum(q), surface(...q))
    }
    const state = p[0] > -21.4 && abs(p[1]) < 248 ? 1 : 0
    const row = [-1.47, 0, 1.47].map((d) => base.vertex(at(d), height(d) + 0.012, s, d, 13, 0, 0, state))
    if (road) base.join(road, row)
    road = row
    for (let i = 0; i < 2; i++) {
      const k = i * 2 - 1
      const hi = height(k * 0.731)
      const row = [
        [-0.617, 0.015],
        [-0.632, 0.024],
        [-0.648, 0.024],
        [-0.661, 0.014],
        [-0.681, 0.014],
        [-0.692, 0.031],
        [-0.71, 0.032],
        [-0.758, 0.032],
        [-0.781, 0.024],
        [-0.789, 0.014],
      ].map(([w, h]) => trim.vertex(at(-k * w), hi + h, s, -w, 14, 0, 0, 0))
      if (hot[i]) trim.join(hot[i], row)
      hot[i] = row
    }
    if (joint && abs(p[0] - bell.rail) < 0.02 && abs(joint[0] - bell.rail) < 0.02) {
      // Complete the grass strip between central crossings. Exactly
      // flush across the four junctions at the ends of the gardens.
      const z0 = min(abs(p[1]), abs(joint[1])),
        z1 = max(abs(p[1]), abs(joint[1]))
      if (z0 >= 73 && z1 < 244 && ![89, 178].some((z) => z0 < z + 7 && z1 > z - 7)) {
        for (let k of [-1, 1]) {
          const strip = (c) =>
            [1.47, 3.913].map((d) => {
              const q = step(c, v, 0, d * k)
              return base.vertex(q, max(railDatum(q), surface(...q)) + 0.006, q[1], d, 15, 0, 0, 1)
            })
          base.join(strip(joint), strip(p))
        }
      }
    }
    joint = p
  }
  for (let stop of platforms) {
    if (!stop.index) continue
    let previous, left, right
    for (let s of slots) {
      let w = clamp((16.6 - abs(s)) / 3.91)
      const pt = (d) => step(stop.p, stop.v, s, d)
      const high = (q) => max(surface(...q) + 0.01, railDatum(q) + 0.02) + 0.209 * w
      let vs = [doorGap, 2.22, 3.629, islandBack].map((d) => {
        const q = pt(d)
        return base.vertex(q, high(q), s, d, 16, 0, w, stop.index)
      })
      let sides = (d) => {
        const q = pt(d)
        return [
          base.vertex(q, high(q), s, 0, 17, 0, w),
          base.vertex(q, railDatum(q) - 0.11, s, -0.312, 17, 0, w),
        ]
      }
      const a = sides(doorGap),
        b = sides(islandBack)
      if (previous) {
        base.join(previous, vs)
        base.join(left, a)
        base.join(right, b)
      } else base.join(a, b)
      previous = vs
      left = a
      right = b
    }
    base.join(left, right)
  }
  return { track: base.geometry(), iron: trim.geometry() }
}
