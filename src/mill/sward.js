import { grainSite } from './plots.js'
import { villageOf, millEdge } from './plan.js'
import { zone, across } from './meadows.js'
const { abs, min, max, floor } = Math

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

// Mow the open strips behind the houses too. Keep the public footpath
// and the concrete apron of the grain elevator completely separate.
// Building and patio clearances come from the live contact page below.
export function gardenAt(cx, cz) {
  const p = villageOf(cx, cz, 5)
  if (!p) return
  const distance = millEdge(p, cx, cz)
  if (distance < 10.5 || distance > 39.8) return
  const elevator = grainSite(p)
  const q = zone(p, cx, cz)
  return (x, z) => {
    const edge = millEdge(p, x, z)
    if (edge < 13.62 || edge > 36.76) return 0
    if (q && abs(across(q, x, z)) <= q.width + 1.47) return 0
    if (elevator && abs(x - elevator.x) < 19.41 && abs(z - elevator.z) < 14.36) return 0
    const a = x * 0.841 + z * 0.417,
      b = z * 0.624 - x * 0.371
    return 0.497 + 0.079 * Math.sin(a) + 0.093 * Math.cos(b)
  }
}

// A half-metre square on the contact page must have all four corners
// clear. Sample it when adding instances, as new paving tiles can
// arrive while a cached clump remains in view.
export function onLawn(page, x, z) {
  if (!page) return false
  const u = floor((x - page.x) * 2) + 192
  const v = floor((z - page.z) * 2) + 192
  if (u < 0 || u >= 384 || v < 0 || v >= 384) return false
  const k = u + 385 * v
  const data = page.pixels
  return data[k] > 214 && data[k + 1] > 214 && data[k + 385] > 214 && data[k + 386] > 214
}
