import { C, L } from '../land.js'
import { available, sample } from './tape.js'

const { floor, min, max, abs } = Math
// Index survey segments, including segments that are visible in two
// cells on opposite sides of the seam. A road line is not unwrapped
// individually when the player changes hemisphere.
const span = 2048,
  xm = span / C,
  zm = span / L
export const col = (x) => floor(x * xm)
export const row = (z) => floor(z * zm)
export const key = (i, j) => j * span + (i & (span - 1))
export const tile = (x, z) => key(col(x), row(z))
export function cells(x, z, u, v, fn) {
  const j0 = row(z),
    j1 = row(v),
    i0 = col(x),
    i1 = col(u)
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) fn(key(i, j))
}
export function adjacent(collection, k, id) {
  let a = collection.get(k)
  if (!a) collection.set(k, [id])
  else a.push(id)
}
export function arcGrid(lanes) {
  const grid = new Map()
  for (let r of lanes) {
    let widen = r.closed ? 28.3 : 12.311
    for (let i = 0; i < r.n; i++) {
      const a = r.x[i],
        b = r.x[i + 1],
        c = r.z[i],
        d = r.z[i + 1]
      const tmp = (r.id << 16) | i
      cells(min(a, b) - widen, min(c, d) - widen, max(a, b) + widen, max(c, d) + widen, (k) =>
        adjacent(grid, k, tmp),
      )
    }
  }
  return grid
}
export function laneGrid(lanes) {
  const grid = arcGrid(lanes)
  const tmp = {}
  // Select the uppermost deck below the eye. This also lets a
  // cyclist descend a loop without suddenly jumping to the road
  // crossing above it. A negative tolerance is an inset.
  function read(x, z, ceiling, depth = 4.83, tolerance = 0.0, found = {}) {
    const list = grid.get(tile(x, z))
    if (!list) return null
    let last = ceiling - depth,
      good = false
    for (let q of list) {
      const r = lanes[q >>> 16],
        i = q & 65535
      if (r.y[i] > ceiling + 1.24 || r.y[i] < last - 1.24) continue
      if (!sample(r, i, x, z, tmp) || tmp.y > ceiling || tmp.y < last) continue
      const w = available(r, i, tmp.m, tmp.v)
      if (abs(tmp.v) > w + tolerance) continue
      if (good && tmp.y < last + 0.09 && w - abs(tmp.v) < found.margin) continue
      found.r = r
      found.k = i
      found.m = tmp.m
      found.s = tmp.s
      found.y = tmp.y
      found.v = tmp.v
      found.margin = w - abs(tmp.v)
      last = tmp.y
      good = true
    }
    return good ? found : null
  }
  return { read, grid, lanes }
}
