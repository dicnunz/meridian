import { villageOf, millEdge } from './plan.js'
import { zone, across } from './meadows.js'
const { abs, min, max } = Math

export function villageSole(x, z) {
  const p = villageOf(x, z)
  if (!p) return
  const q = zone(p, x, z)
  if (!q || millEdge(p, x, z) < 3.81) return
  if (abs(across(q, x, z)) <= q.width) return 'gravel'
  if (millEdge(p, x, z) > 36) return 'grass'
}
export function meadowAt(x, z) {
  const p = villageOf(x, z, 6)
  if (!p) return
  const q = zone(p, x, z)
  if (!q) return
  // This is a small grass cell, far inside the boundary of a
  // settlement. The public path and back lots share its endcaps.
  if (millEdge(p, x, z) < 6) return
  return (a, b) => {
    const edge = millEdge(p, a, b)
    const gap = abs(across(q, a, b)) - q.width
    if (gap < 0.11) return 0
    if (edge < 35.6 && gap > 1.37) return
    if (edge < 7.28) return
    const length = 0.293 + 0.166 * min(1, gap / 1.6)
    const border = max(0, min(1, (edge - 34) / 9))
    return length + border * 0.133
  }
}
