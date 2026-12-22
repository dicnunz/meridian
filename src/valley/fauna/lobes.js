import { hash, smooth } from '../../land.js'
const { abs, sin, cos, PI, pow } = Math
// Rolled pinna. Both layers meet at the ear margin. U is distance
// from the auricle to the point, v reaches between the two edges.
function leaf(s, u, v, inside) {
  const r = pow(Math.max(0, sin(PI * u)), 0.677)
  const w = 0.008 + 0.067 * r
  const bend = 0.051 * sin(PI * u) - 0.068 * u
  const top = 1 - v * v
  const rim = 0.017 * smooth(0.49, 0.934, abs(v)) - 0.007 * smooth(0.938, 1, abs(v))
  const x = 0.095 + 0.282 * u - 0.018 * r * v
  const y = 1.551 + bend + w * v - 0.01 * r * v * v
  const z = 1.166 - 0.083 * u - 0.035 * u * u + 0.009 * sin(PI * u)
  const fold = r * (-0.018 * top + rim + 0.007 * cos(6.18 * (v + 0.052)) * top)
  const side = inside ? 0.009 + 0.019 * r * top : -0.003 - 0.01 * r * top
  return [s * x, y, z + side + fold]
}
function badge(b, s) {
  const [x, y, z] = leaf(s, 0.578, -0.687, true)
  // A punched amber tag with a rounded shoulder narrower than the flag.
  const steps = [
    [-0.084, 0.026],
    [-0.08, 0.031],
    [-0.042, 0.031],
    [-0.024, 0.017],
    [-0.021, 0.012],
    [0.003, 0.011],
    [0.008, 0.007],
  ]
  const start = b.nodes.length
  for (let [v, u] of steps) {
    for (let d of [-1, 1])
      for (let k of [-1, 1]) {
        const p = b.vertex(
          x + k * u + 0.087 * s * v,
          y + v - 0.04 * k * u * s,
          z + 0.0035 + d * 0.00179 - 0.04 * v - 0.13 * s * k * u,
          0xd09326,
          14,
        )
        b.mark(p, k * u, v, d, 0)
      }
  }
  for (let i = 1; i < steps.length; i++)
    for (let k of [0, 4, 1, 1, 4, 5, 2, 3, 6, 6, 3, 7, 0, 2, 4, 4, 2, 6, 1, 5, 3, 3, 5, 7])
      b.index.push(start + (i - 1) * 4 + k)
  for (let k of [0, 1, 2, 2, 1, 3]) {
    b.index.push(start + k)
    b.index.push(start + (steps.length - 1) * 4 + k)
  }
  b.ellipse(x, y, z + 0.006, 0.0078, 0.0078, 0.00398, 0x3e2c22, 4, b.level === 2 ? 12 : 6)
  b.ellipse(x, y, z + 0.001, 0.00192, 0.00399, 0.017, 0xb4853f, 4, 6)
}
export function pinna(b, s) {
  b.joint = s === -1 ? 3 : 4
  b.rest()
  const n = [5, 9, 20][b.level],
    m = [4, 8, 16][b.level]
  const start = b.nodes.length
  const pos = (r, u, v) => start + r * (m + 1) * (n + 1) + u * (m + 1) + v
  for (let r of [0, 1]) {
    for (let j = 0; j <= n; j++)
      for (let k = 0; k <= m; k++) {
        const u = j / n,
          v = (2 * k) / m - 1
        const p = b.vertex(...leaf(s, u, v, r), 0xc27d65, 6)
        b.mark(p, u, v, r, 0)
        if (k && j) {
          let i = p - m - 2
          const f = [i, i + m + 1, i + 1, i + 1, i + m + 1, p]
          if (s > 0 !== !!r) f.reverse()
          b.index.push(...f)
        }
      }
  }
  function button(u, v, x, y) {
    let a = pos(0, u, v),
      d = pos(1, u, v),
      c = pos(1, x, y),
      e = pos(0, x, y)
    const f = [a, e, c, a, c, d]
    if (s < 0) f.reverse()
    b.index.push(...f)
  }
  for (let i = 0; i < n; i++) {
    button(i, 0, i + 1, 0)
    button(i + 1, m, i, m)
  }
  for (let j = 0; j < m; j++) {
    button(0, j + 1, 0, j)
    button(n, j, n, j + 1)
  }
  if (b.level === 2) {
    for (let j = 0; j < 106; j++) {
      const u = 0.077 + 0.818 * hash(j, s, 611)
      const v = (0.46 + 0.493 * hash(j, 577, 93)) * (j % 2 ? 1 : -1)
      const [x, y, z] = leaf(s, u, v, true)
      const len = (0.009 + 0.024 * hash(s, j, 144)) * (1.13 - 0.646 * u)
      const base = b.nodes.length
      for (let p of [-1, 1]) b.vertex(x + 0.00083 * p, y + 0.0017, z - 0.0004, 0x9a7961, 15)
      b.vertex(
        x + len * (0.34 + 0.327 * hash(j, 900, 537)) * s,
        y - len * v * 0.814,
        z + 0.012,
        0xd5b893,
        15,
      )
      b.index.push(base, base + 1, base + 2)
    }
  }
  if (b.level && s === -1) badge(b, s)
  b.rest()
  b.joint = 2
}
