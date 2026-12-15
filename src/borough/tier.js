import { hash } from '../land.js'
import { step } from './axis.js'
import { scaledRing } from './surveyor.js'

const { min, max, floor, round } = Math
// Stops count complete floors above the shop or lobby. The second
// number is the inward step, as a fraction of the original lot.
export function setbacks(b) {
  const n = b.levels - 1
  if (b.type === 'wedge')
    return [
      [n - 2, 0.88],
      [n, 0],
    ]
  if (b.type !== 'tower') return [[n, 0]]
  switch (b.lot) {
    case 109:
      return [
        [6, 0.921],
        [23, 0.868],
        [35, 0.816],
        [n, 0],
      ]
    case 119:
      return [
        [7, 0.917],
        [22, 0.821],
        [30, 0.773],
        [34, 0.658],
        [n, 0],
      ]
    case 122:
      return [
        [4, 0.922],
        [13, 0.866],
        [27, 0.803],
        [Math.min(32, n - 2), 0.749],
        [n, 0],
      ]
    case 108:
      return [
        [3, 0.858],
        [19, 0.769],
        [n, 0],
      ]
    case 110:
      return [
        [6, 0.899],
        [n, 0],
      ]
    case 113:
      return [
        [4, 0.881],
        [13, 0.793],
        [20, 0.656],
        [23, 0.589],
        [n, 0],
      ]
    case 91:
      return [
        [5, 0.909],
        [9, 0.86],
        [n, 0],
      ]
    case 85:
      return [
        [5, 0.909],
        [9, 0.86],
        [n, 0],
      ]
  }
  let take = hash(b.id, 5)
  let podium = max(2, min(n - 3, round(2 + take * n * 0.361)))
  if (b.role === 'terrace') {
    let out = []
    for (let j = podium; j < n - 1; j += 4) out.push([j, 0.972 - (0.28 * j) / n])
    return [...out, [n, 0]]
  }
  if (b.role === 'glass')
    return take > 0.6
      ? [
          [podium, 0.846],
          [n, 0],
        ]
      : [
          [n - 2, 0.841],
          [n, 0],
        ]
  const tower = n >= 14 || take < 0.331
  if (!tower)
    return [
      [n - 3, 0.92],
      [n, 0],
    ]
  return [
    [podium, 0.889],
    [n - max(2, round(n * 0.19)), 0.767],
    [n, 0],
  ]
}
export function floorRing(b, scale) {
  if (scale === 1) return b.ring
  if (b.type !== 'tower') return scaledRing(b.ring, b.c, scale)
  let x = 0,
    z = 0,
    sx = 1,
    sz = 1
  switch (b.lot) {
    case 109:
      x = -7.24
      z = 4.03
      break
    case 119:
      x = 6.616
      z = -2.18
      sx = 0.87
      break
    case 122:
      x = -4.714
      z = -9.86
      sz = 1.364
      break
    case 108:
      x = -12.51
      z = -0.117
      sz = 1.167
      break
    case 110:
      x = 12.49
      z = -0.117
      sz = 0.746
      break
    case 113:
      x = -9.79
      z = -4.86
      break
    default: {
      const d = b.role === 'terrace' ? 8.299 : 2.758
      const a = step(b.c, b.facade.along, hash(b.id, 531) * 5.1 - 2.55, d)
      x = a[0] - b.c[0]
      z = a[1] - b.c[1]
    }
  }
  // Scale about an off-centre point. Distinct terrace depths, a
  // common vertical core, no hanging storeys over the street.
  const origin = [b.c[0] + x, b.c[1] + z]
  return scaledRing(b.ring, origin, 1 - sx * (1 - scale), 1 - sz * (1 - scale))
}
export function topRing(b) {
  return floorRing(b, setbacks(b).at(-2)?.[1] ?? 1)
}
export const sunRoom = (b) => b.type === 'tower' && b.lot === 109
