import { bell } from '../bell/survey.js'
import { raw, X, Z } from '../land.js'
import { clamp } from './axis.js'
import { cobble, walkRise } from './line.js'
const { floor } = Math
const dx = X / 32,
  dz = Z / 32,
  x0 = 36,
  z0 = 20,
  nx = 61,
  nz = 41
let heights
// Only transport the height samples that can affect the new city.
// This is also the CPU interpolant of the main 2048 x 2048 relief.
export function ridge() {
  const a = new Float32Array(nx * nz)
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) a[j * nx + i] = raw(bell.x + (i - x0) * dx, bell.z + (j - z0) * dz)
  return a
}
export function setGrade(grid) {
  heights = grid
}
export function grade(x, z) {
  if (!heights) heights = ridge()
  let u = clamp(x / dx + x0, 0, nx - 1.00001),
    v = clamp(z / dz + z0, 0, nz - 1.00001)
  const i = floor(u),
    j = floor(v),
    idx = j * nx + i
  u -= i
  v -= j
  return (
    (heights[idx] * (1 - u) + heights[idx + 1] * u) * (1 - v) +
    (heights[idx + nx] * (1 - u) + heights[idx + nx + 1] * u) * v
  )
}
export const bed = ([x, z]) => grade(x, z) + cobble
export const streetTop = (p, drop = 0) => bed(p) + walkRise - drop
