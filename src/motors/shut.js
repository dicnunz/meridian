import { cross, dot, seam, shift, sub, unit } from './form.js'

// A cut in a sheet has two painted lips and a dark gasket. A swept
// cylinder narrower than a pixel reads as a row of pins when the car
// moves. Keep the line on the press and expand only the filter support
// in the shader. Store the width in centimetres, the across vector in
// the three channels otherwise reserved for the body colour, and the
// normal of the adjacent metal in the usual place.
export function shut(B, rows, half, at, loop = false) {
  const n = rows.length
  if (n < 2) return
  const path = rows.map((t) => at(t, 0))
  const axis = []
  const normal = []
  for (let i = 0; i < n; i++) {
    const ahead = i + 1 < n ? i + 1 : loop ? 1 : n - 1
    const behind = i ? i - 1 : loop ? n - 2 : 0
    const tangent = unit(sub(path[ahead], path[behind]))
    const t = rows[i],
      trace = sub(at(t, 0.00051), at(t, -0.00051))
    let z = unit(cross(tangent, trace))
    if (dot(z, z) < 0.95) throw Error('Collapsed vehicle seam')
    let x = unit(cross(z, tangent))
    if (i > 0 && dot(x, axis[i - 1]) < 0) {
      z = z.map((a) => -a)
      x = x.map((a) => -a)
    }
    axis.push(x)
    normal.push(z)
  }
  const base = B.positions.length / 3
  B.patch(
    [-1, 1],
    path.map((_, i) => i),
    (u, i) => shift(path[i], axis[i], u * half),
    0,
    seam,
  )
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 2; j++) {
      const k = base + 2 * i + j
      B.slopes.push(k, ...normal[i])
      B.uv[2 * k] = 2 * j - 1
      B.uv[2 * k + 1] = 100 * half
      for (let h = 0; h < 3; h++) B.tints[k * 4 + h] = 0.5 + 0.5 * axis[i][h]
    }
  }
}
